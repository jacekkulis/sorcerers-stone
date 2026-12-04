#!/usr/bin/env node
// Regression suite for the scanner. Run it after ANY change to scan.mjs or
// tools/history/redaction.txt.
//
//   node ~/.claude/tools/publish/test-scan.mjs
//

import { scanFiles, fingerprint } from './scan.mjs'
import { loadRedactions } from '../history/extract.mjs'

let pass = 0
const failures = []
const check = (name, actual, expected) => {
    const a = JSON.stringify(actual)
    const e = JSON.stringify(expected)
    if (a === e) pass++
    else failures.push(`  ${name}\n    expected ${e}\n    got      ${a}`)
}

// Fixture values are built by concatenation so this file does not trip the scanner itself.
const ANT_KEY = 'sk-' + 'ant-api03-' + 'q'.repeat(30)
const secrets = loadRedactions()
const deny = [/acme/giu, /alice@example\.org/giu]
const run = (files, allow = new Set()) => scanFiles(files, { secrets, deny, allow })
const kinds = (findings) => findings.map((f) => `${f.path}:${f.line}:${f.kind}`)

// --- secrets ---
check('vendor key found', kinds(run([{ path: 'a.md', text: `x\nkey ${ANT_KEY}` }])), ['a.md:2:secret'])
check('key-name secret found', kinds(run([{ path: 'c.json', text: '"API_KEY": "fc-' + '0123456789abcdef"' }])), ['c.json:1:secret'])
check('placeholder YOUR_..._HERE ignored', run([{ path: 'c.json', text: '"API_KEY": "YOUR_FIRECRAWL_KEY_HERE"' }]), [])
check('placeholder xxxxx ignored', run([{ path: 'r.md', text: 'var apiKey = "sk-proj-xxxxx"' }]), [])
check('placeholder shell expansion ignored', run([{ path: 'r.md', text: 'token=$(security find-generic-password)' }]), [])
check('clean text', run([{ path: 'a.md', text: 'nothing to see' }]), [])

// --- denylist: content and path ---
check('deny term in content', kinds(run([{ path: 'a.md', text: 'works at ACME corp' }])), ['a.md:1:deny'])
check('deny term in path', kinds(run([{ path: 'skills/acme-x/SKILL.md', text: 'ok' }])), ['skills/acme-x/SKILL.md:0:deny'])
check('deny e-mail', kinds(run([{ path: 'a.md', text: 'mail alice@example.org' }])), ['a.md:1:deny'])

// --- output never carries the full value ---
const [found] = run([{ path: 'a.md', text: ANT_KEY }])
check('preview masks the value', found.preview.includes(ANT_KEY.slice(8)), false)
check('preview keeps a short prefix', found.preview.startsWith('sk-a'), true)

// --- allowlist: path + fingerprint of the value, nothing broader ---
const allow = new Set([`a.md ${fingerprint(ANT_KEY)}`])
check('allowlisted value suppressed', run([{ path: 'a.md', text: ANT_KEY }], allow), [])
check('same value elsewhere still reported', kinds(run([{ path: 'b.md', text: ANT_KEY }], allow)), ['b.md:1:secret'])
check('finding id is the allowlist key', found.id, `a.md ${fingerprint(ANT_KEY)}`)

// --- binary files are skipped ---
check('binary skipped', run([{ path: 'x.png', text: `\0${ANT_KEY}` }]), [])

console.log(`passed: ${pass}, failed: ${failures.length}`)
if (failures.length) {
    console.log(failures.join('\n'))
    process.exit(1)
}
