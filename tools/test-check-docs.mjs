#!/usr/bin/env node
// Regression suite for check-docs.mjs at its real seams: the Stop hook's stdin/stdout contract and
// the --report text. A throwaway git repo carries one BEHIND entry (README.md <- src) and one
// foreign-dirty entry (NOTES.md <- lib). Advisories belong to sessions that edited this repo; a
// session that edited nothing here stays silent (reported 2026-12-01).
//
//   node ~/.claude/tools/test-check-docs.mjs

import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'check-docs.mjs')
const root = realpathSync(mkdtempSync(join(tmpdir(), 'check-docs-'))) // git reports the real path; /var vs /private/var on macOS
const repo = join(root, 'repo')
const env = { ...process.env, TMPDIR: root, CLAUDE_DOCS_CHECK: '' }

const failures = []
const expect = (name, actual, expected) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) failures.push(`${name}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`)
}

const write = (path, text) => {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, text)
}
const commit = (message, date) => {
    const at = { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date }
    execFileSync('git', ['-C', repo, 'add', '-A'], { env })
    execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', message], { env: { ...env, ...at } })
}

// A transcript holding one Edit per file, in the shape editedBySession() reads.
const transcript = (name, files) => {
    const path = join(root, `${name}.jsonl`)
    const lines = files.map(file => JSON.stringify({ message: { content: [{ type: 'tool_use', name: 'Edit', input: { file_path: file } }] } }))
    writeFileSync(path, `${lines.join('\n')}\n`)
    return path
}

const hook = (payload) => {
    const r = spawnSync(process.execPath, [SCRIPT], { cwd: repo, env, input: JSON.stringify(payload), encoding: 'utf8' })
    return { status: r.status, out: r.stdout }
}
const report = () => spawnSync(process.execPath, [SCRIPT, '--report'], { cwd: repo, env, encoding: 'utf8' }).stdout

try {
    execFileSync('git', ['init', '-q', repo], { env })
    write(join(repo, 'CLAUDE.md'), '# Fixture\n\n## Docs map\n- `README.md` — src/**\n- `NOTES.md` — lib/**\n')
    write(join(repo, 'README.md'), 'readme\n')
    write(join(repo, 'NOTES.md'), 'notes\n')
    write(join(repo, 'src/a.js'), '1\n')
    write(join(repo, 'lib/b.js'), '1\n')
    commit('docs', '2026-11-01T10:00:00Z')
    write(join(repo, 'src/a.js'), '2\n')
    commit('code', '2026-11-02T10:00:00Z')
    write(join(repo, 'lib/b.js'), '2\n') // uncommitted, edited by no session under test

    const silent = hook({ session_id: 'none', transcript_path: transcript('none', []) })
    expect('no edits: exit 0, no output', [silent.status, silent.out], [0, ''])

    const outside = hook({ session_id: 'outside', transcript_path: transcript('outside', [join(root, 'elsewhere/x.md')]) })
    expect('edits only outside the repo: no output', [outside.status, outside.out], [0, ''])

    const mine = hook({ session_id: 'mine', transcript_path: transcript('mine', [join(repo, 'src/a.js')]) })
    const message = (() => { try { return JSON.parse(mine.out).systemMessage ?? '' } catch { return '' } })()
    expect('edited a covered file: advisory lists BEHIND', message.includes('README.md  <-  src'), true)
    expect('edited a covered file: advisory lists foreign', message.includes('NOTES.md  <-  lib'), true)

    const legacy = hook({ session_id: 'legacy' })
    // Without a transcript every dirty entry counts as the session's own, so today's verdict is a block.
    expect('no transcript: whole-repo verdict as before', legacy.out.includes('"decision":"block"'), true)

    const text = report()
    expect('--report lists BEHIND', text.includes('Covered code has newer commits than the doc:\n  README.md  <-  src'), true)
    expect('--report lists foreign', text.includes('NOTES.md  <-  lib'), true)
} finally {
    rmSync(root, { recursive: true, force: true })
}

if (failures.length) {
    process.stderr.write(`${failures.join('\n')}\n`)
    process.exit(1)
}
process.stdout.write('check-docs: all checks passed\n')
