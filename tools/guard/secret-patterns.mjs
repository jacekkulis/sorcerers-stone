// Secret detection shared by the hooks that keep values away from the model (redact-output.mjs,
// prompt-secrets.mjs). Hides which patterns apply (tools/history/redaction.txt, the history log's and
// publish gate's set), which values were reviewed as harmless (fingerprints in
// tools/publish/publish.allow, matched in any file, since a hook sees no repo-relative path) and
// where hits are logged. The log holds pattern, count and fingerprint, never a value.

import { appendFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { loadRedactions } from '../history/extract.mjs'
import { fingerprint, loadAllow } from '../publish/scan.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const MASK = '[REDACTED]'

const allowedFingerprints = () =>
    new Set([...loadAllow(join(HERE, '..', 'publish', 'publish.allow'))].map((id) => id.split(/\s+/).at(-1)))

// Same replacement rule as redact() in extract.mjs - a named group masks only the value, so the key
// name stays readable - plus the allowlist, which redact() does not know.
export function maskSecrets(text) {
    const allowed = allowedFingerprints()
    const hits = []
    const masked = loadRedactions().reduce((acc, re) => acc.replace(re, (...args) => {
        const match = args[0]
        const groups = typeof args.at(-1) === 'object' ? args.at(-1) : undefined
        const value = groups?.secret ?? match
        if (value === MASK || allowed.has(fingerprint(value))) return match
        hits.push({ pattern: re.source, fingerprint: fingerprint(value) })
        return groups?.secret ? match.replace(groups.secret, MASK) : MASK
    }), text)
    return { text: masked, hits }
}

export function logGate(entry) {
    try {
        const file = join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'), 'state', 'secret-gates.jsonl')
        mkdirSync(dirname(file), { recursive: true })
        appendFileSync(file, `${JSON.stringify({ ts: new Date().toISOString(), ...entry })}\n`)
    } catch {
        // The log serves the false-positive review; a hook never fails because of it.
    }
}
