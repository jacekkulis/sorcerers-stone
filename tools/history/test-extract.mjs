#!/usr/bin/env node
// Regression suite for the history log. Run it after ANY change to extract.mjs or redaction.txt.
//
//   node ~/.claude/tools/history/test-extract.mjs
//
// Fixtures are synthetic transcripts in a temp directory, shaped like real Claude Code records
// (type, turnOrigin, isMeta, toolUseResult, turn_duration). No real transcript is read.

import { mkdtempSync, mkdirSync, writeFileSync, appendFileSync, readFileSync, readdirSync, utimesSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { promptText, redact, loadRedactions, extract, eventsOf } from './extract.mjs'

let pass = 0
const failures = []
const check = (name, actual, expected) => {
    const a = JSON.stringify(actual)
    const e = JSON.stringify(expected)
    if (a === e) pass++
    else failures.push(`  ${name}\n    expected ${e}\n    got      ${a}`)
}

// --- promptText: what counts as a typed prompt ---
const user = (content, extra = {}) => ({ type: 'user', turnOrigin: 'human', message: { role: 'user', content }, ...extra })
check('plain prompt', promptText(user('zrób plan')), 'zrób plan')
check('legacy record without turnOrigin', promptText(user('hej', { turnOrigin: undefined })), 'hej')
check('meta record', promptText(user('x', { isMeta: true })), null)
check('sidechain record', promptText(user('x', { isSidechain: true })), null)
check('compact summary', promptText(user('summary', { isCompactSummary: true })), null)
check('tool result', promptText(user([{ type: 'tool_result', content: 'ok' }], { toolUseResult: {}, turnOrigin: undefined })), null)
check('task notification', promptText(user('<task-notification>done</task-notification>', { turnOrigin: 'task_notification' })), null)
check('peer message', promptText(user('hi', { turnOrigin: 'peer' })), null)
check('local command output', promptText(user('<local-command-stdout>x</local-command-stdout>')), null)
check('slash command with args', promptText(user('<command-name>/retro</command-name>\n<command-message>retro</command-message>\n<command-args>last week</command-args>')), '/retro last week')
check('slash command without args', promptText(user('<command-name>/clear</command-name>')), '/clear')
check('system-reminder stripped', promptText(user('<system-reminder>ctx</system-reminder>\nfix it')), 'fix it')
check('ide tag stripped', promptText(user('<ide_opened_file>a.cs</ide_opened_file>why?')), 'why?')
check('only a reminder', promptText(user('<system-reminder>ctx</system-reminder>')), null)
check('interrupt marker', promptText(user([{ type: 'text', text: '[Request interrupted by user]' }])), null)
check('text with image', promptText(user([{ type: 'text', text: 'see' }, { type: 'image', source: {} }])), 'see\n[image]')

// --- redact: secrets masked, key names and prose kept ---
const patterns = loadRedactions()
check('anthropic key', redact('key sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123', patterns), 'key [REDACTED]')
check('connection string keeps key name', redact('AccountName=x;AccountKey=abc123==;', patterns), 'AccountName=x;AccountKey=[REDACTED];')
check('bearer token', redact('Authorization: Bearer abcdefghijklmnop12345', patterns), 'Authorization: Bearer [REDACTED]')
check('url credentials', redact('https://user:s3cret@host/db', patterns), 'https://user:[REDACTED]@host/db')
check('password assignment', redact('password: hunter22x', patterns), 'password: [REDACTED]')
check('jwt', redact('t=eyJhbGciOiJIUzI1.eyJzdWIiOiIxMjM0.SflKxwRJSMeKKF2QT4', patterns), 't=[REDACTED]')
check('prose untouched', redact('Ile tokenów zużywa sesja? Hasło do Wi-Fi zmienione.', patterns), 'Ile tokenów zużywa sesja? Hasło do Wi-Fi zmienione.')
// Passwords passed as a command argument; a value starting with $ < { * … or - is a placeholder.
check('mysql -p joined value', redact('mysql -u root -pS3cr3tVal db', patterns), 'mysql -u root -p[REDACTED] db')
check('--password with space', redact('tool --password Hunter2x9 --host h', patterns), 'tool --password [REDACTED] --host h')
check('sshpass -p', redact('sshpass -p Tr0ub4dor ssh u@h', patterns), 'sshpass -p [REDACTED] ssh u@h')
check('curl -u user:pass', redact('curl -u admin:Pa55word https://h', patterns), 'curl -u admin:[REDACTED] https://h')
for (const control of ['mysql -p db', 'mysql -p$PASS db', 'git log -p', 'ssh -p 2222 h', 'curl -u "$U:$P" https://h', 'tool --password <value>', 'mysql -p… db']) {
    check(`placeholder kept: ${control}`, redact(control, patterns), control)
}

// --- extract: turns, final answer, incremental runs, no duplicates ---
const root = mkdtempSync(join(tmpdir(), 'history-test-'))
const projects = join(root, 'projects')
const out = join(root, 'out')
const projectDir = join(projects, '-Users-me-repo')
mkdirSync(projectDir, { recursive: true })
const transcript = join(projectDir, 's1.jsonl')

let n = 0
const rec = (r) => JSON.stringify({ sessionId: 's1', cwd: '/Users/me/repo', uuid: `u${++n}`, timestamp: `2026-10-31T10:00:${String(n).padStart(2, '0')}Z`, ...r })
const prompt = (text) => rec({ type: 'user', turnOrigin: 'human', message: { content: text } })
const assistant = (...blocks) => rec({ type: 'assistant', message: { content: blocks } })
const toolResult = () => rec({ type: 'user', toolUseResult: {}, message: { content: [{ type: 'tool_result' }] } })
const turnEnd = () => rec({ type: 'system', subtype: 'turn_duration' })
const lines = (...items) => items.join('\n') + '\n'

writeFileSync(transcript, lines(
    JSON.stringify({ type: 'ai-title', aiTitle: 'auto title', sessionId: 's1' }),
    prompt('first question'),
    assistant({ type: 'thinking', thinking: 'hmm' }),
    assistant({ type: 'text', text: 'Let me check.' }),
    assistant({ type: 'tool_use', name: 'Bash' }),
    toolResult(),
    assistant({ type: 'text', text: 'Answer one, password=abcdef123.' }),
    turnEnd(),
    prompt('second question'),
    assistant({ type: 'text', text: 'Answer two.' }),
    turnEnd(),
    '{not json',
    JSON.stringify({ type: 'custom-title', customTitle: 'my title', sessionId: 's1' }),
))

const readLog = (dir) => readdirSync(join(out, dir)).flatMap((f) => readFileSync(join(out, dir, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)))
const now = Date.now()

const first = extract({ projectsDir: projects, outDir: out, now })
check('first run counts', [first.prompts, first.answers, first.malformed, first.sessions], [2, 2, 1, 1])
check('prompts logged', readLog('prompts').map((r) => r.prompt), ['first question', 'second question'])
// The mask takes trailing punctuation too: a secret may contain '.', so over-masking is the safe side.
check('answer is text after the last tool use, redacted', readLog('answers')[0].answer, 'Answer one, password=[REDACTED]')
check('answer without tools', readLog('answers')[1].answer, 'Answer two.')
check('record shape', Object.keys(readLog('prompts')[0]), ['at', 'project', 'session', 'prompt', 'uuid'])
check('project is cwd', readLog('prompts')[0].project, '/Users/me/repo')
check('month file', readdirSync(join(out, 'prompts')), ['2026-10.jsonl'])

const second = extract({ projectsDir: projects, outDir: out, now })
check('rerun adds nothing', [second.prompts, second.answers], [0, 0])
check('no duplicates after rerun', readLog('prompts').length, 2)

// An open turn (no turn_duration, file fresh) waits; it is emitted once the turn closes.
appendFileSync(transcript, lines(prompt('third question'), assistant({ type: 'text', text: 'Working on it' })))
check('open turn not emitted', extract({ projectsDir: projects, outDir: out, now }).prompts, 0)
appendFileSync(transcript, lines(assistant({ type: 'text', text: 'Done.' }), turnEnd()))
const closed = extract({ projectsDir: projects, outDir: out, now })
check('closed turn emitted once', [closed.prompts, closed.answers], [1, 1])
check('answer joins text blocks of the closed turn', readLog('answers').at(-1).answer, 'Working on it\n\nDone.')

// A turn left open in a quiet transcript (crash, interrupt) is closed after STALE_MS.
appendFileSync(transcript, lines(prompt('interrupted question')))
const old = new Date(now - 2 * 60 * 60 * 1000)
utimesSync(transcript, old, old)
check('stale open turn emitted without answer', [extract({ projectsDir: projects, outDir: out, now }).prompts, readLog('answers').length], [1, 3])

// A partial last line (writer mid-append) is left for the next run.
appendFileSync(transcript, prompt('partial').slice(0, 20))
check('partial line not consumed', extract({ projectsDir: projects, outDir: out, now }).malformed, 0)

const index = readFileSync(join(out, 'index.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
check('index row', [index.length, index[0].session, index[0].title, index[0].prompts, index[0].answers], [1, 's1', 'my title', 4, 3])

// Losing state.json must not duplicate the log (dedupe by prompt uuid).
rmSync(join(out, 'state.json'))
extract({ projectsDir: projects, outDir: out, now })
check('no duplicates without state', readLog('prompts').length, 4)
const rebuilt = readFileSync(join(out, 'index.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
check('index rebuilt from the log without state', [rebuilt.length, rebuilt[0].title, rebuilt[0].prompts, rebuilt[0].answers], [1, 'my title', 4, 3])

// CLI end to end: the command the user runs, into a fresh output dir with the real clock.
// The partial append above made the transcript fresh again, so the interrupted turn is open
// and waits (3 prompts, not 4); the fresh run also re-counts the one malformed line.
const cli = execFileSync('node', [fileURLToPath(new URL('./extract.mjs', import.meta.url)), '--projects', projects, '--out', join(root, 'cli')], { encoding: 'utf8' })
check('cli summary', cli.trim().split(' -> ')[0], 'history: +3 prompts, +3 answers, +0 events, 1 sessions, 1 malformed lines')

rmSync(root, { recursive: true, force: true })

// --- eventsOf: failure and usage signals ---
const uses = new Map([['t1', { name: 'Bash', input: { command: 'git push' } }], ['t2', { name: 'Edit', input: { file_path: 'a.cs' } }]])
const result = (id, text) => ({ type: 'user', toolUseResult: {}, message: { content: [{ type: 'tool_result', tool_use_id: id, is_error: true, content: text }] } })
check('denied by user', eventsOf(result('t2', "The user doesn't want to proceed with this tool use."), uses), [{ type: 'denied', detail: 'Edit: a.cs' }])
check('denied by permissions', eventsOf(result('t1', 'Permission for this action was denied by the classifier'), uses), [{ type: 'denied', detail: 'Bash: git push' }])
check('ordinary tool error is not an event', eventsOf(result('t1', 'Exit code 1'), uses), [])
check('interrupt', eventsOf({ type: 'user', message: { content: [{ type: 'text', text: '[Request interrupted by user for tool use]' }] } }, uses), [{ type: 'interrupt', detail: '[Request interrupted by user for tool use]' }])
check('stop hook block', eventsOf({ type: 'user', isMeta: true, message: { content: 'Stop hook feedback:\nDocs stale' } }, uses), [{ type: 'stop-block', detail: 'Stop hook feedback:\nDocs stale' }])
check('skill use', eventsOf({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Skill', input: { skill: 'grilling' } }] } }, uses), [{ type: 'skill-use', detail: 'grilling' }])
check('sidechain ignored', eventsOf({ ...result('t1', 'Permission for this action was denied'), isSidechain: true }, uses), [])

// --- extract: events logged once, also after an open turn is re-read ---
const root2 = mkdtempSync(join(tmpdir(), 'history-events-'))
const project2 = join(root2, 'projects', 'p')
mkdirSync(project2, { recursive: true })
const t2 = join(project2, 's2.jsonl')
writeFileSync(t2, lines(
    prompt('do it'),
    rec({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'x1', name: 'Bash', input: { command: 'rm -rf /' } }] } }),
    rec({ type: 'user', toolUseResult: {}, message: { content: [{ type: 'tool_result', tool_use_id: 'x1', is_error: true, content: 'Permission for this action was denied' }] } }),
))
const out2 = join(root2, 'out')
const e1 = extract({ projectsDir: join(root2, 'projects'), outDir: out2, now })
const e2 = extract({ projectsDir: join(root2, 'projects'), outDir: out2, now })
const events = readFileSync(join(out2, 'events', '2026-10.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
check('event logged from an open turn, once', [e1.events, e2.events, events.length], [1, 0, 1])
check('event shape', [events[0].type, events[0].detail, events[0].project, Object.keys(events[0])], ['denied', 'Bash: rm -rf /', '/Users/me/repo', ['at', 'project', 'session', 'type', 'detail', 'uuid']])
rmSync(root2, { recursive: true, force: true })

if (failures.length) console.error(`FAILED\n${failures.join('\n')}`)
console.log(`passed: ${pass}, failed: ${failures.length}`)
process.exit(failures.length ? 1 : 0)
