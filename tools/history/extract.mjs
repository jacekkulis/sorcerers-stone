#!/usr/bin/env node
// History log - the user's prompts, the agent's final answers and the session events a
// retrospective needs, extracted from Claude Code transcripts into a compact, greppable log
// that outlives transcript retention.
//
//   node ~/.claude/tools/history/extract.mjs [--projects <dir>] [--out <dir>]
//
// Pull, not push: run on demand (by /retro, by the session-start reminder, or by hand), so it runs
// whichever hooks the environment registers. The first run is the one-off import.
//
// Output (default ~/claude-history, override with CLAUDE_HISTORY_DIR or --out):
//   prompts/YYYY-MM.jsonl  {at, project, session, prompt, uuid}
//   answers/YYYY-MM.jsonl  {at, project, session, answer, promptUuid}
//   events/YYYY-MM.jsonl   {at, project, session, type, detail, uuid}
//                          type: interrupt | denied | stop-block | skill-use
//   index.jsonl            one row per session: {session, project, title, firstAt, lastAt, prompts, answers}
//   state.json             per-transcript byte offset, so each run reads only what is new
//
// A turn is emitted only once it is closed - by the next prompt, by turn_duration with no
// assistant output after it, or by the transcript going quiet for STALE_MS. An open turn is
// re-read on the next run, so a running session never logs a half-finished answer; whatever
// is re-read is deduplicated by record uuid.
// Lives outside git: the log holds the conversation verbatim, minus secrets (redaction.txt).

import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync, readdirSync, statSync, openSync, readSync, closeSync, rmSync } from 'node:fs'
import { join, dirname, basename } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const STALE_MS = 60 * 60 * 1000
const DETAIL_CHARS = 200
const HUMAN_ORIGINS = new Set(['human', undefined])
const STRIPPED_TAGS = /<(system-reminder|ide_[a-z_]+)>[\s\S]*?<\/\1>/g
const INTERRUPTED = /^\[Request interrupted/

// Harness-generated messages that mark a failure. They are Claude Code's own
// wording, so they live here with the parser rather than in an editable pattern file.
const DENIED = /^(The user doesn't want to proceed|Permission for this action was denied)/
// Claude Code feeds a blocking Stop hook's reason back as a meta user message starting with this
// text - observed on a real check-docs.mjs block on 2026-11-01.
const STOP_BLOCK = /^Stop hook feedback/

export function defaultPaths() {
    const configDir = process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude')
    return {
        configDir,
        projectsDir: join(configDir, 'projects'),
        outDir: process.env.CLAUDE_HISTORY_DIR ?? join(homedir(), 'claude-history'),
    }
}

// One JavaScript regex per line, compiled with flags "giu" (u: \p{L} for Polish letters);
// blank lines and # comments ignored.
export function loadPatterns(path) {
    return readFileSync(path, 'utf8')
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#'))
        .map((source) => new RegExp(source, 'giu'))
}

export const loadRedactions = () => loadPatterns(join(HERE, 'redaction.txt'))

export function redact(text, patterns) {
    return patterns.reduce((acc, re) => acc.replace(re, (...args) => {
        const groups = args.at(-1)
        const match = args[0]
        return typeof groups === 'object' && groups?.secret
            ? match.replace(groups.secret, '[REDACTED]')
            : '[REDACTED]'
    }), text)
}

export function readLog(outDir, kind) {
    const dir = join(outDir, kind)
    if (!existsSync(dir)) return []
    return readdirSync(dir).filter((f) => f.endsWith('.jsonl')).sort()
        .flatMap((f) => readFileSync(join(dir, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)))
}

const textOf = (content) => typeof content === 'string'
    ? content
    : Array.isArray(content) ? content.map((b) => (b.type === 'text' ? b.text : '')).join(' ') : ''

// The text the user typed, or null when the record is not a typed prompt.
export function promptText(record) {
    if (record.type !== 'user' || record.isMeta || record.isSidechain || record.isCompactSummary) return null
    if ('toolUseResult' in record || !HUMAN_ORIGINS.has(record.turnOrigin)) return null
    const content = record.message?.content
    const raw = typeof content === 'string'
        ? content
        : Array.isArray(content)
            ? content.map((b) => (b.type === 'text' ? b.text : b.type === 'image' ? '[image]' : '')).filter(Boolean).join('\n')
            : ''
    const command = raw.match(/^<command-name>([^<]*)<\/command-name>/)
    if (command) return `${command[1].trim()} ${raw.match(/<command-args>([\s\S]*?)<\/command-args>/)?.[1] ?? ''}`.trim()
    const text = raw.replace(STRIPPED_TAGS, '').trim()
    if (!text || text.startsWith('<') || INTERRUPTED.test(text) || text === '[image]') return null
    return text
}

const describeTool = (use) => use
    ? `${use.name}: ${use.input?.command ?? use.input?.file_path ?? use.input?.skill ?? use.input?.url ?? ''}`.trim()
    : ''

// Failure and usage events carried by one record. `toolUses` maps tool_use ids seen so far.
export function eventsOf(record, toolUses) {
    if (record.isSidechain) return []
    const content = record.message?.content
    if (record.type === 'assistant') {
        return (Array.isArray(content) ? content : [])
            .filter((b) => b.type === 'tool_use' && b.name === 'Skill' && b.input?.skill)
            .map((b) => ({ type: 'skill-use', detail: b.input.skill }))
    }
    if (record.type !== 'user') return []
    if (record.isMeta) return STOP_BLOCK.test(textOf(content).trim()) ? [{ type: 'stop-block', detail: textOf(content).trim() }] : []
    if (!Array.isArray(content)) return []
    return content.flatMap((b) => {
        if (b.type === 'text' && INTERRUPTED.test(b.text)) return [{ type: 'interrupt', detail: b.text.trim() }]
        if (b.type !== 'tool_result' || !b.is_error) return []
        const text = textOf(b.content).trim()
        const tool = describeTool(toolUses.get(b.tool_use_id))
        if (DENIED.test(text)) return [{ type: 'denied', detail: tool }]
        return []
    })
}

// Text blocks after the last tool use of the turn - the answer, without narration or thinking.
function finalAnswer(assistantRecords) {
    const blocks = assistantRecords.flatMap((r) => r.message?.content ?? [])
    const lastTool = blocks.findLastIndex((b) => b.type === 'tool_use')
    const text = blocks.slice(lastTool + 1).filter((b) => b.type === 'text').map((b) => b.text.trim()).filter(Boolean)
    return text.length ? text.join('\n\n') : null
}

function readFrom(path, offset) {
    const size = statSync(path).size
    if (size <= offset) return ''
    const fd = openSync(path, 'r')
    try {
        const buffer = Buffer.alloc(size - offset)
        readSync(fd, buffer, 0, buffer.length, offset)
        return buffer.toString('utf8')
    } finally {
        closeSync(fd)
    }
}

// Parses complete lines from `offset`; returns closed turns, events and the offset to resume from.
export function scanTranscript(path, offset, { now = Date.now() } = {}) {
    const text = readFrom(path, offset)
    const end = text.lastIndexOf('\n') + 1
    const turns = []
    const events = []
    const toolUses = new Map()
    const meta = { titles: [], malformed: 0 }
    let turn = null
    let committed = offset
    let position = offset

    const close = () => {
        if (turn) turns.push({ prompt: turn.prompt, answer: finalAnswer(turn.assistant), answerAt: turn.assistant.at(-1)?.timestamp })
        turn = null
    }

    for (const line of text.slice(0, end).split('\n').slice(0, -1)) {
        const lineStart = position
        position += Buffer.byteLength(line, 'utf8') + 1
        let record
        try {
            record = JSON.parse(line)
        } catch {
            meta.malformed++
            continue
        }
        if (record.type === 'custom-title' || record.type === 'ai-title') meta.titles.push(record.customTitle ?? record.aiTitle)
        if (record.type === 'assistant') {
            for (const b of record.message?.content ?? []) if (b.type === 'tool_use') toolUses.set(b.id, b)
        }
        eventsOf(record, toolUses).forEach((event, i) => events.push({ ...event, uuid: `${record.uuid}:${i}`, at: record.timestamp, cwd: record.cwd }))
        if (promptText(record) !== null) {
            close()
            committed = lineStart
            turn = { prompt: record, assistant: [], settled: false }
        } else if (turn && record.type === 'assistant' && !record.isSidechain) {
            turn.assistant.push(record)
            turn.settled = false
        } else if (turn && record.type === 'system' && record.subtype === 'turn_duration') {
            turn.settled = true
        }
    }

    const quiet = now - statSync(path).mtimeMs > STALE_MS
    if (turn && (turn.settled || quiet)) close()
    committed = turn ? committed : offset + Buffer.byteLength(text.slice(0, end), 'utf8')
    return { turns, events, offset: committed, meta }
}

function transcripts(projectsDir) {
    return readdirSync(projectsDir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .flatMap((d) => readdirSync(join(projectsDir, d.name))
            .filter((f) => f.endsWith('.jsonl'))
            .map((f) => join(projectsDir, d.name, f)))
}

const append = (outDir, kind, at, row) => appendFileSync(join(outDir, kind, `${at.slice(0, 7)}.jsonl`), `${JSON.stringify(row)}\n`)

// Two sessions starting together both run the reminder; a directory lock (atomic mkdir) keeps
// them from appending the same records. A lock older than LOCK_STALE_MS is a crashed run.
const LOCK_STALE_MS = 5 * 60 * 1000

function acquireLock(outDir, now) {
    const lock = join(outDir, '.lock')
    try {
        mkdirSync(lock)
    } catch {
        if (now - statSync(lock).mtimeMs < LOCK_STALE_MS) return null
        rmSync(lock, { recursive: true, force: true })
        mkdirSync(lock)
    }
    return () => rmSync(lock, { recursive: true, force: true })
}

export function extract({ projectsDir, outDir, now = Date.now(), patterns = loadRedactions() }) {
    // Owner-only: the log is plaintext conversation.
    mkdirSync(outDir, { recursive: true, mode: 0o700 })
    const release = acquireLock(outDir, now)
    if (!release) return { prompts: 0, answers: 0, events: 0, malformed: 0, sessions: 0, locked: true }
    try {
        return extractLocked({ projectsDir, outDir, now, patterns })
    } finally {
        release()
    }
}

function extractLocked({ projectsDir, outDir, now, patterns }) {
    const statePath = join(outDir, 'state.json')
    const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : { files: {}, titles: {} }
    for (const dir of ['prompts', 'answers', 'events']) mkdirSync(join(outDir, dir), { recursive: true, mode: 0o700 })
    const seenPrompts = new Set(readLog(outDir, 'prompts').map((r) => r.uuid))
    const seenEvents = new Set(readLog(outDir, 'events').map((r) => r.uuid))
    const summary = { prompts: 0, answers: 0, events: 0, malformed: 0 }

    for (const path of transcripts(projectsDir)) {
        const { turns, events, offset, meta } = scanTranscript(path, state.files[path]?.offset ?? 0, { now })
        state.files[path] = { offset }
        summary.malformed += meta.malformed
        const sessionId = basename(path, '.jsonl')
        const fallbackProject = basename(dirname(path))
        if (meta.titles.length) state.titles[sessionId] = meta.titles.at(-1)

        for (const { prompt, answer, answerAt } of turns) {
            if (seenPrompts.has(prompt.uuid)) continue
            seenPrompts.add(prompt.uuid)
            const project = prompt.cwd ?? fallbackProject
            const at = prompt.timestamp
            append(outDir, 'prompts', at, { at, project, session: sessionId, prompt: redact(promptText(prompt), patterns), uuid: prompt.uuid })
            summary.prompts++
            if (answer) {
                const answeredAt = answerAt ?? at
                append(outDir, 'answers', answeredAt, { at: answeredAt, project, session: sessionId, answer: redact(answer, patterns), promptUuid: prompt.uuid })
                summary.answers++
            }
        }

        for (const { type, detail, uuid, at, cwd } of events) {
            if (seenEvents.has(uuid) || !at) continue
            seenEvents.add(uuid)
            append(outDir, 'events', at, { at, project: cwd ?? fallbackProject, session: sessionId, type, detail: redact(detail, patterns).slice(0, DETAIL_CHARS), uuid })
            summary.events++
        }
    }

    const index = sessionIndex(outDir, state.titles)
    writeFileSync(join(outDir, 'index.jsonl'), index.map((row) => JSON.stringify(row)).join('\n') + (index.length ? '\n' : ''))
    writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`)
    return { ...summary, sessions: index.length }
}

// Derived from the log itself, so it survives a lost state.json; titles are the one thing the
// log does not carry.
function sessionIndex(outDir, titles) {
    const answers = readLog(outDir, 'answers').reduce((counts, a) => counts.set(a.session, (counts.get(a.session) ?? 0) + 1), new Map())
    const sessions = new Map()
    for (const p of readLog(outDir, 'prompts')) {
        const s = sessions.get(p.session) ?? { session: p.session, project: p.project, title: titles[p.session] ?? null, firstAt: p.at, lastAt: p.at, prompts: 0, answers: answers.get(p.session) ?? 0 }
        s.prompts++
        if (p.at < s.firstAt) s.firstAt = p.at
        if (p.at > s.lastAt) s.lastAt = p.at
        sessions.set(p.session, s)
    }
    return [...sessions.values()].sort((a, b) => a.firstAt.localeCompare(b.firstAt))
}

export function argument(name) {
    const i = process.argv.indexOf(name)
    return i > 0 ? process.argv[i + 1] : undefined
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const defaults = defaultPaths()
    const projectsDir = argument('--projects') ?? defaults.projectsDir
    const outDir = argument('--out') ?? defaults.outDir
    const result = extract({ projectsDir, outDir })
    if (result.locked) {
        process.stderr.write(`history: another run holds ${join(outDir, '.lock')}; nothing extracted\n`)
        process.exit(1)
    }
    process.stdout.write(`history: +${result.prompts} prompts, +${result.answers} answers, +${result.events} events, ${result.sessions} sessions, ${result.malformed} malformed lines -> ${outDir}\n`)
}
