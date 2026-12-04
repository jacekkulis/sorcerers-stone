#!/usr/bin/env node
// Regression suite for the retry-loop observer (retry-loop.mjs) at its two agreed seams: the pure
// assess() step and the hook's real stdin/stdout contract. HOME and the observe log point at a
// throwaway tree.
//
//   node ~/.claude/tools/guard/test-retry-loop.mjs

import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { readLog } from '../history/extract.mjs'
import { assess } from './retry-loop.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const home = mkdtempSync(join(tmpdir(), 'retry-loop-'))
const historyDir = join(home, 'claude-history')
const TOKEN = ['abcd1234', 'efgh5678', 'ijkl9012mnop'].join('') // assembled, so no literal trips the publish scan

const failure = (command, error, session = 's1') =>
    ({ hook_event_name: 'PostToolUseFailure', session_id: session, cwd: '/p', tool_name: 'Bash', tool_input: { command, description: 'd' }, error })
const success = (command, session = 's1') =>
    ({ hook_event_name: 'PostToolUse', session_id: session, cwd: '/p', tool_name: 'Bash', tool_input: { command, description: 'other words' }, tool_response: { stdout: 'ok' } })

const failures = []
const expect = (name, actual, expected) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) failures.push(`${name}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
}
// Rungs after each event, starting from an empty state.
const rungs = (events) => events.reduce(({ state, out }, event) => {
    const next = assess(state, event)
    return { state: next.state, out: [...out, next.rung] }
}, { state: null, out: [] }).out

const TEST_FAIL = 'Exit code 1\nFAIL tests/a.test.js\n  expected 2, got 3\n'

// [name, events, expected rung after each event]
const CASES = [
    ['five identical failures climb to rung 2', Array(5).fill(failure('npm test', TEST_FAIL)), [0, 0, 1, 1, 2]],
    ['beyond rung 2 stays at rung 2', Array(6).fill(failure('npm test', TEST_FAIL)), [0, 0, 1, 1, 2, 2]],
    ['numbers and timings do not change the signature', [
        failure('npm test', 'Exit code 1\nFAIL after 812ms at 2026-12-01T10:00:01Z'),
        failure('npm test', 'Exit code 1\nFAIL after 95ms at 2026-12-01T10:03:44Z'),
        failure('npm test', 'Exit code 1\nFAIL after 1203ms at 2026-12-01T10:07:12Z'),
    ], [0, 0, 1]],
    ['a variant command with the same error still counts', [
        failure('npm test', TEST_FAIL), failure('npm test -- a.test.js', TEST_FAIL), failure('npx jest a.test.js', TEST_FAIL),
    ], [0, 0, 1]],
    ['a new signature starts a new streak', [
        failure('npm test', TEST_FAIL), failure('npm test', TEST_FAIL),
        failure('npm test', 'Exit code 2\nSyntaxError: Unexpected token'), failure('npm test', TEST_FAIL),
    ], [0, 0, 0, 0]],
    ['success of a failing command resets the streak', [
        failure('npm test', TEST_FAIL), failure('npm test', TEST_FAIL), success('npm test'), failure('npm test', TEST_FAIL),
    ], [0, 0, 0, 0]],
    ['success of an unrelated command does not reset', [
        failure('npm test', TEST_FAIL), success('cat src/a.js'), failure('npm test', TEST_FAIL), success('git diff'), failure('npm test', TEST_FAIL),
    ], [0, 0, 0, 0, 1]],
    ['same error text from another tool is another signature', [
        failure('npm test', 'boom'), failure('npm test', 'boom'), { ...failure('x', 'boom'), tool_name: 'WebFetch', tool_input: { url: 'https://x.example' } },
    ], [0, 0, 0]],
]

const run = (payload, env = {}) => {
    const result = spawnSync(process.execPath, [join(HERE, 'retry-loop.mjs')], {
        input: typeof payload === 'string' ? payload : JSON.stringify(payload),
        encoding: 'utf8',
        env: { ...process.env, HOME: home, CLAUDE_HISTORY_DIR: historyDir, ...env },
    })
    return { status: result.status, out: result.stdout }
}
const loopLog = () => readLog(historyDir, 'guard').filter((e) => e.gate === 'loop')

try {
    for (const [name, events, expected] of CASES) expect(name, rungs(events), expected)

    const hookRuns = [...Array(5).fill(failure('npm test', TEST_FAIL)), failure('npm test', `Exit code 1\nAuthorization: Bearer ${TOKEN}`)]
        .map((payload) => run(payload))
    expect('hook: exit 0, silent', hookRuns.map((r) => [r.status, r.out]), Array(6).fill([0, '']))
    expect('hook: logs from rung 1 on', loopLog().map((e) => [e.rung, e.count]), [[1, 3], [1, 4], [2, 5]])
    const entry = loopLog()[0]
    expect('hook: entry shape', [entry?.gate, entry?.tool, entry?.session, entry?.project], ['loop', 'Bash', 's1', '/p'])
    expect('hook: detail carries the error', (entry?.detail ?? '').includes('expected 2, got 3'), true)

    ;[1, 2, 3].forEach(() => run(failure('npm test', `Exit code 1\nAuthorization: Bearer ${TOKEN}\n`, 's2')))
    expect('hook: sessions keep separate streaks', loopLog().filter((e) => e.session === 's2').length, 1)
    expect('hook: secret redacted in detail', JSON.stringify(loopLog()).includes(TOKEN), false)

    const count = loopLog().length
    ;[1, 2, 3].forEach(() => run(failure('npm test', TEST_FAIL, 's3'), { CLAUDE_GUARD_OBSERVE: 'off' }))
    expect('off switch: no log', loopLog().length, count)
    expect('malformed payload: exit 0, silent', [run('not json').status, run('not json').out], [0, ''])
} finally {
    rmSync(home, { recursive: true, force: true })
}

if (failures.length) {
    process.stderr.write(`${failures.join('\n')}\n`)
    process.exit(1)
}
process.stdout.write(`retry-loop: ${CASES.length} cases, all checks passed\n`)
