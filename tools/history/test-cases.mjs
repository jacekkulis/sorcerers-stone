#!/usr/bin/env node
// Regression suite for failure cases and the session-start reminder. Run it after ANY change to
// cases.mjs, corrections.txt or reminder.mjs.
//
//   node ~/.claude/tools/history/test-cases.mjs
//
// Fixtures are a synthetic history log in a temp directory; no real log is read.

import { mkdtempSync, mkdirSync, writeFileSync, rmSync, utimesSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { buildCases, lastRetro, loadCorrections } from './cases.mjs'
import { reminderLine } from './reminder.mjs'
import { extract } from './extract.mjs'
import { addNote } from './note.mjs'

let pass = 0
const failures = []
const check = (name, actual, expected) => {
    const a = JSON.stringify(actual)
    const e = JSON.stringify(expected)
    if (a === e) pass++
    else failures.push(`  ${name}\n    expected ${e}\n    got      ${a}`)
}

// --- corrections.txt: what reads as a correction ---
const corrections = loadCorrections()
const isCorrection = (text) => corrections.some((re) => {
    re.lastIndex = 0
    return re.test(text)
})
for (const text of ['nie, to nie tak', 'Nie rób tego', 'znowu nie działa', 'mówiłem, że bez commitów', 'cofnij to', 'czemu nie wszystkie?', "that's wrong", 'still failing', 'Źle policzyłeś']) {
    check(`correction: ${text}`, isCorrection(text), true)
}
for (const text of ['zrób plan', 'generuj', 'dodaj test', 'niezły pomysł', 'stopwatch app', 'run the build', 'nieprawdopodobne wyniki, pokaż mi']) {
    check(`not a correction: ${text}`, isCorrection(text), false)
}

// --- buildCases over a synthetic log ---
const root = mkdtempSync(join(tmpdir(), 'cases-test-'))
const write = (kind, rows) => {
    mkdirSync(join(root, kind), { recursive: true })
    writeFileSync(join(root, kind, '2026-10.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
}
const at = (minute) => `2026-10-20T10:${String(minute).padStart(2, '0')}:00Z`
const p = (minute, session, prompt) => ({ at: at(minute), project: '/repo', session, prompt, uuid: `p${minute}` })
write('prompts', [
    p(1, 'a', 'nie wiem od czego zacząć, pomóż'),
    p(2, 'a', 'nie, to nie tak - bez commitów'),
    p(3, 'a', 'please refactor the payment module into smaller services'),
    p(4, 'a', 'refactor the payment module into smaller services please'),
    p(5, 'a', '/retro'),
    p(6, 'b', 'znowu nie działa'),
    p(17, 'a', 'zrób to inaczej'),
])
write('answers', [
    { at: at(1), project: '/repo', session: 'a', answer: 'Zacznijmy od commita.', promptUuid: 'p1' },
    { at: at(3), project: '/repo', session: 'a', answer: 'Done.', promptUuid: 'p3' },
])
write('events', [
    ...Array.from({ length: 7 }, (_, i) => ({ at: at(10 + i), project: '/repo', session: 'a', type: 'denied', detail: `Bash: cmd${i}`, uuid: `e${i}` })),
    { at: at(20), project: '/repo', session: 'a', type: 'skill-use', detail: 'grilling', uuid: 'e20' },
    { at: at(21), project: '/repo', session: 'a', type: 'stop-block', detail: 'Stop hook feedback: docs stale', uuid: 'e21' },
])

const all = buildCases({ outDir: root, until: '2026-10-21T00:00:00Z', corrections })
check('types found', Object.keys(all.groups).sort(), ['correction', 'denied', 'repeat', 'stop-block'])
check('total', all.total, 7 + 1 + 1 + 1)
check('correction only after an answer, with that answer as context', all.groups.correction.examples.map((c) => [c.excerpt, c.context]), [['nie, to nie tak - bez commitów', 'Zacznijmy od commita.']])
check('first prompt of a session is never a correction', all.groups.correction.count, 1)
check('repeat against an earlier prompt', all.groups.repeat.examples.map((c) => c.context), ['please refactor the payment module into smaller services'])
check('skill use is not a failure case', 'skill-use' in all.groups, false)
check('examples capped at 5, most recent first', [all.groups.denied.count, all.groups.denied.examples.length, all.groups.denied.examples[0].excerpt], [7, 5, 'Bash: cmd6'])
check('example shape', Object.keys(all.groups['stop-block'].examples[0]), ['at', 'project', 'session', 'excerpt'])
check('denied carries the next prompt of its session', all.groups.denied.examples[0].next, 'zrób to inaczej')
check('all: every example shown', buildCases({ outDir: root, until: '2026-10-21T00:00:00Z', corrections, all: true }).groups.denied.examples.length, 7)

// --- amend and dismissed: user-side noise kept out of repeat, interrupt and denied ---
const noiseRoot = mkdtempSync(join(tmpdir(), 'cases-noise-'))
const writeTo = (dir, kind, rows) => {
    mkdirSync(join(dir, kind), { recursive: true })
    writeFileSync(join(dir, kind, '2026-10.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
}
const sec = (minute, second) => `2026-10-20T10:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}Z`
const ps = (minute, second, session, prompt) => ({ at: sec(minute, second), project: '/repo', session, prompt, uuid: `${session}${minute}${second}` })
const mail = 'dodaj w mailu krótkie zdanie o phishingu oraz hasłach'
const mailExtended = `${mail} i o tym ze nie wysylam danych`
writeTo(noiseRoot, 'prompts', [
    ps(40, 0, 'c', mail),
    ps(40, 20, 'c', mailExtended),
    ps(50, 0, 'c', mailExtended),
    ps(41, 0, 'd', 'sprawdz logi serwera produkcyjnego z ostatniej nocy'),
    ps(45, 0, 'd', 'sprawdz logi serwera produkcyjnego z ostatniej nocy'),
    ps(42, 0, 'e', 'opisz architekture modulu platnosci bardzo szczegolowo'),
    ps(43, 0, 'e', 'zamiast tego zrob liste plikow do usuniecia'),
])
writeTo(noiseRoot, 'answers', [
    { at: sec(41, 0), project: '/repo', session: 'c', answer: 'Dodane.', promptUuid: 'c4020' },
])
writeTo(noiseRoot, 'events', [
    { at: sec(40, 10), project: '/repo', session: 'c', type: 'interrupt', detail: '[Request interrupted by user]', uuid: 'n1' },
    { at: sec(42, 30), project: '/repo', session: 'e', type: 'interrupt', detail: '[Request interrupted by user]', uuid: 'n2' },
    { at: sec(51, 0), project: '/repo', session: 'c', type: 'denied', detail: 'AskUserQuestion:', uuid: 'n3' },
    { at: sec(52, 0), project: '/repo', session: 'c', type: 'denied', detail: 'Bash: rm -rf build', uuid: 'n4' },
])
const noise = buildCases({ outDir: noiseRoot, until: '2026-10-21T00:00:00Z', corrections })
check('unanswered resend within 2 min is amend, with the earlier prompt as context', noise.groups.amend?.examples.map((c) => [c.excerpt, c.context]), [[mailExtended, mail]])
check('resend after an answer, or after 2 min, stays repeat', noise.groups.repeat?.examples.map((c) => c.session).sort(), ['c', 'd'])
check('interrupt followed by an amend is folded into the amend', noise.groups.interrupt?.examples.map((c) => c.session), ['e'])
check('dismissed question dialog is its own type, other denials stay denied', [noise.groups.dismissed?.count, noise.groups.denied?.examples.map((c) => c.excerpt)], [1, ['Bash: rm -rf build']])
rmSync(noiseRoot, { recursive: true, force: true })

// --- the window starts at the newest retro's `until` ---
mkdirSync(join(root, 'retro', 'proposals'), { recursive: true })
writeFileSync(join(root, 'retro', 'proposals', '2026-10-01.md'), '---\nuntil: 2026-10-01T00:00:00Z\n---\n')
writeFileSync(join(root, 'retro', 'proposals', '2026-10-20.md'), [
    '---', 'since: 2026-10-01T00:00:00Z', `until: ${at(15)}`, '---',
    '## P1 - hook', 'Status: landed', '## P2 - rule', 'Status: rejected', '## P3 - skill', 'Status: open',
].join('\n'))
writeFileSync(join(root, 'retro', 'proposals', 'INDEX.md'), '# Index\n')
check('lastRetro reads the newest proposal file', lastRetro(root), { file: '2026-10-20.md', until: at(15), landed: 1, rejected: 1, open: 1 })
// A memory review file has no window; it must never become the newest retro.
writeFileSync(join(root, 'retro', 'proposals', 'memory-2026-10-21.md'), '---\ndescription: Memory review\n---\n## P1 - fix note\nStatus: open\n')
check('memory review file is not a retro', lastRetro(root).file, '2026-10-20.md')
const windowed = buildCases({ outDir: root, until: '2026-10-21T00:00:00Z', corrections })
check('window after the last retro', [windowed.since, windowed.total, windowed.groups.denied.count], [at(15), 2, 1])
check('explicit since wins', buildCases({ outDir: root, since: at(0), until: '2026-10-21T00:00:00Z', corrections }).total, 10)

// --- /learn notes: inbox entries are cases of type "noted", never sampled ---
for (let i = 0; i < 6; i++) addNote({ outDir: root, note: `lesson ${i} api_key=abcdef123456`, project: '/repo', at: at(30 + i) })
const withNotes = buildCases({ outDir: root, until: '2026-10-21T00:00:00Z', corrections })
check('notes all shown, secrets masked', [withNotes.groups.noted.count, withNotes.groups.noted.examples.length, withNotes.groups.noted.examples[0].excerpt], [6, 6, 'lesson 5 api_key=[REDACTED]'])
rmSync(join(root, 'retro', 'inbox.jsonl'))
let emptyNote = null
try { addNote({ outDir: root, note: '  ' }) } catch (error) { emptyNote = error.message }
check('empty note rejected', emptyNote, 'note is empty')

// --- reminder line ---
check('reminder line', reminderLine(root), 'Retro: 2 failure cases since 2026-10-20. Last retro: 1 landed, 1 rejected, 1 open. Run /retro when convenient.')
const empty = mkdtempSync(join(tmpdir(), 'cases-empty-'))
check('no reminder without failure cases', reminderLine(empty), null)

// --- extract lock: a concurrent run backs off, a stale lock is taken over ---
const projects = join(empty, 'projects')
mkdirSync(projects)
mkdirSync(join(empty, 'out', '.lock'), { recursive: true })
check('fresh lock: run backs off', extract({ projectsDir: projects, outDir: join(empty, 'out') }).locked, true)
const old = new Date(Date.now() - 10 * 60 * 1000)
utimesSync(join(empty, 'out', '.lock'), old, old)
check('stale lock: run proceeds and releases', [extract({ projectsDir: projects, outDir: join(empty, 'out') }).locked, existsSync(join(empty, 'out', '.lock'))], [undefined, false])

rmSync(root, { recursive: true, force: true })
rmSync(empty, { recursive: true, force: true })

if (failures.length) console.error(`FAILED\n${failures.join('\n')}`)
console.log(`passed: ${pass}, failed: ${failures.length}`)
process.exit(failures.length ? 1 : 0)
