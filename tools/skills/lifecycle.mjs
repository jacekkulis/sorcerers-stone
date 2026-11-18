#!/usr/bin/env node
// Skill lifecycle report - which skills earn their place. Input of /retro consolidate.
//
//   node ~/.claude/tools/skills/lifecycle.mjs [--skills <dir>] [--out <history dir>]
//
// A use is a Skill tool call (events/skill-use) or a typed /<name> prompt, counted since the
// skill was added to git (first commit of its SKILL.md; file birth time when untracked).
// Status is opportunity-relative, not calendar-relative:
//   probation          fewer than PROBATION_SESSIONS sessions since it was added
//   active             used at least once since it was added
//   archive-candidate  past probation and never used - /retro consolidate may propose moving it
//                      to skills/.archive/ (archived, never deleted)
// The history log covers only sessions extract.mjs saw; uses it did not record are not counted.

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { parseFrontmatter } from '../lib/frontmatter.mjs'
import { readLog, defaultPaths, argument } from '../history/extract.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const PROBATION_SESSIONS = 30

function addedAt(skillFile) {
    try {
        const dates = execFileSync('git', ['-C', dirname(skillFile), 'log', '--diff-filter=A', '--format=%aI', '--', 'SKILL.md'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
            .trim().split('\n').filter(Boolean)
        if (dates.length) return new Date(dates.at(-1)).toISOString()
    } catch {
        // not a git checkout - fall back to the file's birth time
    }
    return statSync(skillFile).birthtime.toISOString()
}

export function lifecycle({ skillsDir, outDir, added = addedAt }) {
    const sessions = readLog(outDir, 'prompts').reduce((first, p) => first.set(p.session, first.has(p.session) && first.get(p.session) < p.at ? first.get(p.session) : p.at), new Map())
    const skillUses = readLog(outDir, 'events').filter((e) => e.type === 'skill-use').map((e) => ({ name: e.detail, at: e.at }))
    const slashUses = readLog(outDir, 'prompts').filter((p) => p.prompt.startsWith('/')).map((p) => ({ name: p.prompt.slice(1).split(/\s/)[0], at: p.at }))
    const uses = [...skillUses, ...slashUses]

    return readdirSync(skillsDir)
        .filter((entry) => !entry.startsWith('.') && existsSync(join(skillsDir, entry, 'SKILL.md')))
        .sort()
        .map((name) => {
            const file = join(skillsDir, name, 'SKILL.md')
            const { data } = parseFrontmatter(readFileSync(file, 'utf8'))
            const since = added(file)
            const sessionsSince = [...sessions.values()].filter((first) => first >= since).length
            const used = uses.filter((u) => u.name === name && u.at >= since).length
            const status = sessionsSince < PROBATION_SESSIONS ? 'probation' : used > 0 ? 'active' : 'archive-candidate'
            const invocation = String(data?.['disable-model-invocation']) === 'true' ? 'user' : 'model'
            return { name, invocation, addedAt: since, sessionsSince, uses: used, status }
        })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const skillsDir = argument('--skills') ?? resolve(HERE, '..', '..', 'skills')
    const outDir = argument('--out') ?? defaultPaths().outDir
    const rows = lifecycle({ skillsDir, outDir })
    const width = Math.max(...rows.map((r) => r.name.length)) + 2
    process.stdout.write(`${'skill'.padEnd(width)}${'invoked'.padEnd(9)}${'added'.padEnd(12)}${'sessions'.padEnd(10)}${'uses'.padEnd(6)}status\n`)
    for (const r of rows) {
        process.stdout.write(`${r.name.padEnd(width)}${r.invocation.padEnd(9)}${r.addedAt.slice(0, 10).padEnd(12)}${String(r.sessionsSince).padEnd(10)}${String(r.uses).padEnd(6)}${r.status}\n`)
    }
    const dates = readLog(outDir, 'prompts').map((p) => p.at).sort()
    process.stdout.write(`\nEvidence: the local history log only (${dates[0]?.slice(0, 10) ?? '-'} to ${dates.at(-1)?.slice(0, 10) ?? '-'}). `
        + 'Uses the log did not record are not counted - an archive-candidate is a question for the user, not a verdict.\n')
}
