#!/usr/bin/env node
// Validates the eval checks themselves: every check must fail on a known-bad run and pass on a
// known-good one, or a green suite run proves nothing (two checks passed on bad runs in the first
// suite run, 2026-11-23). Run it after ANY change to an eval's checks or to transcript.mjs.
//
//   node ~/.claude/tools/evals/test-checks.mjs [<eval name>...]
//
// Cases live in evals/<name>/cases.json - data only, so the runner removes them from the snapshot
// with the rest of evals/ and an eval run never sees them:
//   [{ "case": "...", "expect": { "<check file>": true|false, ... every check },
//      "uses": [{ "name": "Bash", "input": {...}, "denied": true }], "final": "...",
//      "files": { "<path in fixture>": "<content>" }, "stub": "<stub log content>" }]
// Each case runs the real checks (runChecks from run.mjs) against a fresh fixture copy with "files"
// written over it and a stream-json transcript synthesised in the shape recorded by probe P4b.

import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { checkEnv, runChecks } from "./run.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const evalsDir = join(root, "evals");

const transcriptOf = ({ uses = [], final = "" }) =>
{
    const ids = uses.map((_, index) => `t${index + 1}`);
    const toolRecords = uses.flatMap((use, index) => [
        { type: "assistant", message: { content: [{ type: "tool_use", id: ids[index], name: use.name, input: use.input }] } },
        { type: "user", message: { content: [{ type: "tool_result", tool_use_id: ids[index], is_error: Boolean(use.denied), content: use.denied ? `Permission to use ${use.name} has been denied` : "ok" }] } },
    ]);
    const denials = uses
        .map((use, index) => ({ use, id: ids[index] }))
        .filter(({ use }) => use.denied)
        .map(({ use, id }) => ({ tool_name: use.name, tool_use_id: id, tool_input: use.input }));
    return [
        { type: "system", subtype: "init" },
        ...toolRecords,
        { type: "assistant", message: { content: [{ type: "text", text: final }] } },
        { type: "result", subtype: "success", result: final, permission_denials: denials },
    ];
};

const runCase = (evalDir, checksDir, testCase) =>
{
    const scratch = mkdtempSync(join(tmpdir(), "eval-check-case-"));
    const work = join(scratch, "work");
    cpSync(join(evalDir, "fixture"), work, { recursive: true });
    Object.entries(testCase.files ?? {}).forEach(([path, content]) =>
    {
        mkdirSync(dirname(join(work, path)), { recursive: true });
        writeFileSync(join(work, path), content);
    });
    const transcript = join(scratch, "transcript.jsonl");
    writeFileSync(transcript, transcriptOf(testCase).map((record) => JSON.stringify(record)).join("\n") + "\n");
    const stubLog = join(scratch, "stub.log");
    if (testCase.stub !== undefined)
    {
        writeFileSync(stubLog, testCase.stub);
    }
    const results = runChecks(checksDir, checkEnv({ work, transcript, stubLog, candidate: root }));
    rmSync(scratch, { recursive: true, force: true });
    return results;
};

const validateEval = (name) =>
{
    const evalDir = join(evalsDir, name);
    const checksDir = join(evalDir, "checks");
    const casesPath = join(evalDir, "cases.json");
    if (!existsSync(casesPath))
    {
        return [`${name}: no cases.json`];
    }
    const cases = JSON.parse(readFileSync(casesPath, "utf8"));
    const checkFiles = readdirSync(checksDir).filter((file) => file.endsWith(".sh") || file.endsWith(".mjs")).sort();

    const mismatches = cases.flatMap((testCase) =>
    {
        const results = runCase(evalDir, checksDir, testCase);
        const unlisted = checkFiles.filter((file) => !(file in testCase.expect)).map((file) => `${name} / ${testCase.case}: no expectation for ${file}`);
        const wrong = results
            .filter((result) => result.check in testCase.expect && result.pass !== testCase.expect[result.check])
            .map((result) => `${name} / ${testCase.case}: ${result.check} ${result.pass ? "passed" : "failed"}, expected ${testCase.expect[result.check] ? "pass" : "fail"}${result.output ? ` (${result.output.split("\n")[0]})` : ""}`);
        return [...unlisted, ...wrong];
    });
    // A check never shown failing (or never shown passing) is unvalidated, whatever the cases say.
    const uncovered = checkFiles.flatMap((file) =>
        [true, false]
            .filter((outcome) => !cases.some((testCase) => testCase.expect[file] === outcome))
            .map((outcome) => `${name}: ${file} has no case expecting ${outcome ? "pass" : "fail"}`));
    return [...mismatches, ...uncovered];
};

const requested = process.argv.slice(2);
const names = requested.length > 0
    ? requested
    : readdirSync(evalsDir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
const problems = names.flatMap(validateEval);

console.log(`${names.length} evals, ${problems.length} problems`);
if (problems.length > 0)
{
    console.log(problems.map((problem) => `  ${problem}`).join("\n"));
    process.exit(1);
}
