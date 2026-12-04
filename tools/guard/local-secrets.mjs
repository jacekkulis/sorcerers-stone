#!/usr/bin/env node
// Local secret check - SessionStart hook, observe only: it reports and always exits 0.
// "Yes, and don't ask again" stores the literal command as a permission rule, secret included, and a
// pasted value can land in a memory file. Neither file is tracked, but both reach backups and sync.
// Patterns and placeholder handling are the publish gate's (tools/publish/scan.mjs); output is the
// path and a count, never the value.
//
//   node ~/.claude/tools/guard/local-secrets.mjs      (tests: test-local-secrets.mjs)

import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { loadRedactions } from '../history/extract.mjs'
import { scanFiles } from '../publish/scan.mjs'

// Claude Code names a project's directory under projects/ after its path, non-alphanumerics -> '-'.
const projectKey = (dir) => dir.replace(/[^A-Za-z0-9]/g, '-')

export function candidateFiles({ configDir, projectDir }) {
    const memoryDir = join(configDir, 'projects', projectKey(projectDir), 'memory')
    const memory = existsSync(memoryDir)
        ? readdirSync(memoryDir).filter((f) => f.endsWith('.md')).map((f) => join(memoryDir, f))
        : []
    return [join(projectDir, '.claude', 'settings.local.json'), join(configDir, 'settings.json'), ...memory]
        .filter((p) => existsSync(p))
}

export function countSecrets(paths) {
    const files = paths.map((path) => ({ path, text: readFileSync(path, 'utf8') }))
    const findings = scanFiles(files, { secrets: loadRedactions(), deny: [], allow: new Set() })
    return Object.entries(findings.reduce((acc, f) => ({ ...acc, [f.path]: (acc[f.path] ?? 0) + 1 }), {}))
        .map(([path, count]) => ({ path, count }))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    try {
        const found = countSecrets(candidateFiles({
            configDir: process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'),
            projectDir: process.env.CLAUDE_PROJECT_DIR ?? process.cwd(),
        }))
        if (found.length) process.stdout.write(
            `Local secret check (observe): ${found.map((f) => `${f.path} (${f.count})`).join(', ')}. `
            + 'Rotate the value and replace the rule with one that holds no secret (rules/security.md).\n')
    } catch (error) {
        process.stderr.write(`local secret check: ${error.message}\n`)
    }
}
