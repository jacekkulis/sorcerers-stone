#!/usr/bin/env node
// Memory review - the deterministic half of `/retro memory`: for each memory note it selects the
// turns of the history log that may show the note is no longer true, so the agent judges a handful
// of excerpts instead of the whole log. The verdict (confirm / fix / delete) stays with the agent
// and lands only with the user's approval; this script never writes to a memory dir.
//
//   node ~/.claude/tools/history/memory-review.mjs <memory dir>                      JSON per note
//   node ~/.claude/tools/history/memory-review.mjs --due                             reminder line
//   node ~/.claude/tools/history/memory-review.mjs --record <memory dir> [--checked a.md,b.md]
//
// Evidence = a typed prompt or final answer from any project, newer than both the note's mtime and
// its last check, with at least MIN_HITS distinct keywords of the note (name, description,
// `code spans`). Any project, because a note in one dir often describes work done in another. Ranked by the
// keywords' rarity in the whole log (sum of log(N/df)), so words every session uses - the org name,
// the main tools - weigh almost nothing; only the top MAX_EVIDENCE go to the agent. Keyword matching misses paraphrase - the accepted cost of not reading every turn.
// A note with no evidence is not stale, only unexamined.
//
// State lives outside git next to the proposals: <history>/retro/memory-state.json
//   { dirs: { <dir label>: { reviewedAt } }, notes: { "<dir label>/<file>": checkedAt } }

import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync } from 'node:fs'
import { join, basename, dirname } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { parseFrontmatter } from '../lib/frontmatter.mjs'
import { readLog, defaultPaths, argument } from './extract.mjs'

const MIN_HITS = 2
const MAX_EVIDENCE = 8
const EXCERPT_CHARS = 300
// Same thresholds as Claude Code's own background memory consolidation (minHours / minSessions).
const DUE_MIN_HOURS = 24
const DUE_MIN_SESSIONS = 5

// Claude Code names a project's dir after its working directory, every non-alphanumeric as "-".
export const sanitize = (path) => path.replace(/[^A-Za-z0-9]/g, '-')

const statePath = (outDir) => join(outDir, 'retro', 'memory-state.json')
const readState = (outDir) => existsSync(statePath(outDir))
    ? JSON.parse(readFileSync(statePath(outDir), 'utf8'))
    : { dirs: {}, notes: {} }
const labelOf = (memoryDir) => basename(dirname(memoryDir))
const readIndex = (outDir) => existsSync(join(outDir, 'index.jsonl'))
    ? readFileSync(join(outDir, 'index.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
    : []

const words = (text, minLength) => (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w.length >= minLength)

function keywordsOf(data, body) {
    const spans = [...body.matchAll(/`([^`\n]{3,})`/g)].map((m) => m[1].toLowerCase())
    return [...new Set([...words(data?.name ?? '', 3), ...words(data?.description ?? '', 4), ...spans])]
}

function excerptAround(text, keywords) {
    const lower = text.toLowerCase()
    const first = Math.min(...keywords.map((k) => lower.indexOf(k)).filter((i) => i >= 0))
    const start = Math.max(0, first - EXCERPT_CHARS / 2)
    const slice = text.slice(start, start + EXCERPT_CHARS)
    return `${start > 0 ? '…' : ''}${slice}${start + EXCERPT_CHARS < text.length ? '…' : ''}`
}

function turnsOf(outDir) {
    const prompts = readLog(outDir, 'prompts').map((p) => ({ at: p.at, session: p.session, project: p.project, kind: 'prompt', text: p.prompt }))
    const answers = readLog(outDir, 'answers').map((a) => ({ at: a.at, session: a.session, project: a.project, kind: 'answer', text: a.answer }))
    return [...prompts, ...answers].map((t) => ({ ...t, lower: t.text.toLowerCase() }))
}

function projectOf(outDir, label) {
    const rows = readIndex(outDir).filter((r) => sanitize(r.project) === label)
    return rows.at(-1)?.project ?? null
}

export function reviewMemory({ memoryDir, outDir }) {
    const label = labelOf(memoryDir)
    const state = readState(outDir)
    const turns = turnsOf(outDir)
    const notes = readdirSync(memoryDir).filter((f) => f.endsWith('.md') && f !== 'MEMORY.md').sort().map((file) => {
        const { data, body } = parseFrontmatter(readFileSync(join(memoryDir, file), 'utf8'))
        const modified = statSync(join(memoryDir, file)).mtime.toISOString()
        const checkedAt = state.notes[`${label}/${file}`] ?? null
        const cutoff = checkedAt && checkedAt > modified ? checkedAt : modified
        const keywords = keywordsOf(data, body)
        const weight = Object.fromEntries(keywords.map((k) => [k, Math.log(turns.length / Math.max(1, turns.filter((t) => t.lower.includes(k)).length))]))
        const matching = turns.filter((t) => t.at > cutoff).flatMap((t) => {
            const hits = keywords.filter((k) => t.lower.includes(k))
            return hits.length >= MIN_HITS ? [{ score: hits.reduce((sum, k) => sum + weight[k], 0), hits, turn: t }] : []
        })
        const evidence = matching.sort((a, b) => b.score - a.score || b.turn.at.localeCompare(a.turn.at)).slice(0, MAX_EVIDENCE)
            .map(({ hits, turn }) => ({ at: turn.at, project: turn.project, session: turn.session, kind: turn.kind, excerpt: excerptAround(turn.text, hits) }))
        return { file, name: data?.name ?? null, description: data?.description ?? null, modified, checkedAt, evidenceTotal: matching.length, evidence }
    })
    return { dir: memoryDir, project: projectOf(outDir, label), notes }
}

export function recordReview({ outDir, memoryDir, checked = [], now = Date.now() }) {
    const label = labelOf(memoryDir)
    const state = readState(outDir)
    const at = new Date(now).toISOString()
    const next = {
        dirs: { ...state.dirs, [label]: { reviewedAt: at } },
        notes: { ...state.notes, ...Object.fromEntries(checked.map((file) => [`${label}/${file}`, at])) },
    }
    mkdirSync(dirname(statePath(outDir)), { recursive: true })
    writeFileSync(statePath(outDir), `${JSON.stringify(next, null, 2)}\n`)
}

const hasNotes = (memoryDir) => existsSync(memoryDir) && readdirSync(memoryDir).some((f) => f.endsWith('.md') && f !== 'MEMORY.md')

export function dueDirs({ projectsDir, outDir, now = Date.now() }) {
    const state = readState(outDir)
    const index = readIndex(outDir)
    return readdirSync(projectsDir)
        .filter((label) => hasNotes(join(projectsDir, label, 'memory')))
        .flatMap((label) => {
            const reviewedAt = state.dirs[label]?.reviewedAt ?? new Date(0).toISOString()
            if (now - Date.parse(reviewedAt) < DUE_MIN_HOURS * 3600 * 1000) return []
            const sessions = index.filter((r) => sanitize(r.project) === label && r.lastAt > reviewedAt)
            return sessions.length >= DUE_MIN_SESSIONS ? [{ dir: join(projectsDir, label, 'memory'), project: sessions.at(-1).project, sessions: sessions.length }] : []
        })
}

export function dueLine(due, home = homedir()) {
    if (!due.length) return null
    const shown = due.map((d) => `${d.project.startsWith(home) ? `~${d.project.slice(home.length)}` : d.project} (${d.sessions} sessions)`)
    return `Memory review due: ${shown.join(', ')}. Run /retro memory when convenient.`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const { projectsDir, outDir } = defaultPaths()
    if (process.argv.includes('--due')) {
        const line = dueLine(dueDirs({ projectsDir, outDir }))
        if (line) process.stdout.write(`${line}\n`)
    } else if (argument('--record')) {
        const checked = (argument('--checked') ?? '').split(',').map((f) => f.trim()).filter(Boolean)
        recordReview({ outDir, memoryDir: argument('--record'), checked })
        process.stdout.write(`memory review recorded: ${argument('--record')}, ${checked.length} notes checked\n`)
    } else if (process.argv[2]) {
        process.stdout.write(`${JSON.stringify(reviewMemory({ memoryDir: process.argv[2], outDir }), null, 2)}\n`)
    } else {
        process.stderr.write('usage: memory-review.mjs <memory dir> | --due | --record <memory dir> [--checked a.md,b.md]\n')
        process.exit(2)
    }
}
