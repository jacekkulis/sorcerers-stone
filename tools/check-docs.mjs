#!/usr/bin/env node
// Docs staleness check — the deterministic half of rules/documentation.md.
//
// Reads the project's docs map (a "## Docs map" section in CLAUDE.md, and/or
// `covers:` frontmatter in markdown files), then asks git whether the covered
// code moved without the doc moving with it.
//
// Two signals, deliberately treated differently:
//   DIRTY   - uncommitted change to covered code, doc untouched. Actionable now,
//             so it blocks the turn once per session.
//   BEHIND  - covered code has a newer commit than the doc. Advisory only.
//
// As a hook, it speaks only to a session that edited a file in this repo.
//
// Fails open: any internal error exits 0 and says nothing. A docs check must
// never be the reason a session cannot end.
//
// Off switch: CLAUDE_DOCS_CHECK=off

import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { tmpdir } from 'node:os'

const CWD = process.cwd()
const STATE = join(tmpdir(), 'claude-docs-check-sessions.json')
const REPORT = process.argv.includes('--report')

function say(text) {
    process.stdout.write(`${text}\n`)
    return true
}

function git(args) {
    return execFileSync('git', ['-C', CWD, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
}

// A pathspec, not a glob: git already treats a directory prefix as "everything under it".
function pathspec(pattern) {
    return pattern.trim().replace(/\/\*\*?$/, '').replace(/\/$/, '') || '.'
}

function lastCommit(paths) {
    const out = git(['log', '-1', '--format=%ct', '--', ...paths]).trim()
    return out ? Number(out) : 0
}

function isDirty(paths) {
    return git(['status', '--porcelain', '--', ...paths]).trim().length > 0
}

// Absolute paths of the uncommitted files under `paths`.
function dirtyFiles(paths) {
    const root = git(['rev-parse', '--show-toplevel']).trim()
    return git(['status', '--porcelain', '--untracked-files=all', '--', ...paths]).split('\n')
        .filter(Boolean).map(l => resolve(root, l.slice(3).replace(/^.* -> /, '').replace(/^"|"$/g, '')))
}

// Files this session changed through Edit/Write/NotebookEdit, read from the hook payload's
// transcript. null when the payload carries no transcript: the caller then keeps the
// whole-repo verdict. Without this, a session that edited nothing was blocked by another
// session's uncommitted files in the same repo.
function editedBySession(transcriptPath) {
    if (!transcriptPath) return null
    const edited = new Set()
    let text = ''
    try { text = readFileSync(transcriptPath, 'utf8') } catch { return edited }
    for (const line of text.split('\n')) {
        if (!line.includes('"tool_use"')) continue
        let entry
        try { entry = JSON.parse(line) } catch { continue }
        for (const c of entry?.message?.content ?? []) {
            if (c?.type !== 'tool_use' || !/^(Edit|MultiEdit|Write|NotebookEdit)$/.test(c.name)) continue
            const file = c.input?.file_path ?? c.input?.notebook_path
            if (file) edited.add(resolve(CWD, file))
        }
    }
    return edited
}

// `- `README.md` — src/**, docs/**`  (em dash or hyphen, backticks optional)
function parseDocsMap(text) {
    const section = text.split(/^##\s+Docs map\s*$/im)[1]
    if (!section) return []
    const body = section.split(/^##\s/m)[0]
    const entries = []
    for (const line of body.split(/\r?\n/)) {
        const m = line.match(/^\s*[-*]\s*`?([^`\s—-]+)`?\s*[—-]+\s*(.+)$/)
        if (!m) continue
        const covers = m[2].split(',').map(pathspec).filter(Boolean)
        if (covers.length) entries.push({ doc: m[1].trim(), covers })
    }
    return entries
}

function walkMarkdown(dir, acc = [], depth = 0) {
    if (depth > 4) return acc
    for (const name of readdirSync(dir)) {
        if (name.startsWith('.') || name === 'node_modules') continue
        const p = join(dir, name)
        if (statSync(p).isDirectory()) walkMarkdown(p, acc, depth + 1)
        else if (name.endsWith('.md')) acc.push(p)
    }
    return acc
}

// covers: in YAML frontmatter, one `- path` per line
function parseFrontmatter(files) {
    const entries = []
    for (const file of files) {
        const head = readFileSync(file, 'utf8').slice(0, 2000)
        const fm = head.match(/^---\r?\n([\s\S]*?)\r?\n---/)
        if (!fm) continue
        const block = fm[1].match(/covers:\s*\r?\n((?:\s*-\s*.+\r?\n?)+)/)
        if (!block) continue
        const covers = block[1].split('\n').map(l => l.replace(/^\s*-\s*/, '')).map(pathspec).filter(Boolean)
        if (covers.length) entries.push({ doc: file.replace(CWD + '\\', '').replace(CWD + '/', ''), covers })
    }
    return entries
}

function blockedThisSession(sessionId) {
    if (!sessionId) return false
    let seen = []
    try { seen = JSON.parse(readFileSync(STATE, 'utf8')) } catch { }
    if (seen.includes(sessionId)) return true
    try {
        mkdirSync(dirname(STATE), { recursive: true })
        writeFileSync(STATE, JSON.stringify([...seen.slice(-50), sessionId]))
    } catch { }
    return false
}

function main() {
    if (process.env.CLAUDE_DOCS_CHECK === 'off') return
    try { git(['rev-parse', '--git-dir']) } catch { return REPORT && say('Not a git repository - nothing to check.') }

    // --report: invoked by hand or by an agent, not by the hook runner. Never reads
    // stdin (there is no payload, and on a console readFileSync(0) would block until
    // EOF) and prints text rather than the hook protocol's JSON.
    let sessionId = null, edited = null
    if (!REPORT) {
        let stdin = ''
        try { stdin = readFileSync(0, 'utf8') } catch { }
        try {
            const payload = JSON.parse(stdin || '{}')
            sessionId = payload.session_id ?? null
            edited = editedBySession(payload.transcript_path)
        } catch { }
        // A session that edited nothing in this repo has nothing to fix here: BEHIND and other
        // sessions' changes were printed after every reply of sessions merely started in this
        // directory. --report and a payload without a transcript keep the whole-repo verdict.
        const root = git(['rev-parse', '--show-toplevel']).trim()
        if (edited !== null && ![...edited].some(f => f.startsWith(root + '/') || f.startsWith(root + '\\'))) return
    }

    const claudeMd = join(CWD, 'CLAUDE.md')
    let entries = existsSync(claudeMd) ? parseDocsMap(readFileSync(claudeMd, 'utf8')) : []
    for (const dir of ['docs', 'doc']) {
        const p = join(CWD, dir)
        if (existsSync(p)) entries = entries.concat(parseFrontmatter(walkMarkdown(p)))
    }
    if (!entries.length) return REPORT && say('No docs map found (CLAUDE.md "## Docs map", or `covers:` frontmatter under docs/). No opinion.')

    const dirty = [], foreign = [], behind = []
    for (const { doc, covers } of entries) {
        if (!existsSync(join(CWD, doc))) continue
        if (isDirty(covers)) {
            const mine = edited === null || dirtyFiles(covers).some(f => edited.has(f))
            if (!isDirty([doc])) (mine ? dirty : foreign).push({ doc, covers })
        } else if (lastCommit(covers) > lastCommit([doc])) {
            behind.push({ doc, covers })
        }
    }
    if (!dirty.length && !foreign.length && !behind.length) return REPORT && say(`Checked ${entries.length} doc(s). None suspect.`)

    const lines = []
    if (dirty.length) {
        lines.push('Uncommitted changes to covered code, doc not touched:')
        for (const d of dirty) lines.push(`  ${d.doc}  <-  ${d.covers.join(', ')}`)
    }
    if (behind.length) {
        lines.push('Covered code has newer commits than the doc:')
        for (const d of behind) lines.push(`  ${d.doc}  <-  ${d.covers.join(', ')}`)
    }
    if (foreign.length) {
        lines.push('Uncommitted changes to covered code by someone else, doc not touched:')
        for (const d of foreign) lines.push(`  ${d.doc}  <-  ${d.covers.join(', ')}`)
    }
    const report = lines.join('\n')

    if (REPORT) {
        return say(`${report}\n\nSuspect, not wrong: read each doc listed and fix only the claims`
            + ' this change falsified. If nothing in it is now wrong, say so in one line.')
    }

    if (dirty.length && !blockedThisSession(sessionId)) {
        process.stdout.write(JSON.stringify({
            decision: 'block',
            reason: `Docs staleness check (rules/documentation.md):\n${report}\n\n`
                + 'Read each doc listed and fix only the claims this change falsified. '
                + 'If nothing in it is now wrong, say so in one line and finish.',
            systemMessage: `Docs check: ${dirty.length} doc(s) may be stale`,
        }))
    } else {
        process.stdout.write(JSON.stringify({
            systemMessage: `Docs check (advisory):\n${report}`,
            suppressOutput: false,
        }))
    }
}

try { main() } catch { /* fail open */ }
