// Frontmatter reader shared by the skill lint, the skill lifecycle, the index generator and the
// budget report. Covers the YAML this repo actually writes: `key: value` (plain, 'single' or
// "double" quoted), one level of nested `key: value`, `- item` lists, and `>` / `|` block scalars.
// Anything else is reported as an error rather than guessed at.

const unquote = (value) => {
    if (/^'.*'$/.test(value)) return { value: value.slice(1, -1).replace(/''/g, "'"), quoted: true }
    if (/^".*"$/.test(value)) return { value: value.slice(1, -1).replace(/\\"/g, '"'), quoted: true }
    return { value, quoted: false }
}

// Returns {data, quoted, raw, body, errors}; `data` is null when the file has no frontmatter.
export function parseFrontmatter(text) {
    const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
    if (!match) return { data: null, quoted: {}, raw: '', body: text, errors: [] }
    const raw = match[1]
    const data = {}
    const quoted = {}
    const errors = []
    const lines = raw.split(/\r?\n/)
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i]
        if (!line.trim() || line.trim().startsWith('#')) continue
        const top = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
        if (!top) {
            errors.push(`unparsed frontmatter line ${i + 1}: ${line.trim()}`)
            continue
        }
        const [, key, rest] = top
        const nested = []
        while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) nested.push(lines[++i])
        if (/^[>|][-+]?$/.test(rest)) {
            const joined = nested.map((l) => l.trim())
            data[key] = rest.startsWith('>') ? joined.join(' ') : joined.join('\n')
        } else if (rest === '' && nested.length && nested.every((l) => /^\s+-\s/.test(l))) {
            data[key] = nested.map((l) => unquote(l.replace(/^\s+-\s+/, '').trim()).value)
        } else if (rest === '' && nested.length) {
            data[key] = Object.fromEntries(nested.map((l) => l.trim().match(/^([A-Za-z0-9_-]+):\s*(.*)$/)).filter(Boolean).map(([, k, v]) => [k, unquote(v).value]))
        } else {
            const { value, quoted: isQuoted } = unquote(rest)
            data[key] = value
            quoted[key] = isQuoted
            if (nested.length) errors.push(`continuation lines after "${key}" are not supported`)
        }
    }
    return { data, quoted, raw, body: text.slice(match[0].length), errors }
}
