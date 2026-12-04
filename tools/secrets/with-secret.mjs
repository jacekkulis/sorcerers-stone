#!/usr/bin/env node
// with-secret - runs a command with secrets taken from the OS secret store, so the model handles a
// secret name and never its value. A permission rule saved from the command line holds `{{NAME}}`,
// not the token, and the value is masked in the command's output by exact match - which also covers
// plain passwords no pattern in redaction.txt can recognise.
//
//   node ~/.claude/tools/secrets/with-secret.mjs NAME[,NAME2] -- <command> [args...]
//
// Each NAME is substituted for `{{NAME}}` in the arguments and also set as environment variable NAME,
// for CLIs that read their token from the environment. The command runs without a shell, so quoting is
// the same on every OS; on Windows a .cmd shim (az, npm) needs an explicit `cmd /c`.
// Secret store: macOS Keychain (generic password, service NAME, account "claude"); Windows Credential
// Manager (generic credential, target NAME). The user stores a value; this script only reads.
// Exit: the command's own code; 2 for usage errors or a missing secret.
//
// Not a boundary against a deliberate bypass: a command that transforms the value (base64, rev)
// before printing it defeats exact-match masking. It prevents accidents, not intent.

import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const NAME = /^[A-Z][A-Z0-9_]*$/
const ACCOUNT = 'claude'

const STORE_HINT = {
    darwin: (name) => `security add-generic-password -s ${name} -a ${ACCOUNT} -U -w   (prompts for the value)`,
    win32: (name) => `cmdkey /generic:${name} /user:${ACCOUNT} /pass   (prompts for the value)`,
}

// CredRead through P/Invoke: Windows ships no cmdlet that returns a generic credential's password.
// The target name travels in an environment variable, never inside the script text.
const WINDOWS_READ = `
$sig = @'
[DllImport("advapi32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
public static extern bool CredRead(string target, int type, int flags, out IntPtr cred);
[DllImport("advapi32.dll")] public static extern void CredFree(IntPtr cred);
[StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
public struct CREDENTIAL { public int Flags; public int Type; public string TargetName; public string Comment;
  public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten; public int CredentialBlobSize;
  public IntPtr CredentialBlob; public int Persist; public int AttributeCount; public IntPtr Attributes;
  public string TargetAlias; public string UserName; }
'@
Add-Type -MemberDefinition $sig -Namespace WithSecret -Name Cred -UsingNamespace System.Runtime.InteropServices
$p = [IntPtr]::Zero
if (-not [WithSecret.Cred]::CredRead($env:WITH_SECRET_TARGET, 1, 0, [ref]$p)) { exit 44 }
$c = [Runtime.InteropServices.Marshal]::PtrToStructure($p, [type][WithSecret.Cred+CREDENTIAL])
[Console]::Out.Write([Runtime.InteropServices.Marshal]::PtrToStringUni($c.CredentialBlob, $c.CredentialBlobSize / 2))
[WithSecret.Cred]::CredFree($p)
`

const READERS = {
    darwin: (name) => execFileSync('security', ['find-generic-password', '-s', name, '-a', ACCOUNT, '-w'],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).replace(/\n$/, ''),
    win32: (name) => execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', WINDOWS_READ],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, WITH_SECRET_TARGET: name } }),
}

class UsageError extends Error {}

export function readSecret(name) {
    const reader = READERS[process.platform]
    if (!reader) throw new UsageError(`no secret store for platform ${process.platform}`)
    try {
        const value = reader(name)
        if (value) return value
    } catch {
        // Not found and access denied both end here; the hint below is the next step either way.
    }
    throw new UsageError(`secret ${name} is not in the secret store. Ask the user to store it:\n  ${STORE_HINT[process.platform](name)}`)
}

export function parseArgs(argv) {
    const separator = argv.indexOf('--')
    if (separator !== 1 || argv.length < 3) throw new UsageError('usage: with-secret.mjs NAME[,NAME2] -- <command> [args...]')
    const names = argv[0].split(',')
    const invalid = names.filter((name) => !NAME.test(name))
    if (invalid.length) throw new UsageError(`invalid secret name(s): ${invalid.join(', ')} (expected UPPER_SNAKE_CASE)`)
    return { names, command: argv[2], args: argv.slice(3) }
}

export const maskValues = (text, secrets) =>
    Object.entries(secrets).reduce((acc, [name, value]) => acc.replaceAll(value, `[REDACTED:${name}]`), text)

export function run({ names, command, args }, read = readSecret) {
    const secrets = Object.fromEntries(names.map((name) => [name, read(name)]))
    const substitute = (arg) => names.reduce((acc, name) => acc.replaceAll(`{{${name}}}`, secrets[name]), arg)
    const result = spawnSync(command, args.map(substitute), {
        env: { ...process.env, ...secrets },
        stdio: ['inherit', 'pipe', 'pipe'],
        maxBuffer: 64 * 1024 * 1024,
    })
    if (result.error) throw new UsageError(`cannot run ${command}: ${result.error.code ?? result.error.message}`)
    return {
        stdout: maskValues(result.stdout.toString('utf8'), secrets),
        stderr: maskValues(result.stderr.toString('utf8'), secrets),
        status: result.status ?? 1,
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    try {
        const { stdout, stderr, status } = run(parseArgs(process.argv.slice(2)))
        process.stdout.write(stdout)
        process.stderr.write(stderr)
        process.exitCode = status
    } catch (error) {
        process.stderr.write(`with-secret: ${error.message}\n`)
        process.exitCode = error instanceof UsageError ? 2 : 1
    }
}
