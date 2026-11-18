#!/usr/bin/env node
// Memory lint - keeps each auto-memory directory navigable: MEMORY.md is a one-line-per-memory
// index, every line points at a file that exists, every memory file is in the index and carries
// the frontmatter the memory format requires (name, description, metadata.type).
//
//   node ~/.claude/tools/index/memory.mjs [<memory dir> ...]   (default: ~/.claude/projects/*/memory)
//
// Exit 1 on any error; warnings (orphans, long lines) never fail the run.

import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, basename, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseFrontmatter } from '../lib/frontmatter.mjs'
import { defaultPaths } from '../history/extract.mjs'

const INDEX_LINE = /^- \[[^\]]+\]\(([^)]+\.md)\) [—-] \S/
const MAX_LINE_CHARS = 200
const TYPES = new Set(['user', 'feedback', 'project', 'reference'])

export function lintMemory(dir) {
    const errors = []
    const warnings = []
    const files = readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'MEMORY.md').sort()
    const indexPath = join(dir, 'MEMORY.md')
    if (!existsSync(indexPath)) return { dir, errors: files.length ? ['MEMORY.md missing'] : [], warnings }

    const linked = new Set()
    readFileSync(indexPath, 'utf8').split('\n').forEach((line, i) => {
        if (!line.trim() || line.startsWith('#')) return
        const match = line.match(INDEX_LINE)
        if (!match) {
            errors.push(`MEMORY.md:${i + 1} is not an index line "- [Title](file.md) — hook"`)
            return
        }
        linked.add(match[1])
        if (!existsSync(join(dir, match[1]))) errors.push(`MEMORY.md:${i + 1} links to missing ${match[1]}`)
        if (line.length > MAX_LINE_CHARS) warnings.push(`MEMORY.md:${i + 1} is ${line.length} chars - keep the hook to one short line`)
    })
    for (const file of files) {
        if (!linked.has(file)) warnings.push(`${file} is not in MEMORY.md`)
        const { data } = parseFrontmatter(readFileSync(join(dir, file), 'utf8'))
        if (!data?.name || !data?.description) errors.push(`${file}: frontmatter needs name and description`)
        else if (!TYPES.has(data.metadata?.type ?? data.type)) errors.push(`${file}: metadata.type must be one of ${[...TYPES].join(', ')}`)
    }
    return { dir, errors, warnings }
}

function defaultDirs() {
    const projects = defaultPaths().projectsDir
    return readdirSync(projects).map((p) => join(projects, p, 'memory')).filter((d) => existsSync(d))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const dirs = process.argv.slice(2).length ? process.argv.slice(2) : defaultDirs()
    const results = dirs.map(lintMemory)
    for (const { dir, errors, warnings } of results) {
        const label = basename(dirname(dir))
        for (const e of errors) process.stdout.write(`ERROR ${label}: ${e}\n`)
        for (const w of warnings) process.stdout.write(`warn  ${label}: ${w}\n`)
    }
    const errorCount = results.reduce((n, r) => n + r.errors.length, 0)
    process.stdout.write(`memory dirs: ${results.length}, errors: ${errorCount}, warnings: ${results.reduce((n, r) => n + r.warnings.length, 0)}\n`)
    process.exit(errorCount ? 1 : 0)
}
