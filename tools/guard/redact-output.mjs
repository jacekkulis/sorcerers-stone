#!/usr/bin/env node
// Output redaction - PostToolUse hook for Bash, Read and Grep (add PowerShell where it is used). Masks secret-like values
// in the tool result before the model sees it, by returning `updatedToolOutput`. Every string in the
// result is masked and the structure is kept, because a built-in tool's output that does not match
// its schema is ignored. Verified with a headless probe on 2026-11-18: Bash (stdout/stderr) and Read
// (file.content) arrive masked, and the transcript on disk holds the masked version only.
// It never blocks; each masking is logged for the false-positive review (secret-patterns.mjs).
//
// Off switch: CLAUDE_REDACT_OUTPUT=off

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { maskSecrets, logGate } from './secret-patterns.mjs'

export function redactValue(value) {
    if (typeof value === 'string') return maskSecrets(value)
    if (Array.isArray(value)) {
        const parts = value.map(redactValue)
        return { text: parts.map((p) => p.text), hits: parts.flatMap((p) => p.hits) }
    }
    if (value && typeof value === 'object') {
        const entries = Object.entries(value).map(([key, item]) => [key, redactValue(item)])
        return { text: Object.fromEntries(entries.map(([key, p]) => [key, p.text])), hits: entries.flatMap(([, p]) => p.hits) }
    }
    return { text: value, hits: [] }
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.env.CLAUDE_REDACT_OUTPUT !== 'off') {
    try {
        const payload = JSON.parse(readFileSync(0, 'utf8') || '{}')
        const { text, hits } = redactValue(payload.tool_response)
        if (hits.length) {
            logGate({ gate: 'output', tool: payload.tool_name, count: hits.length, hits })
            process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', updatedToolOutput: text } }))
        }
    } catch (error) {
        process.stderr.write(`redact-output: ${error.message}\n`)
    }
}
