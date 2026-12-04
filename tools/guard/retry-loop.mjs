#!/usr/bin/env node
// Retry-loop observer ("frustration hook") - PostToolUse and PostToolUseFailure hook that spots a
// session repeating a failure that yields no new information, and logs where it would interrupt.
//
// One streak per session: consecutive failures with the same signature (tool + error text with
// digits masked, so timings and timestamps do not count as new information). A failure with another
// signature starts a new streak; a success of a call that failed in the streak (same tool and input,
// description ignored) ends it. Rung 1 at RUNG_1 failures (rules/testing.md: three fix rounds), rung 2
// at RUNG_2. Decisions and the review date: docs/frustration-hook-2026-12/README.md.
//
// Probed headlessly on Claude Code 2.1.333 (2026-12-01): a Bash exit != 0 fires PostToolUseFailure
// with `error` ("Exit code N\n<output>"); a success fires PostToolUse. An Edit rejected by validation
// ("String to replace not found") and a permission denial fire neither, so those loops stay invisible.
//
// Observe mode (rules/testing.md): hits from rung 1 on go to the guard observe log (guard-log.mjs),
// the hook always exits 0 and writes nothing to stdout. Streak state lives in one small file per
// session, because every hook call is a separate process.
//
// Off switch: CLAUDE_GUARD_OBSERVE=off

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { defaultPaths } from '../history/extract.mjs'
import { excerpt, logGuard, observeOff } from './guard-log.mjs'

const RUNG_1 = 3
const RUNG_2 = 5

const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16)
const signatureOf = (event) => hash(`${event.tool_name}\n${String(event.error ?? '').replace(/\d+/g, '#').replace(/\s+/g, ' ').trim()}`)
const keyOf = (event) => {
    const { description, ...input } = event.tool_input ?? {}
    return hash(`${event.tool_name}\n${JSON.stringify(input)}`)
}
const rungOf = (count) => (count >= RUNG_2 ? 2 : count >= RUNG_1 ? 1 : 0)

// One step of the streak: the state after `event` and the rung it reached (0 = no loop).
export function assess(state, event) {
    const key = keyOf(event)
    if (event.hook_event_name !== 'PostToolUseFailure') {
        return { state: state?.keys.includes(key) ? null : state, rung: 0 }
    }
    const signature = signatureOf(event)
    const next = state?.signature === signature
        ? { signature, count: state.count + 1, keys: state.keys.includes(key) ? state.keys : [...state.keys, key] }
        : { signature, count: 1, keys: [key] }
    return { state: next, rung: rungOf(next.count) }
}

const stateFile = (session) => join(defaultPaths().outDir, 'guard', 'loop-state', `${String(session).replace(/[^\w-]/g, '_')}.json`)

function readState(file) {
    try {
        return JSON.parse(readFileSync(file, 'utf8'))
    } catch {
        return null
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url) && !observeOff()) {
    try {
        const payload = JSON.parse(readFileSync(0, 'utf8') || '{}')
        const file = stateFile(payload.session_id)
        const { state, rung } = assess(readState(file), payload)
        mkdirSync(dirname(file), { recursive: true, mode: 0o700 })
        writeFileSync(file, JSON.stringify(state), { mode: 0o600 })
        if (rung) logGuard(payload, { gate: 'loop', tool: payload.tool_name, rung, count: state.count, detail: excerpt(String(payload.error ?? '')) })
    } catch (error) {
        process.stderr.write(`retry-loop: ${error.message}\n`)
    }
}
