#!/usr/bin/env node
// Regression suite for the skill lint, the skill lifecycle and the shared frontmatter reader.
// Run it after ANY change to lint.mjs, lifecycle.mjs or ../lib/frontmatter.mjs.
//
//   node ~/.claude/tools/skills/test-skills.mjs

import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { lintSkill, lintSkills } from './lint.mjs'
import { lifecycle } from './lifecycle.mjs'
import { parseFrontmatter } from '../lib/frontmatter.mjs'

let pass = 0
const failures = []
const check = (name, actual, expected) => {
    const a = JSON.stringify(actual)
    const e = JSON.stringify(expected)
    if (a === e) pass++
    else failures.push(`  ${name}\n    expected ${e}\n    got      ${a}`)
}

// --- frontmatter reader ---
const fm = parseFrontmatter([
    '---', 'name: x', "description: 'Quoted: with colon'", 'folded: >-', '  one', '  two',
    'metadata:', '  type: feedback', 'covers:', '  - src/**', '  - "docs/a.md"', '---', 'body',
].join('\n'))
check('frontmatter values', fm.data, { name: 'x', description: 'Quoted: with colon', folded: 'one two', metadata: { type: 'feedback' }, covers: ['src/**', 'docs/a.md'] })
check('frontmatter quoted flag', [fm.quoted.name, fm.quoted.description], [false, true])
check('frontmatter body', fm.body, 'body')
check('no frontmatter', parseFrontmatter('# title').data, null)
check('unparsed line reported', parseFrontmatter('---\nname: x\n!!weird\n---\n').errors.length, 1)

// --- lint ---
const root = mkdtempSync(join(tmpdir(), 'skills-test-'))
const skill = (name, frontmatter, body = 'Body.', extra = {}) => {
    mkdirSync(join(root, name, 'references'), { recursive: true })
    writeFileSync(join(root, name, 'SKILL.md'), `---\n${frontmatter}\n---\n${body}\n`)
    for (const [file, content] of Object.entries(extra)) writeFileSync(join(root, name, file), content)
}
skill('good', 'name: good\ndescription: Does a thing. Use when the user asks for the thing.', 'See [ref](references/ref.md).', { 'references/ref.md': 'x' })
skill('user-only', 'name: user-only\ndescription: A human summary\ndisable-model-invocation: true')
skill('mismatch', 'name: other\ndescription: Use when x.')
skill('Bad_Name', 'name: Bad_Name\ndescription: Use when x.')
skill('colon', 'name: colon\ndescription: Differentiator: finds gaps. Use when x.')
skill('angle', 'name: angle\ndescription: Use when <tag> appears.')
skill('folded', 'name: folded\ndescription: >-\n  Use when the long\n  description folds.')
skill('no-cue', 'name: no-cue\ndescription: A collection of patterns.')
skill('links', 'name: links\ndescription: Use when x.', 'See [gone](references/gone.md) and [web](https://x.y) and [anchor](#top).\n```md\n[template](tickets/01.md)\n```')
skill('ref-links', 'name: ref-links\ndescription: Use when x.', 'See [a](references/a.md).', {
    'references/a.md': 'Back to [skill](../SKILL.md), sibling [b](b.md), wrong [c](references/c.md), case [B](B.md).',
    'references/b.md': 'x',
})
skill('human-docs', 'name: human-docs\ndescription: Use when x.', 'Body.', { 'CHANGELOG.md': 'x' })
skill('abs', 'name: abs\ndescription: Use when x.', 'Open /Users/me/file.txt')
skill('long', 'name: long\ndescription: Use when x.', 'x'.repeat(20001))
mkdirSync(join(root, 'nofm'))
writeFileSync(join(root, 'nofm', 'SKILL.md'), '# no frontmatter\n')
skill('.archive', 'name: .archive\ndescription: hidden')

const byName = Object.fromEntries(lintSkills(root).map((r) => [r.name, r]))
check('archive folder skipped', '.archive' in byName, false)
check('good skill is clean', [byName.good.errors, byName.good.warnings], [[], []])
check('user-invoked needs no trigger cue', byName['user-only'].warnings, [])
check('name must match folder', byName.mismatch.errors, ['frontmatter: name "other" does not match folder "mismatch"'])
check('name must be lowercase-hyphenated', byName.Bad_Name.errors, ['frontmatter: name "Bad_Name" is not lowercase-hyphenated'])
check('unquoted colon-space', byName.colon.errors, ['frontmatter: unquoted description contains ": " - strict YAML parsers drop the skill'])
check('angle brackets', byName.angle.errors, ['frontmatter contains < or > - can inject into the system prompt'])
check('folded scalar indicator is not an angle bracket', [byName.folded.errors, byName.folded.warnings], [[], []])
check('no trigger cue warns', byName['no-cue'].warnings, ['description has no trigger cue ("Use when ...") - a model-invoked skill may never fire'])
check('broken link only, fenced template ignored', byName.links.errors, ['broken link: references/gone.md'])
check('links in references resolve from their own folder', byName['ref-links'].errors, ['broken link in references/a.md: references/c.md', 'broken link in references/a.md: B.md'])
check('human docs warn', byName['human-docs'].warnings, ['CHANGELOG.md in the skill folder - the human page is README.md'])
check('absolute path warns', byName.abs.warnings, ['absolute path in body - use relative paths or ~/.claude/...'])
check('long body warns', byName.long.warnings.length, 1)
check('missing frontmatter', byName.nofm.errors, ['no frontmatter (--- block at the top)'])
check('single skill entry point', lintSkill(join(root, 'good')).errors, [])

// --- lifecycle ---
const life = mkdtempSync(join(tmpdir(), 'lifecycle-test-'))
const skills = join(life, 'skills')
const out = join(life, 'out')
for (const name of ['used-tool', 'used-slash', 'unused', 'fresh']) {
    mkdirSync(join(skills, name), { recursive: true })
    writeFileSync(join(skills, name, 'SKILL.md'), `---\nname: ${name}\ndescription: Use when x.${name === 'used-slash' ? '\ndisable-model-invocation: true' : ''}\n---\n`)
}
mkdirSync(join(out, 'prompts'), { recursive: true })
mkdirSync(join(out, 'events'), { recursive: true })
const day = (d) => `2026-10-${String(d).padStart(2, '0')}T10:00:00Z`
const prompts = Array.from({ length: 31 }, (_, i) => ({ at: day(1 + (i % 28)), project: '/r', session: `s${i}`, prompt: i === 5 ? '/used-slash now' : 'work', uuid: `u${i}` }))
writeFileSync(join(out, 'prompts', '2026-10.jsonl'), prompts.map((p) => JSON.stringify(p)).join('\n') + '\n')
writeFileSync(join(out, 'events', '2026-10.jsonl'), JSON.stringify({ at: day(3), project: '/r', session: 's2', type: 'skill-use', detail: 'used-tool', uuid: 'e1' }) + '\n')
const added = (file) => (file.includes('fresh') ? day(27) : '2026-09-01T00:00:00Z')
const rows = Object.fromEntries(lifecycle({ skillsDir: skills, outDir: out, added }).map((r) => [r.name, r]))
check('used via Skill tool', [rows['used-tool'].uses, rows['used-tool'].status], [1, 'active'])
check('used via typed slash command', [rows['used-slash'].uses, rows['used-slash'].invocation, rows['used-slash'].status], [1, 'user', 'active'])
check('unused past probation', [rows.unused.sessionsSince, rows.unused.status], [31, 'archive-candidate'])
check('recently added stays on probation', rows.fresh.status, 'probation')

rmSync(root, { recursive: true, force: true })
rmSync(life, { recursive: true, force: true })

if (failures.length) console.error(`FAILED\n${failures.join('\n')}`)
console.log(`passed: ${pass}, failed: ${failures.length}`)
process.exit(failures.length ? 1 : 0)
