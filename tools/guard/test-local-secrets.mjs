#!/usr/bin/env node
// Regression suite for the local secret check, on a throwaway fixture tree.
//
//   node ~/.claude/tools/guard/test-local-secrets.mjs

import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { candidateFiles, countSecrets } from './local-secrets.mjs'

const root = mkdtempSync(join(tmpdir(), 'local-secrets-'))
const configDir = join(root, 'config')
const projectDir = join(root, 'project')
const memoryDir = join(configDir, 'projects', projectDir.replace(/[^A-Za-z0-9]/g, '-'), 'memory')
mkdirSync(join(projectDir, '.claude'), { recursive: true })
mkdirSync(memoryDir, { recursive: true })

// Synthetic value in the shape of a saved "don't ask again" rule; a variable reference is not a secret.
const token = ['abcd1234', 'efgh5678', 'ijkl9012mnop'].join('') // assembled, so no literal trips the publish scan
writeFileSync(join(projectDir, '.claude', 'settings.local.json'), JSON.stringify({
    permissions: { allow: [`Bash(curl -H "Authorization: Bearer ${token}" https://api.example.test/x)`, 'Bash(dotnet test:*)'] },
}, null, 2))
writeFileSync(join(memoryDir, 'note.md'), 'Call the API with `Authorization: Bearer $API_TOKEN`.\n')

const failures = []
const expect = (name, actual, expected) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) failures.push(`${name}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
}

try {
    const files = candidateFiles({ configDir, projectDir })
    expect('candidates: settings.local.json + memory, missing settings.json skipped', files.length, 2)
    expect('secret rule counted, variable reference not', countSecrets(files),
        [{ path: join(projectDir, '.claude', 'settings.local.json'), count: 1 }])
    expect('no files, no findings', countSecrets(candidateFiles({ configDir: join(root, 'none'), projectDir: join(root, 'none') })), [])
} finally {
    rmSync(root, { recursive: true, force: true })
}

if (failures.length) {
    process.stderr.write(`${failures.join('\n')}\n`)
    process.exit(1)
}
process.stdout.write('local-secrets: 3 checks passed\n')
