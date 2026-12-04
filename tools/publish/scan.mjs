#!/usr/bin/env node
// Publish gate - finds what must not leave the private harness: credentials (the same patterns the
// history log masks, tools/history/redaction.txt) and private terms from publish.deny (company
// names, e-mail, local paths; the file itself is gitignored). Exit 1 on any finding.
//
//   node ~/.claude/tools/publish/scan.mjs [--root <dir>]
//
// <dir> defaults to this repo. A git repo is scanned as tracked + untracked-not-ignored files,
// anything else as a plain tree. Output shows a 4-character prefix of a value, never the value.
// A known false positive is silenced in publish.allow by the finding's id - "<path> <fingerprint>" -
// so the exception covers that one value in that one file and nothing broader.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, dirname, resolve, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { loadPatterns, loadRedactions, argument } from '../history/extract.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))

// Documentation and config templates show where a secret goes; these values are the stand-ins.
const PLACEHOLDER = /^(YOUR_\w+_HERE|\[REDACTED\]|\$.*|.*x{4,}.*)$/i

export const fingerprint = (value) => createHash('sha256').update(value.toLowerCase()).digest('hex').slice(0, 12)

const lineMatches = (line, patterns) => patterns.flatMap((re) => [...line.matchAll(re)]
    .map((m) => m.groups?.secret ?? m[0]))

function finding(path, line, kind, value) {
    return { path, line, kind, id: `${path} ${fingerprint(value)}`, preview: `${value.slice(0, 4)}… (${value.length} chars)` }
}

// files: [{path, text}], path relative and '/'-separated. Returns findings not in `allow`, one per
// value and line - overlapping patterns (sk-ant-… also matches sk-…) would otherwise repeat it.
export function scanFiles(files, { secrets, deny, allow }) {
    const all = files.flatMap(({ path, text }) => {
        const inPath = lineMatches(path, deny).map((v) => finding(path, 0, 'deny', v))
        if (text.includes('\0')) return inPath
        const inText = text.split('\n').flatMap((line, i) => [
            ...lineMatches(line, secrets).filter((v) => !PLACEHOLDER.test(v)).map((v) => finding(path, i + 1, 'secret', v)),
            ...lineMatches(line, deny).map((v) => finding(path, i + 1, 'deny', v)),
        ])
        return [...inPath, ...inText]
    }).filter((f) => !allow.has(f.id))
    return [...new Map(all.map((f) => [`${f.id}:${f.line}`, f])).values()]
}

export function loadAllow(path) {
    if (!existsSync(path)) return new Set()
    return new Set(readFileSync(path, 'utf8').split('\n')
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith('#')))
}

function listFiles(root) {
    if (existsSync(join(root, '.git'))) {
        return execFileSync('git', ['-C', root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
            .split('\0').filter((p) => p && existsSync(join(root, p)))
    }
    const walk = (dir) => readdirSync(dir).flatMap((entry) => {
        const path = join(dir, entry)
        if (entry === '.git') return []
        return statSync(path).isDirectory() ? walk(path) : [relative(root, path).split(sep).join('/')]
    })
    return walk(root)
}

// configDir holds publish.deny and publish.allow. Throws when publish.deny is missing: a scan
// without the private terms would pass everything a secret regex cannot recognise, so it fails closed.
export function scanTree(root, configDir = HERE) {
    const deny = join(configDir, 'publish.deny')
    if (!existsSync(deny)) throw new Error(`missing ${deny} - create it (one regex per line) before publishing`)
    const files = listFiles(root).map((path) => ({ path, text: readFileSync(join(root, path), 'utf8') }))
    return scanFiles(files, { secrets: loadRedactions(), deny: loadPatterns(deny), allow: loadAllow(join(configDir, 'publish.allow')) })
}

export function report(findings) {
    return findings.map((f) => `${f.path}:${f.line}  ${f.kind}  ${f.preview}  id: ${f.id}`).join('\n')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    try {
        const root = resolve(argument('--root') ?? join(HERE, '..', '..'))
        const findings = scanTree(root)
        if (findings.length) {
            process.stdout.write(`${report(findings)}\n\npublish scan: ${findings.length} finding(s) in ${root}\n`)
            process.exit(1)
        }
        process.stdout.write(`publish scan: clean (${root})\n`)
    } catch (error) {
        process.stderr.write(`publish scan: ${error.message}\n`)
        process.exit(2)
    }
}
