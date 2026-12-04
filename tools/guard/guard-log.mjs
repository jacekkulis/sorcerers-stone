// Observe log shared by the observe-mode guards (retry-loop.mjs here; the untrusted-source and
// risky-action guards and their patterns/ files are not published, so loadRules has no caller here). Hides the rule files' format and where and how hits are recorded.
//
// Rule files live in patterns/: one JavaScript regex per line, blank lines and # comments ignored,
// compiled with flags "u" unless the file declares others on a `#flags=<flags>` line. A rule is
// named by file and line, so a log entry points back at the line that fired.
//
// Entries go to <history dir>/guard/YYYY-MM.jsonl (history dir: CLAUDE_HISTORY_DIR or
// ~/claude-history), next to the history log's events, where readLog(dir, 'guard') reads them.
// The detail is an excerpt with secrets masked by the history log's redaction.txt - the same
// treatment as the rest of that directory, which holds the conversation verbatim.
// Observe mode (rules/testing.md): nothing here blocks, and a logging failure is swallowed.
//
// Off switch for every observer: CLAUDE_GUARD_OBSERVE=off

import { readFileSync, appendFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defaultPaths, loadRedactions, redact } from '../history/extract.mjs'

const PATTERNS_DIR = join(dirname(fileURLToPath(import.meta.url)), 'patterns')
const DETAIL_CHARS = 400
const CONTEXT_CHARS = 150
// Unicode tag characters (U+E0000-E007F) are invisible but readable by a model ("ASCII smuggling");
// the excerpt spells them out so a reviewer sees what the model saw.
const TAG_RUN = /[\u{E0000}-\u{E007F}]+/gu

export const observeOff = () => process.env.CLAUDE_GUARD_OBSERVE === 'off'

export function loadRules(name) {
    const lines = readFileSync(join(PATTERNS_DIR, `${name}.txt`), 'utf8').split('\n')
    const flags = lines.map((l) => l.trim().match(/^#flags=([a-z]*)$/)?.[1]).find((f) => f !== undefined) ?? 'u'
    return lines.flatMap((raw, index) => {
        const source = raw.trim()
        return source && !source.startsWith('#') ? [{ regex: new RegExp(source, flags), rule: `${name}.txt:${index + 1}` }] : []
    })
}

// Rules that fire on the text, in file order, with the index of each first match.
export function matchRules(rules, text) {
    return rules.flatMap(({ regex, rule }) => {
        const at = text.search(regex)
        return at === -1 ? [] : [{ rule, at }]
    })
}

export function excerpt(text, at = 0) {
    const start = Math.max(0, at - CONTEXT_CHARS)
    const visible = text.slice(start, start + DETAIL_CHARS)
        .replace(TAG_RUN, (run) => `[hidden: ${String.fromCodePoint(...[...run].map((c) => c.codePointAt(0) - 0xE0000))}]`)
    return redact(visible, loadRedactions())
}

// Every string inside a tool result, for results whose shape varies by tool (WebSearch, MCP).
export const stringsOf = (value) => typeof value === 'string'
    ? [value]
    : value && typeof value === 'object' ? Object.values(value).flatMap(stringsOf) : []

export function logGuard(payload, entry) {
    try {
        const at = new Date().toISOString()
        const dir = join(defaultPaths().outDir, 'guard')
        mkdirSync(dir, { recursive: true, mode: 0o700 })
        const record = { at, session: payload.session_id, project: payload.cwd, toolUseId: payload.tool_use_id, ...entry }
        appendFileSync(join(dir, `${at.slice(0, 7)}.jsonl`), `${JSON.stringify(record)}\n`, { mode: 0o600 })
    } catch {
        // The log serves the false-positive review; an observer never fails because of it.
    }
}
