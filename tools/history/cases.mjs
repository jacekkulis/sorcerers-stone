#!/usr/bin/env node
// Failure cases - the input of /retro. Reads the history log (extract.mjs output) and groups
// what went wrong since the last retrospective by type, a few recent examples per type.
//
//   node ~/.claude/tools/history/cases.mjs [--since <ISO date>] [--out <history dir>] [--all]
//
// Prints JSON: {since, until, total, groups: {<type>: {count, examples: [...]}}}.
// Examples are capped per type; --all lists every case (a first retro over the whole log needs it).
// Denied and interrupt cases carry `next`: the user's next prompt in that session, which usually
// says why the call was refused or the turn stopped.
// Types from events: interrupt, denied, guard-block, stop-block.
// Types from prompts: correction (corrections.txt, only after an answer in the same session),
// repeat (a prompt close to an earlier one in the same session) and amend (see isAmend).
// A denied AskUserQuestion is typed dismissed: closing the dialog to answer in text is the
// documented way to reply (CLAUDE.md, Conversation context), not a refused call.
// Type from the inbox: noted (lessons captured mid-session by /learn via note.mjs).
// The window starts at the `until` of the newest proposal file in <history dir>/retro/proposals,
// so a retrospective sees only what happened after the previous one.

import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readLog, loadPatterns, defaultPaths, argument } from './extract.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const EXCERPT_CHARS = 300
const MAX_EXAMPLES = 5
const REPEAT_LOOKBACK = 10
const REPEAT_SIMILARITY = 0.6
const REPEAT_MIN_TOKENS = 5
const FAILURE_EVENTS = new Set(['interrupt', 'denied', 'guard-block', 'stop-block'])
const NEXT_PROMPT_EVENTS = new Set(['interrupt', 'denied'])
const AMEND_WINDOW_MS = 120_000
const DISMISSED = /^AskUserQuestion\b/
const PROPOSAL_FILE = /^\d{4}-\d{2}-\d{2}(-\d+)?\.md$/

export const loadCorrections = () => loadPatterns(join(HERE, 'corrections.txt'))

const excerpt = (text) => (text.length > EXCERPT_CHARS ? `${text.slice(0, EXCERPT_CHARS)}…` : text)
const tokens = (text) => new Set(text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [])

function similarity(a, b) {
    const shared = [...a].filter((t) => b.has(t)).length
    return shared / (a.size + b.size - shared)
}

// amend: the user resent their own still unanswered prompt, usually extended, within two minutes -
// a typing correction, not an agent failure. Counted once, as the resent prompt; the interrupt that
// stopped the earlier turn is folded into it, so neither repeat nor interrupt is inflated.
const isAmend = (earlier, later, answered) =>
    !answered.has(earlier.uuid)
    && Date.parse(later.at) - Date.parse(earlier.at) <= AMEND_WINDOW_MS
    && tokens(later.prompt).size >= REPEAT_MIN_TOKENS
    && similarity(tokens(later.prompt), tokens(earlier.prompt)) >= REPEAT_SIMILARITY

// Map.groupBy needs Node 21+; the Node version is not pinned.
const groupBy = (items, key) => items.reduce((map, item) => map.set(key(item), [...(map.get(key(item)) ?? []), item]), new Map())

const matches = (patterns, text) => patterns.some((re) => {
    re.lastIndex = 0
    return re.test(text)
})

// The newest retrospective: its window end and how its proposals were decided.
export function lastRetro(outDir) {
    const dir = join(outDir, 'retro', 'proposals')
    if (!existsSync(dir)) return null
    // Only proposal files by name: index/build.mjs writes INDEX.md into the same folder.
    const newest = readdirSync(dir).filter((f) => PROPOSAL_FILE.test(f)).sort().at(-1)
    if (!newest) return null
    const text = readFileSync(join(dir, newest), 'utf8')
    const statuses = [...text.matchAll(/^Status:\s*(open|landed|rejected)\b/gim)].map((m) => m[1].toLowerCase())
    return {
        file: newest,
        until: text.match(/^until:\s*(\S+)/m)?.[1] ?? null,
        landed: statuses.filter((s) => s === 'landed').length,
        rejected: statuses.filter((s) => s === 'rejected').length,
        open: statuses.filter((s) => s === 'open').length,
    }
}

function promptCases(prompts, answered, corrections) {
    const bySession = groupBy(prompts, (p) => p.session)
    const cases = []
    for (const sessionPrompts of bySession.values()) {
        sessionPrompts.forEach((p, i) => {
            if (p.prompt.startsWith('/')) return
            const previous = sessionPrompts[i - 1]
            const previousAnswer = previous && answered.get(previous.uuid)
            if (previousAnswer && matches(corrections, p.prompt)) {
                cases.push({ type: 'correction', at: p.at, project: p.project, session: p.session, excerpt: excerpt(p.prompt), context: excerpt(previousAnswer.answer) })
            }
            if (previous && isAmend(previous, p, answered)) {
                cases.push({ type: 'amend', at: p.at, project: p.project, session: p.session, excerpt: excerpt(p.prompt), context: excerpt(previous.prompt) })
                return
            }
            const own = tokens(p.prompt)
            if (own.size < REPEAT_MIN_TOKENS) return
            const earlier = sessionPrompts.slice(Math.max(0, i - REPEAT_LOOKBACK), i)
                .find((e) => tokens(e.prompt).size >= REPEAT_MIN_TOKENS && similarity(own, tokens(e.prompt)) >= REPEAT_SIMILARITY)
            if (earlier) cases.push({ type: 'repeat', at: p.at, project: p.project, session: p.session, excerpt: excerpt(p.prompt), context: excerpt(earlier.prompt) })
        })
    }
    return cases
}

export function buildCases({ outDir, since, until = new Date().toISOString(), corrections = loadCorrections(), all = false }) {
    const start = since ?? lastRetro(outDir)?.until ?? null
    const inWindow = (r) => (!start || r.at > start) && r.at <= until
    const prompts = readLog(outDir, 'prompts').sort((a, b) => a.at.localeCompare(b.at))
    const answers = readLog(outDir, 'answers')
    const answered = new Map(answers.map((a) => [a.promptUuid, a]))
    const eventCases = readLog(outDir, 'events')
        .filter((e) => FAILURE_EVENTS.has(e.type))
        .flatMap((e) => {
            const type = e.type === 'denied' && DISMISSED.test(e.detail) ? 'dismissed' : e.type
            const base = { type, at: e.at, project: e.project, session: e.session, excerpt: e.detail }
            if (!NEXT_PROMPT_EVENTS.has(e.type)) return [base]
            const sessionPrompts = prompts.filter((p) => p.session === e.session)
            const next = sessionPrompts.find((p) => p.at >= e.at)
            const before = sessionPrompts.findLast((p) => p.at < e.at)
            if (e.type === 'interrupt' && before && next && isAmend(before, next, answered)) return []
            return [next ? { ...base, next: excerpt(next.prompt) } : base]
        })
    const inboxPath = join(outDir, 'retro', 'inbox.jsonl')
    const noted = existsSync(inboxPath)
        ? readFileSync(inboxPath, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
            .map((n) => ({ type: 'noted', at: n.at, project: n.project, session: n.session, excerpt: n.note }))
        : []
    const cases = [...eventCases, ...promptCases(prompts, answered, corrections), ...noted].filter(inWindow)

    // A noted lesson is the user's own, explicit signal - every one is shown, never sampled.
    const groups = {}
    for (const [type, list] of groupBy(cases, (c) => c.type)) {
        const recent = list.sort((a, b) => b.at.localeCompare(a.at))
        const shown = all || type === 'noted' ? recent : recent.slice(0, MAX_EXAMPLES)
        groups[type] = { count: list.length, examples: shown.map(({ type: _, ...rest }) => rest) }
    }
    return { since: start, until, total: cases.length, groups }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const outDir = argument('--out') ?? defaultPaths().outDir
    process.stdout.write(`${JSON.stringify(buildCases({ outDir, since: argument('--since'), all: process.argv.includes('--all') }), null, 2)}\n`)
}
