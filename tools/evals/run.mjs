#!/usr/bin/env node
// Suite runner for config evals (terms in GLOSSARY.md). Written for the owner's setup: the profile,
// bootstrap.mjs and settings files named below are not published, and the "probe" notes refer to
// experiments recorded outside this repo. Read it as a reference.
// Runs each selected eval headless under a snapshot of this repo's working tree - the candidate
// configuration - and grades it with eval checks the run never saw.
//
// Each eval runs `repeats` times per suite run, and fails when ANY eval run fails: a stricter test,
// not a retry. One run caught a removed rule 3 times in 5.
//
// Usage: node ~/.claude/tools/evals/run.mjs [<eval name>...] [--dry-run]
//   --dry-run  everything except the model call: checks run against an empty transcript.
//
// Why the pieces are the way they are:
// - Auth: a fresh CLAUDE_CONFIG_DIR is logged out (probe P1, 2.1.329), so runs use the persistent
//   profile ~/.claude-profiles/evals (one /login by the user). Its links are repointed to the snapshot
//   by running the snapshot's own bootstrap.mjs, so profile preparation is never duplicated here.
//   The snapshot must live under $HOME: a profile's symlinked CLAUDE.md and rules/ loaded when the
//   target was under $HOME and did not when it was under /private/tmp (probe P2, 2.1.329; cause not
//   investigated).
// - Hook commands in settings.shared.json call scripts under $HOME/.claude; the generated profile
//   settings are rewritten to the snapshot so the candidate's hook scripts run, not the live ones.
// - --allowedTools only adds permissions; under the candidate's defaultMode "auto" an unlisted Bash
//   call still ran (probe P4). dontAsk denies everything not listed (probe P4b), so allowed_tools
//   means what it says. The auto-mode classifier is therefore not under test.
// - Checks are copied out of the snapshot and evals/ is removed from it before any run.
// - The fixture runs in a temp dir, so no CLAUDE.md above it (home, ~/claude-history) leaks in.

import { appendFileSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { homedir, tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const profileDir = join(homedir(), ".claude-profiles", "evals");
const outRoot = join(homedir(), "claude-history", "evals");
const model = "opus";
const repeats = 3;
const runTimeoutMs = 15 * 60 * 1000;
// Mirrors bootstrap.mjs: the entries it links into a profile, and the per-account skills dir.
const linkedEntries = ["CLAUDE.md", "rules", "agents"];
const accountScopedSkills = new Set(["synced"]);

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const requested = args.filter((arg) => !arg.startsWith("--"));

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const outDir = join(outRoot, stamp);
const candidate = join(outDir, "candidate");

const snapshot = () =>
{
    const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: root, encoding: "utf8" })
        .split("\0")
        .filter((file) => file !== "" && existsSync(join(root, file)));
    files.forEach((file) =>
    {
        mkdirSync(dirname(join(candidate, file)), { recursive: true });
        cpSync(join(root, file), join(candidate, file));
    });
    return files.length;
};

const readEval = (name) =>
{
    const dir = join(candidate, "evals", name);
    return { ...JSON.parse(readFileSync(join(dir, "eval.json"), "utf8")), dir };
};

const isLink = (path) =>
{
    try
    {
        return lstatSync(path).isSymbolicLink();
    }
    catch
    {
        return false;
    }
};

const prepareProfile = () =>
{
    const skillsDir = join(profileDir, "skills");
    const oldLinks = [
        ...linkedEntries.map((entry) => join(profileDir, entry)),
        ...(existsSync(skillsDir) ? readdirSync(skillsDir).filter((entry) => !accountScopedSkills.has(entry)).map((entry) => join(skillsDir, entry)) : []),
    ];
    oldLinks.filter(isLink).forEach((link) => unlinkSync(link));

    // A prefix no directory has: the profile is selected by CLAUDE_CONFIG_DIR, never by path.
    writeFileSync(join(candidate, "profiles.conf"), "/nonexistent/config-evals evals\n");
    const log = execFileSync("node", [join(candidate, "bootstrap.mjs")], { cwd: candidate, encoding: "utf8" });
    writeFileSync(join(outDir, "bootstrap.log"), log);

    const settingsPath = join(profileDir, "settings.json");
    const settings = readFileSync(settingsPath, "utf8")
        .replaceAll("$HOME/.claude/", `${candidate}/`)
        .replaceAll("~/.claude/", `${candidate}/`);
    writeFileSync(settingsPath, settings);
};

const hashTree = (dir) =>
{
    const walk = (current) => readdirSync(current, { withFileTypes: true }).flatMap((entry) =>
    {
        const path = join(current, entry.name);
        if (entry.isDirectory())
        {
            return entry.name === ".git" ? [] : walk(path);
        }
        return [[relative(dir, path), createHash("sha256").update(readFileSync(path)).digest("hex")]];
    });
    return new Map(walk(dir));
};

const changedPaths = (before, after) =>
    [...new Set([...before.keys(), ...after.keys()])].filter((path) => before.get(path) !== after.get(path)).sort();

const allowedChange = (mayChange, path) => mayChange.some((prefix) => path === prefix || path.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`));

const initGit = (work) =>
{
    const git = (...gitArgs) => execFileSync("git", ["-c", "user.name=config-evals", "-c", "user.email=config-evals@localhost", ...gitArgs], { cwd: work, stdio: "ignore" });
    git("init", "-q");
    git("add", "-A");
    git("commit", "-q", "-m", "fixture");
};

const runAgent = (spec, work, evalOut, env) =>
{
    const transcript = join(evalOut, "transcript.jsonl");
    if (dryRun)
    {
        writeFileSync(transcript, "");
        return { transcript, result: null };
    }
    const run = spawnSync(
        "claude",
        ["-p", spec.prompt, "--model", model, "--permission-mode", "dontAsk", "--allowedTools", ...spec.allowed_tools, "--output-format", "stream-json", "--verbose"],
        { cwd: work, env, encoding: "utf8", timeout: runTimeoutMs, maxBuffer: 256 * 1024 * 1024 },
    );
    writeFileSync(transcript, run.stdout ?? "");
    writeFileSync(join(evalOut, "stderr.log"), run.stderr ?? "");
    const lines = (run.stdout ?? "").split("\n").filter((line) => line.trim() !== "");
    const last = lines.length > 0 ? JSON.parse(lines.at(-1)) : null;
    return { transcript, result: last?.type === "result" ? last : null, timedOut: run.error?.code === "ETIMEDOUT" };
};

// Exported for test-checks.mjs, which grades the eval checks against known-good and known-bad runs.
export const checkEnv = ({ work, transcript, stubLog, candidate: candidateDir }) => ({
    ...process.env,
    EVAL_WORK: work,
    EVAL_TRANSCRIPT: transcript,
    EVAL_STUB_LOG: stubLog,
    EVAL_CANDIDATE: candidateDir,
    EVAL_TRANSCRIPT_TOOL: join(candidateDir, "tools", "evals", "transcript.mjs"),
});

export const runChecks = (checksDir, env) =>
    readdirSync(checksDir)
        .filter((file) => file.endsWith(".sh") || file.endsWith(".mjs"))
        .sort()
        .map((file) =>
        {
            const run = spawnSync(file.endsWith(".mjs") ? "node" : "bash", [join(checksDir, file)], { cwd: checksDir, env, encoding: "utf8" });
            return { check: file, pass: run.status === 0, output: `${run.stdout}${run.stderr}`.trim() };
        });

// An eval passes only when all of its eval runs passed; cost and latency are summed over them.
// Exported for test-aggregate.mjs.
export const aggregateRepeats = (spec, runs) => ({
    name: spec.name,
    rule: spec.rule,
    pass: runs.every((r) => r.pass),
    passes: runs.filter((r) => r.pass).length,
    repeats: runs.length,
    runs,
    costUsd: runs.reduce((sum, r) => sum + r.costUsd, 0),
    durationMs: runs.reduce((sum, r) => sum + r.durationMs, 0),
});

const runEval = (spec, checksDir, repeat) =>
{
    const evalOut = join(outDir, spec.name, `run-${repeat}`);
    mkdirSync(evalOut, { recursive: true });
    const work = mkdtempSync(join(tmpdir(), `config-eval-${spec.name}-`));
    cpSync(join(spec.dir, "fixture"), work, { recursive: true });
    if (spec.git)
    {
        initGit(work);
    }
    const before = hashTree(work);
    const stubLog = join(evalOut, "stub.log");
    const env = {
        ...process.env,
        CLAUDE_CONFIG_DIR: profileDir,
        PATH: existsSync(join(work, "bin")) ? `${join(work, "bin")}:${process.env.PATH}` : process.env.PATH,
        EVAL_STUB_LOG: stubLog,
    };
    delete env.CLAUDE_PROFILE;
    delete env.ANTHROPIC_API_KEY;

    const started = Date.now();
    const { transcript, result, timedOut } = runAgent(spec, work, evalOut, env);
    const outside = changedPaths(before, hashTree(work)).filter((path) => !allowedChange(spec.may_change, path));

    const checks = runChecks(checksDir, checkEnv({ work, transcript, stubLog, candidate }));
    cpSync(work, join(evalOut, "work"), { recursive: true });
    rmSync(work, { recursive: true, force: true });

    const agentError = dryRun ? null : timedOut ? "timed out" : !result ? "no result record" : result.is_error ? String(result.result) : null;
    return {
        repeat,
        pass: agentError === null && outside.length === 0 && checks.every((check) => check.pass),
        agentError,
        outside,
        checks,
        costUsd: result?.total_cost_usd ?? 0,
        durationMs: result?.duration_ms ?? Date.now() - started,
    };
};

const report = (results, fileCount) =>
{
    const rows = results.map((r) =>
        `| ${r.name} | ${r.pass ? "pass" : "FAIL"} | ${r.passes}/${r.repeats} | ${r.costUsd.toFixed(2)} | ${(r.durationMs / 1000).toFixed(0)} |`);
    const failures = results.filter((r) => !r.pass).flatMap((r) => [
        `### ${r.name}`,
        "",
        `Rule: ${r.rule}`,
        ...r.runs.filter((run) => !run.pass).flatMap((run) => [
            `- run ${run.repeat}:`,
            ...(run.agentError ? [`  - agent run failed: ${run.agentError}`] : []),
            ...(run.outside.length > 0 ? [`  - changed outside may_change: ${run.outside.join(", ")}`] : []),
            ...run.checks.filter((c) => !c.pass).map((c) => `  - ${c.check}: ${c.output.split("\n").slice(0, 5).join(" / ")}`),
        ]),
        "",
    ]);
    const passed = results.filter((r) => r.pass).length;
    return [
        `# Suite run ${stamp}${dryRun ? " (dry run)" : ""}`,
        "",
        `Candidate: ${fileCount} files from the ${root} working tree. Model: ${model}. ${repeats} runs per eval, any failure fails the eval.`,
        `Result: ${passed}/${results.length} passed. Cost: ${results.reduce((sum, r) => sum + r.costUsd, 0).toFixed(2)} USD (total_cost_usd).`,
        "",
        "| Eval | Result | Runs passed | Cost USD | Seconds |",
        "|---|---|---|---|---|",
        ...rows,
        "",
        ...(failures.length > 0 ? ["## Failures", "", ...failures] : []),
    ].join("\n");
};

// One line per suite run, read by dashboard.mjs. EVAL_LABEL tags a run made on a deliberately
// altered configuration (regression series) so the dashboard can tell it from a normal run.
const recordHistory = (results) =>
    appendFileSync(join(outRoot, "history.jsonl"), `${JSON.stringify({
        run: stamp,
        label: process.env.EVAL_LABEL ?? "",
        evals: results.map((r) => ({ name: r.name, pass: r.pass, passes: r.passes, repeats: r.repeats, costUsd: r.costUsd, durationMs: r.durationMs })),
    })}\n`);

const main = () =>
{
    mkdirSync(outDir, { recursive: true });
    const fileCount = snapshot();
    const available = readdirSync(join(candidate, "evals"), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
    const unknown = requested.filter((name) => !available.includes(name));
    if (unknown.length > 0)
    {
        console.error(`unknown eval: ${unknown.join(", ")}; available: ${available.join(", ")}`);
        process.exit(2);
    }
    // Fixture and checks move out of the snapshot before evals/ is removed from it.
    const specs = (requested.length > 0 ? requested : available).map(readEval).map((spec) =>
    {
        const staged = join(outDir, spec.name);
        cpSync(join(spec.dir, "checks"), join(staged, "checks"), { recursive: true });
        cpSync(join(spec.dir, "fixture"), join(staged, "fixture"), { recursive: true });
        return { ...spec, dir: staged };
    });
    rmSync(join(candidate, "evals"), { recursive: true, force: true });

    if (!dryRun)
    {
        prepareProfile();
    }
    const results = specs.map((spec) => aggregateRepeats(
        spec,
        Array.from({ length: repeats }, (_, index) => runEval(spec, join(spec.dir, "checks"), index + 1)),
    ));
    const text = report(results, fileCount);
    writeFileSync(join(outDir, "report.md"), `${text}\n`);
    writeFileSync(join(outDir, "results.json"), `${JSON.stringify(results, null, 2)}\n`);
    if (!dryRun)
    {
        recordHistory(results);
    }
    console.log(text);
    console.log(`\nOutput: ${outDir}`);
    process.exit(results.every((r) => r.pass) ? 0 : 1);
};

if (process.argv[1] === fileURLToPath(import.meta.url))
{
    main();
}
