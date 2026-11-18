#!/usr/bin/env node
// /learn capture: appends a lesson noted mid-session to the retrospective inbox, where
// cases.mjs picks it up as failure type "noted" in the next /retro.
//
//   node ~/.claude/tools/history/note.mjs "<the lesson, stated for a class of work>"
//
// Writes <history dir>/retro/inbox.jsonl {at, project, session: null, note}; secrets masked.

import { appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defaultPaths, loadRedactions, redact } from './extract.mjs'

export function addNote({ outDir, note, project = process.cwd(), at = new Date().toISOString() }) {
    const text = note.trim()
    if (!text) throw new Error('note is empty')
    mkdirSync(join(outDir, 'retro'), { recursive: true, mode: 0o700 })
    const row = { at, project, session: null, note: redact(text, loadRedactions()) }
    appendFileSync(join(outDir, 'retro', 'inbox.jsonl'), `${JSON.stringify(row)}\n`)
    return row
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const note = process.argv.slice(2).join(' ')
    if (!note.trim()) {
        process.stderr.write('usage: note.mjs "<lesson>"\n')
        process.exit(1)
    }
    const row = addNote({ outDir: defaultPaths().outDir, note })
    process.stdout.write(`noted for the next /retro: ${row.note}\n`)
}
