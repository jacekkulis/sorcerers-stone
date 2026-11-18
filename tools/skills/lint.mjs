#!/usr/bin/env node
// Skill lint - the checkable half of skills/writing-for-agents/references/authoring-checklist.md.
// The checklist is the format spec; this file enforces only what a script can decide, so a rule
// changes in the checklist first and here second.
//
//   node ~/.claude/tools/skills/lint.mjs [<skills dir> ...]     (default: ~/.claude/skills)
//
// Each argument is a directory of skill folders (<dir>/<name>/SKILL.md). Folders starting with
// "." (the .archive) are skipped. Exit 1 on any error; warnings never fail the run.

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname, resolve, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseFrontmatter } from '../lib/frontmatter.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const MAX_DESCRIPTION_CHARS = 1024
// Activation budget: "target under ~5k tokens" for the SKILL.md body, at ~4 characters a token.
const MAX_BODY_CHARS = 20000
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/
const TRIGGER_CUE = /\b(use|load|read|reach for|invoke)\b[^.]*\b(when|whenever|for|before|after|if|on)\b|\btrigger/i
// README.md is the skill's human page (GitHub renders it; Claude Code loads only SKILL.md).
const HUMAN_DOCS = ['CHANGELOG.md', 'INSTALL.md']
const ABSOLUTE_PATH = /(^|[\s(`'"])(\/Users\/|\/home\/|[A-Z]:\\)/m

// Every markdown file in the skill folder, relative to it - references/ included, since a link
// there resolves from its own folder and breaks just as silently.
function markdownFiles(dir, prefix = '') {
    return readdirSync(join(dir, prefix)).flatMap((entry) => {
        const rel = prefix ? `${prefix}/${entry}` : entry
        if (statSync(join(dir, rel)).isDirectory()) return markdownFiles(dir, rel)
        return entry.endsWith('.md') ? [rel] : []
    })
}

// existsSync answers yes for DEEPENING.md when the file is deepening.md on a case-insensitive file
// system, and the link then breaks elsewhere - so the name must match exactly.
function existsExact(path) {
    if (!existsSync(path)) return false
    const parent = dirname(path)
    return parent === path || (readdirSync(parent).includes(basename(path)) && existsExact(parent))
}

// Links inside fenced code are templates for files the skill writes, not references.
function brokenLinks(skillDir, file, text) {
    const prose = text.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1\s*$/gm, '')
    const from = dirname(join(skillDir, file))
    return [...prose.matchAll(/\]\(([^)\s#]+)(?:#[^)]*)?\)/g)]
        .map(([, target]) => target)
        .filter((target) => !/^[a-z]+:/i.test(target) && !existsExact(resolve(from, target)))
        .map((target) => (file === 'SKILL.md' ? `broken link: ${target}` : `broken link in ${file}: ${target}`))
}

export function lintSkill(skillDir) {
    const name = skillDir.split(/[\\/]/).filter(Boolean).at(-1)
    const errors = []
    const warnings = []
    const file = join(skillDir, 'SKILL.md')
    if (!existsSync(file)) return { name, errors: ['SKILL.md missing'], warnings }

    const text = readFileSync(file, 'utf8')
    const { data, quoted, raw, body, errors: parseErrors } = parseFrontmatter(text)
    if (!data) return { name, errors: ['no frontmatter (--- block at the top)'], warnings }
    errors.push(...parseErrors)

    if (!data.name) errors.push('frontmatter: name missing')
    else if (data.name !== name) errors.push(`frontmatter: name "${data.name}" does not match folder "${name}"`)
    else if (!NAME.test(data.name)) errors.push(`frontmatter: name "${data.name}" is not lowercase-hyphenated`)

    const description = data.description
    if (!description) errors.push('frontmatter: description missing')
    else {
        if (!quoted.description && description.includes(': ')) errors.push('frontmatter: unquoted description contains ": " - strict YAML parsers drop the skill')
        if (description.length > MAX_DESCRIPTION_CHARS) errors.push(`frontmatter: description is ${description.length} chars (max ${MAX_DESCRIPTION_CHARS})`)
        const modelInvoked = String(data['disable-model-invocation']) !== 'true'
        if (modelInvoked && !TRIGGER_CUE.test(description)) warnings.push('description has no trigger cue ("Use when ...") - a model-invoked skill may never fire')
    }
    if (/[<>]/.test(raw.replace(/^\s*[A-Za-z0-9_-]+:\s*[>|][-+]?\s*$/gm, ''))) errors.push('frontmatter contains < or > - can inject into the system prompt')

    errors.push(...brokenLinks(skillDir, 'SKILL.md', body))
    for (const file of markdownFiles(skillDir).filter((f) => f !== 'SKILL.md')) {
        errors.push(...brokenLinks(skillDir, file, readFileSync(join(skillDir, file), 'utf8')))
    }
    if (ABSOLUTE_PATH.test(body)) warnings.push('absolute path in body - use relative paths or ~/.claude/...')
    if (body.length > MAX_BODY_CHARS) warnings.push(`body is ${body.length} chars (~${Math.round(body.length / 4)} tokens; target under ~5k) - disclose reference into references/`)
    for (const doc of HUMAN_DOCS) if (existsSync(join(skillDir, doc))) warnings.push(`${doc} in the skill folder - the human page is README.md`)
    return { name, errors, warnings }
}

export function lintSkills(skillsDir) {
    return readdirSync(skillsDir)
        .filter((entry) => !entry.startsWith('.') && statSync(join(skillsDir, entry)).isDirectory())
        .sort()
        .map((entry) => lintSkill(join(skillsDir, entry)))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const dirs = process.argv.slice(2).length ? process.argv.slice(2) : [resolve(HERE, '..', '..', 'skills')]
    const results = dirs.flatMap(lintSkills)
    for (const { name, errors, warnings } of results) {
        for (const e of errors) process.stdout.write(`ERROR ${name}: ${e}\n`)
        for (const w of warnings) process.stdout.write(`warn  ${name}: ${w}\n`)
    }
    const errorCount = results.reduce((n, r) => n + r.errors.length, 0)
    const warningCount = results.reduce((n, r) => n + r.warnings.length, 0)
    process.stdout.write(`skills: ${results.length}, errors: ${errorCount}, warnings: ${warningCount}\n`)
    process.exit(errorCount ? 1 : 0)
}
