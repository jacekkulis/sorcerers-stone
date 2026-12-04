#!/usr/bin/env node
// Prompt secret gate - UserPromptSubmit hook. Blocks a prompt that carries a secret-like value, so it
// never reaches the model or the API. It does not keep the value off disk: per the hooks docs the
// submitted text can still land in the session transcript and prompt history, hence the rotate advice.
// `suppressOriginalPrompt` keeps the value out of the block message itself.
//
// Enforcing from the start, a decided exception to observe mode (rules/testing.md): observing would
// let every pasted secret through. The exit for a false positive is a prompt that starts with
// #nosecretcheck; every block and override is logged for review (secret-patterns.mjs).
//
// Off switch: CLAUDE_PROMPT_SECRETS=off

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { maskSecrets, logGate } from './secret-patterns.mjs'

export const OVERRIDE = '#nosecretcheck'

// Returns the hook's JSON output, or null when the prompt passes.
export function decide(prompt) {
    if (typeof prompt !== 'string' || !prompt) return null
    if (prompt.trimStart().startsWith(OVERRIDE)) {
        logGate({ gate: 'prompt', event: 'override' })
        return null
    }
    const { hits } = maskSecrets(prompt)
    if (!hits.length) return null
    logGate({ gate: 'prompt', event: 'block', count: hits.length, hits })
    return {
        decision: 'block',
        reason: `Prompt blocked: it contains ${hits.length} secret-like value(s). It was not sent to the model, `
            + 'but the text can still be in the local transcript - rotate the value and pass it by name '
            + `(tools/secrets/with-secret.mjs). False positive: start the prompt with ${OVERRIDE}.`,
        hookSpecificOutput: { hookEventName: 'UserPromptSubmit', suppressOriginalPrompt: true },
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.env.CLAUDE_PROMPT_SECRETS !== 'off') {
    try {
        const output = decide(JSON.parse(readFileSync(0, 'utf8') || '{}').prompt)
        if (output) process.stdout.write(JSON.stringify(output))
    } catch (error) {
        process.stderr.write(`prompt-secrets: ${error.message}\n`)
    }
}
