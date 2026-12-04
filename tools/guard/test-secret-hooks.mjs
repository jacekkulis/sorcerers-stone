#!/usr/bin/env node
// Regression suite for the secret hooks (redact-output.mjs, prompt-secrets.mjs) through their real
// stdin/stdout contract. Gate log goes to a throwaway CLAUDE_CONFIG_DIR.
//
//   node ~/.claude/tools/guard/test-secret-hooks.mjs

import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const configDir = mkdtempSync(join(tmpdir(), 'secret-hooks-'))
const TOKEN = ['abcd1234', 'efgh5678', 'ijkl9012mnop'].join('') // assembled, so no literal trips the publish scan

const hook = (script, payload, env = {}) => {
    const result = spawnSync(process.execPath, [join(HERE, script)], {
        input: JSON.stringify(payload), encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: configDir, ...env },
    })
    return { status: result.status, out: result.stdout ? JSON.parse(result.stdout) : null, err: result.stderr }
}

const failures = []
const expect = (name, actual, expected) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) failures.push(`${name}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
}

try {
    // --- redact-output ---
    const bash = hook('redact-output.mjs', { tool_name: 'Bash', tool_response: { stdout: `Authorization: Bearer ${TOKEN}\nok`, stderr: '', interrupted: false } })
    expect('bash: stdout masked, shape kept', bash.out?.hookSpecificOutput?.updatedToolOutput, { stdout: 'Authorization: Bearer [REDACTED]\nok', stderr: '', interrupted: false })
    const read = hook('redact-output.mjs', { tool_name: 'Read', tool_response: { type: 'text', file: { filePath: '/x', content: `key=1\nBearer ${TOKEN}`, numLines: 2 } } })
    expect('read: nested content masked', read.out?.hookSpecificOutput?.updatedToolOutput?.file?.content, 'key=1\nBearer [REDACTED]')
    expect('clean output: no hook output', hook('redact-output.mjs', { tool_name: 'Bash', tool_response: { stdout: 'hello', stderr: '' } }).out, null)
    expect('off switch', hook('redact-output.mjs', { tool_name: 'Bash', tool_response: { stdout: `Bearer ${TOKEN}` } }, { CLAUDE_REDACT_OUTPUT: 'off' }).out, null)
    expect('malformed payload: exit 0', hook('redact-output.mjs', 'not json').status, 0)

    // --- prompt-secrets ---
    const blocked = hook('prompt-secrets.mjs', { prompt: `use this: Bearer ${TOKEN}` })
    expect('prompt: blocked', blocked.out?.decision, 'block')
    expect('prompt: original suppressed', blocked.out?.hookSpecificOutput?.suppressOriginalPrompt, true)
    expect('prompt: reason never echoes the value', blocked.out?.reason.includes(TOKEN), false)
    expect('prompt: override passes', hook('prompt-secrets.mjs', { prompt: `#nosecretcheck Bearer ${TOKEN}` }).out, null)
    expect('prompt: clean passes', hook('prompt-secrets.mjs', { prompt: 'call the CRM with {{CRM_TOKEN}}' }).out, null)

    // --- gate log: events recorded, values never ---
    const log = readFileSync(join(configDir, 'state', 'secret-gates.jsonl'), 'utf8')
    expect('log: output, block and override recorded', log.trim().split('\n').map((l) => JSON.parse(l)).map((e) => e.event ?? e.gate), ['output', 'output', 'block', 'override'])
    expect('log: holds no value', log.includes(TOKEN), false)
} finally {
    rmSync(configDir, { recursive: true, force: true })
}

if (failures.length) {
    process.stderr.write(`${failures.join('\n')}\n`)
    process.exit(1)
}
process.stdout.write('secret hooks: all checks passed\n')
