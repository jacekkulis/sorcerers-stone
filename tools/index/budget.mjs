#!/usr/bin/env node
// Always-loaded budget - what every session pays before the first prompt: the global CLAUDE.md,
// every rule without `paths:` frontmatter, and the name + description of every model-invoked
// skill. Input of /retro consolidate; it measures, it does not enforce a limit.
//
//   node ~/.claude/tools/index/budget.mjs [--root <claude config dir>] [--json]
//
// Tokens are estimated at 4 bytes each - good for comparing items, not for billing.
// Not counted: plugin and built-in skills, MCP tool definitions, the project's own CLAUDE.md and
// memory, which depend on where the session starts.

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname, resolve, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseFrontmatter } from '../lib/frontmatter.mjs'
import { argument } from '../history/extract.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const BYTES_PER_TOKEN = 4

const bytes = (text) => Buffer.byteLength(text, 'utf8')

function rules(dir) {
    if (!existsSync(dir)) return []
    return readdirSync(dir).sort().flatMap((entry) => {
        const path = join(dir, entry)
        return statSync(path).isDirectory() ? rules(path) : entry.endsWith('.md') ? [path] : []
    })
}

export function budget(root) {
    const items = []
    const claudeMd = join(root, 'CLAUDE.md')
    if (existsSync(claudeMd)) items.push({ kind: 'instructions', item: 'CLAUDE.md', bytes: bytes(readFileSync(claudeMd, 'utf8')) })
    for (const path of rules(join(root, 'rules'))) {
        const text = readFileSync(path, 'utf8')
        if (parseFrontmatter(text).data?.paths) continue
        items.push({ kind: 'rule', item: relative(root, path).split('\\').join('/'), bytes: bytes(text) })
    }
    const skillsDir = join(root, 'skills')
    if (existsSync(skillsDir)) {
        for (const name of readdirSync(skillsDir).sort()) {
            const file = join(skillsDir, name, 'SKILL.md')
            if (name.startsWith('.') || !existsSync(file)) continue
            const { data } = parseFrontmatter(readFileSync(file, 'utf8'))
            if (!data || String(data['disable-model-invocation']) === 'true') continue
            items.push({ kind: 'skill description', item: name, bytes: bytes(`${data.name ?? name}: ${data.description ?? ''}`) })
        }
    }
    const withTokens = items.map((i) => ({ ...i, tokens: Math.round(i.bytes / BYTES_PER_TOKEN) }))
    const total = withTokens.reduce((sum, i) => ({ bytes: sum.bytes + i.bytes, tokens: sum.tokens + i.tokens }), { bytes: 0, tokens: 0 })
    return { items: withTokens.sort((a, b) => b.bytes - a.bytes), total }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const root = argument('--root') ?? resolve(HERE, '..', '..')
    const report = budget(root)
    if (process.argv.includes('--json')) {
        process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
    } else {
        for (const i of report.items) process.stdout.write(`${String(i.tokens).padStart(6)} tok  ${i.kind.padEnd(18)} ${i.item}\n`)
        process.stdout.write(`${String(report.total.tokens).padStart(6)} tok  total (${(report.total.bytes / 1024).toFixed(1)} KB)\n`)
    }
}
