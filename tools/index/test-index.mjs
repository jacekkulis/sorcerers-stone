#!/usr/bin/env node
// Regression suite for the index generator, the always-loaded budget and the memory lint.
// Run it after ANY change to build.mjs, budget.mjs or memory.mjs.
//
//   node ~/.claude/tools/index/test-index.mjs

import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { buildIndex, syncIndex } from './build.mjs'
import { budget } from './budget.mjs'
import { lintMemory } from './memory.mjs'

let pass = 0
const failures = []
const check = (name, actual, expected) => {
    const a = JSON.stringify(actual)
    const e = JSON.stringify(expected)
    if (a === e) pass++
    else failures.push(`  ${name}\n    expected ${e}\n    got      ${a}`)
}
const root = mkdtempSync(join(tmpdir(), 'index-test-'))
const write = (path, text) => {
    mkdirSync(join(root, path, '..'), { recursive: true })
    writeFileSync(join(root, path), text)
}

// --- index generator ---
write('docs/b.md', '---\ndescription: Second doc\n---\n# B')
write('docs/a.md', '---\ndescription: First doc\n---\n# A')
write('docs/skills/x.md', '---\ndescription: Skill page\n---\n')
write('docs/skills/INDEX.md', '# Index\n')
write('docs/.drafts/hidden.md', '# hidden')
const docs = join(root, 'docs')
const built = buildIndex(docs)
check('entries sorted, nested, dot-dirs skipped', built.content.split('\n').filter((l) => l.startsWith('- ')), [
    '- [a.md](a.md) — First doc', '- [b.md](b.md) — Second doc', '- [skills/x.md](skills/x.md) — Skill page',
])
check('nothing missing', built.missing, [])
check('check mode: missing index is stale, nothing written', [syncIndex(docs, { check: true }).stale, existsSync(join(docs, 'INDEX.md'))], [true, false])
check('write mode writes', syncIndex(docs).written, true)
check('index does not index itself', readFileSync(join(docs, 'INDEX.md'), 'utf8').includes('INDEX.md)'), false)
check('fresh index passes check', syncIndex(docs, { check: true }).stale, false)
write('docs/c.md', '# no frontmatter')
check('file without description is reported', syncIndex(docs, { check: true }), { stale: false, missing: ['c.md'], written: false })
write('docs/a.md', '---\ndescription: First doc, reworded\n---\n')
check('changed description makes the index stale', syncIndex(docs, { check: true }).stale, true)

// --- budget ---
write('claude/CLAUDE.md', 'x'.repeat(400))
write('claude/rules/always.md', 'y'.repeat(80))
write('claude/rules/scoped.md', '---\npaths:\n  - "src/**"\n---\nz')
write('claude/skills/auto/SKILL.md', '---\nname: auto\ndescription: Use when x.\n---\nbody')
write('claude/skills/manual/SKILL.md', '---\nname: manual\ndescription: Human summary\ndisable-model-invocation: true\n---\nbody')
const report = budget(join(root, 'claude'))
check('budget items: CLAUDE.md, unscoped rules, model-invoked descriptions', report.items.map((i) => [i.kind, i.item, i.bytes, i.tokens]), [
    ['instructions', 'CLAUDE.md', 400, 100], ['rule', 'rules/always.md', 80, 20], ['skill description', 'auto', 17, 4],
])
check('budget total', report.total, { bytes: 497, tokens: 124 })

// --- memory lint ---
write('mem/MEMORY.md', '# Memory Index\n\n- [Fact](fact.md) — a hook\n- [Gone](gone.md) — dangling\nfree text line\n')
write('mem/fact.md', '---\nname: fact\ndescription: A fact\nmetadata:\n  type: project\n---\nbody')
write('mem/orphan.md', '---\nname: orphan\ndescription: Not indexed\ntype: user\n---\n')
write('mem/badtype.md', '---\nname: badtype\ndescription: Wrong type\nmetadata:\n  type: opinion\n---\n')
const mem = lintMemory(join(root, 'mem'))
check('memory errors', mem.errors, [
    'MEMORY.md:4 links to missing gone.md',
    'MEMORY.md:5 is not an index line "- [Title](file.md) — hook"',
    'badtype.md: metadata.type must be one of user, feedback, project, reference',
])
check('memory warnings', mem.warnings, ['badtype.md is not in MEMORY.md', 'orphan.md is not in MEMORY.md'])
write('empty/README.txt', '')
check('directory without memories needs no index', lintMemory(join(root, 'empty')).errors, [])

rmSync(root, { recursive: true, force: true })

if (failures.length) console.error(`FAILED\n${failures.join('\n')}`)
console.log(`passed: ${pass}, failed: ${failures.length}`)
process.exit(failures.length ? 1 : 0)
