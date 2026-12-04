#!/usr/bin/env node
// Regression suite for with-secret. The end-to-end half creates a throwaway Keychain entry and removes
// it again, so it runs on macOS only; Windows has no automated check yet.
//
//   node ~/.claude/tools/secrets/test-with-secret.mjs

import { execFileSync, spawnSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs, maskValues, run } from './with-secret.mjs'

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'with-secret.mjs')
const VALUE = 'synthetic-Value-9f3k2LmQ7x'
const failures = []
const expect = (name, actual, expected) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) failures.push(`${name}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
}
const throws = (name, fn, fragment) => {
    try { fn(); failures.push(`${name}: did not throw`) } catch (error) {
        if (!error.message.includes(fragment)) failures.push(`${name}: message lacks "${fragment}": ${error.message}`)
    }
}

// --- parsing and masking, every OS ---
expect('parse', parseArgs(['A_B,C', '--', 'curl', '-H', 'x']), { names: ['A_B', 'C'], command: 'curl', args: ['-H', 'x'] })
throws('missing separator', () => parseArgs(['A', 'curl']), 'usage')
throws('lowercase name', () => parseArgs(['token', '--', 'curl']), 'invalid secret name')
expect('mask every occurrence', maskValues(`a ${VALUE} b ${VALUE}`, { T: VALUE }), 'a [REDACTED:T] b [REDACTED:T]')

// --- substitution, env and masking through a real child, store stubbed ---
const echo = ['-e', 'console.log(process.argv[1]); console.log(process.env.T === process.argv[1], process.argv[1].length); console.error(process.env.T)']
const stubbed = run({ names: ['T'], command: process.execPath, args: [...echo, '{{T}}'] }, () => VALUE)
expect('stdout: substituted, env set, value masked', stubbed.stdout, `[REDACTED:T]\ntrue ${VALUE.length}\n`)
expect('stderr masked', stubbed.stderr, '[REDACTED:T]\n')
expect('exit code passed through', run({ names: ['T'], command: process.execPath, args: ['-e', 'process.exit(7)'] }, () => VALUE).status, 7)

// --- end to end against the Keychain ---
if (process.platform === 'darwin') {
    const name = `WITH_SECRET_TEST_${process.pid}`
    execFileSync('security', ['add-generic-password', '-s', name, '-a', 'claude', '-U', '-w', VALUE])
    try {
        const ok = spawnSync(process.execPath, [SCRIPT, name, '--', process.execPath, '-e', 'console.log(process.argv[1])', `{{${name}}}`], { encoding: 'utf8' })
        expect('keychain: masked output', ok.stdout, `[REDACTED:${name}]\n`)
        expect('keychain: exit 0', ok.status, 0)
    } finally {
        execFileSync('security', ['delete-generic-password', '-s', name, '-a', 'claude'], { stdio: 'ignore' })
    }
    const missing = spawnSync(process.execPath, [SCRIPT, name, '--', 'true'], { encoding: 'utf8' })
    expect('missing secret: exit 2', missing.status, 2)
    expect('missing secret: store hint', missing.stderr.includes('security add-generic-password'), true)
}

if (failures.length) {
    process.stderr.write(`${failures.join('\n')}\n`)
    process.exit(1)
}
process.stdout.write(`with-secret: all checks passed${process.platform === 'darwin' ? ' (incl. Keychain)' : ' (Keychain part skipped)'}\n`)
