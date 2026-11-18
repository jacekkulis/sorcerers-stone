#!/usr/bin/env node
// Session-start reminder: brings the history log up to date and, when failure cases have piled
// up since the last retrospective or a memory dir is due for review, says so in one line each
// (SessionStart stdout reaches the context).
//
// Fails open and silent: any error exits 0 with no output - a reminder must never be the reason
// a session cannot start. Meant for a SessionStart "startup" hook; where hooks
// do not run, /retro starts from extract.mjs by hand.
//
// Off switch: CLAUDE_RETRO_REMINDER=off

import { extract, defaultPaths } from './extract.mjs'
import { buildCases, lastRetro } from './cases.mjs'
import { dueDirs, dueLine } from './memory-review.mjs'
import { fileURLToPath } from 'node:url'

export function reminderLine(outDir) {
    const { total, since } = buildCases({ outDir })
    if (total === 0) return null
    const last = lastRetro(outDir)
    const window = since ? `since ${since.slice(0, 10)}` : 'in the history log (no retro yet)'
    const outcome = last ? ` Last retro: ${last.landed} landed, ${last.rejected} rejected, ${last.open} open.` : ''
    return `Retro: ${total} failure cases ${window}.${outcome} Run /retro when convenient.`
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.env.CLAUDE_RETRO_REMINDER !== 'off') {
    try {
        const { projectsDir, outDir } = defaultPaths()
        extract({ projectsDir, outDir })
        const lines = [reminderLine(outDir), dueLine(dueDirs({ projectsDir, outDir }))].filter(Boolean)
        if (lines.length) process.stdout.write(`${lines.join('\n')}\n`)
    } catch {
        // fail open, see header
    }
}
