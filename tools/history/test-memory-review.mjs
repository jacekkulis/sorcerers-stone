#!/usr/bin/env node
// Regression suite for the memory review: dir-to-project mapping, evidence selection, review state
// and the due line of the session-start reminder. Run it after ANY change to memory-review.mjs.
//
//   node ~/.claude/tools/history/test-memory-review.mjs
//
// Fixtures are a synthetic projects dir and history log in a temp directory; no real data is read.

import { mkdtempSync, mkdirSync, writeFileSync, rmSync, utimesSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { sanitize, reviewMemory, recordReview, dueDirs, dueLine } from './memory-review.mjs'

let pass = 0
const failures = []
const check = (name, actual, expected) => {
    const a = JSON.stringify(actual)
    const e = JSON.stringify(expected)
    if (a === e) pass++
    else failures.push(`  ${name}\n    expected ${e}\n    got      ${a}`)
}

// --- sanitize: the dir name Claude Code derives from the working directory ---
check('sanitize home config', sanitize('/Users/me/.claude'), '-Users-me--claude')
check('sanitize nested repo', sanitize('/Users/me/Projects/repos/my_app'), '-Users-me-Projects-repos-my-app')

// --- fixtures ---
const root = mkdtempSync(join(tmpdir(), 'memory-review-test-'))
const projectsDir = join(root, 'projects')
const outDir = join(root, 'out')
const repo = '/Users/me/repo'
const memoryDir = join(projectsDir, sanitize(repo), 'memory')
mkdirSync(memoryDir, { recursive: true })
const note = (file, name, description, body, modifiedAt) => {
    const path = join(memoryDir, file)
    writeFileSync(path, `---\nname: ${name}\ndescription: ${description}\nmetadata:\n  type: project\n---\n\n${body}\n`)
    utimesSync(path, new Date(modifiedAt), new Date(modifiedAt))
}
note('redis.md', 'session-redis-migration', 'Redis migration postponed, Memcached stays main', 'Port lives in `releases/failover`.', '2026-10-10T00:00:00Z')
note('retry.md', 'queue-setup', 'Retry queue enabled', 'No DLQ yet.', '2026-10-10T00:00:00Z')
writeFileSync(join(memoryDir, 'MEMORY.md'), '- [Redis](redis.md) — postponed\n- [Retry](retry.md) — retry\n')

const write = (kind, rows) => {
    mkdirSync(join(outDir, kind), { recursive: true })
    writeFileSync(join(outDir, kind, '2026-10.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
}
const at = (day) => `2026-10-${String(day).padStart(2, '0')}T10:00:00.000Z`
write('prompts', [
    { at: at(5), project: repo, session: 's1', prompt: 'redis migration plan, memcached stays', uuid: 'p1' },
    { at: at(12), project: repo, session: 's2', prompt: 'we start the redis migration in december after all, memcached goes', uuid: 'p2' },
    { at: at(13), project: '/Users/me/other', session: 's3', prompt: 'redis migration in other project, memcached', uuid: 'p3' },
    { at: at(14), project: repo, session: 's4', prompt: 'redis looks nice', uuid: 'p4' },
])
write('answers', [
    { at: at(15), project: repo, session: 's5', answer: 'Port in releases/failover is ready; the migration can start.', promptUuid: 'p5' },
])
writeFileSync(join(outDir, 'index.jsonl'), [
    ...['s1', 's2', 's4', 's5', 's6'].map((session, i) => ({ session, project: repo, title: null, firstAt: at(5 + i), lastAt: at(5 + i), prompts: 1, answers: 0 })),
    { session: 's3', project: '/Users/me/other', title: null, firstAt: at(13), lastAt: at(13), prompts: 1, answers: 0 },
].map((r) => JSON.stringify(r)).join('\n') + '\n')

// --- reviewMemory: evidence is newer, from any project, at least two keyword hits ---
// Notes in one dir often describe work done in other projects, so the whole log is searched.
const review = reviewMemory({ memoryDir, outDir })
check('project resolved from the session index', review.project, repo)
check('MEMORY.md is not a note', review.notes.map((n) => n.file), ['redis.md', 'retry.md'])
const redis = review.notes.find((n) => n.file === 'redis.md')
check('evidence: newer, any project, two hits, rarer keywords first, ties newest first; code span counts as a keyword', redis.evidence.map((e) => e.session), ['s5', 's3', 's2'])
check('evidence shape', Object.keys(redis.evidence[0]), ['at', 'project', 'session', 'kind', 'excerpt'])
check('evidence names its project', redis.evidence[1].project, '/Users/me/other')
check('note without evidence keeps an empty list', review.notes.find((n) => n.file === 'retry.md').evidence, [])

// --- recordReview: checked notes move their cutoff, the dir gets its review time ---
recordReview({ outDir, memoryDir, checked: ['redis.md'], now: Date.parse(at(16)) })
check('checked note: older evidence no longer offered', reviewMemory({ memoryDir, outDir }).notes.find((n) => n.file === 'redis.md').evidence, [])

// --- dueDirs: at least 5 sessions and 24 h since the last review ---
const fresh = mkdtempSync(join(tmpdir(), 'memory-review-due-'))
const freshProjects = join(fresh, 'projects')
const freshMemory = join(freshProjects, sanitize(repo), 'memory')
mkdirSync(freshMemory, { recursive: true })
writeFileSync(join(freshMemory, 'redis.md'), '---\nname: a\ndescription: b\n---\n')
mkdirSync(join(freshProjects, sanitize('/Users/me/empty'), 'memory'), { recursive: true })
const freshOut = join(fresh, 'out')
mkdirSync(freshOut)
const index = (n, project = repo) => Array.from({ length: n }, (_, i) => JSON.stringify({ session: `x${i}`, project, title: null, firstAt: at(20), lastAt: at(20), prompts: 1, answers: 0 })).join('\n') + '\n'
writeFileSync(join(freshOut, 'index.jsonl'), index(5) + index(9, '/Users/me/empty'))
const now = Date.parse(at(21))
check('never reviewed, 5 sessions: due', dueDirs({ projectsDir: freshProjects, outDir: freshOut, now }).map((d) => [d.project, d.sessions]), [[repo, 5]])
check('dir without notes is never due', dueDirs({ projectsDir: freshProjects, outDir: freshOut, now }).some((d) => d.project === '/Users/me/empty'), false)
writeFileSync(join(freshOut, 'index.jsonl'), index(4))
check('4 sessions: not due', dueDirs({ projectsDir: freshProjects, outDir: freshOut, now }), [])
writeFileSync(join(freshOut, 'index.jsonl'), index(5))
recordReview({ outDir: freshOut, memoryDir: freshMemory, checked: [], now: Date.parse(at(19)) })
check('sessions after the review count', dueDirs({ projectsDir: freshProjects, outDir: freshOut, now }).map((d) => d.sessions), [5])
recordReview({ outDir: freshOut, memoryDir: freshMemory, checked: [], now: Date.parse('2026-10-21T00:00:00Z') })
check('reviewed under 24 h ago: not due', dueDirs({ projectsDir: freshProjects, outDir: freshOut, now }), [])

// --- dueLine: one line for the reminder, home shortened ---
check('due line', dueLine([{ project: '/Users/me/repo', sessions: 7 }, { project: '/Users/me/.claude', sessions: 5 }], '/Users/me'), 'Memory review due: ~/repo (7 sessions), ~/.claude (5 sessions). Run /retro memory when convenient.')
check('no due line when nothing is due', dueLine([], '/Users/me'), null)

rmSync(root, { recursive: true, force: true })
rmSync(fresh, { recursive: true, force: true })

if (failures.length) console.error(`FAILED\n${failures.join('\n')}`)
console.log(`passed: ${pass}, failed: ${failures.length}`)
process.exit(failures.length ? 1 : 0)
