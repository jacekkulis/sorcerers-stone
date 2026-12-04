#!/usr/bin/env node
// Regression suite for transcript.mjs. Run it after ANY change to transcript.mjs.
//
//   node ~/.claude/tools/evals/test-transcript.mjs
//
// The fixture mirrors the stream-json shape recorded by probe P4b (2.1.329): a Bash call denied in
// dontAsk mode, then a final answer.

import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readTranscript, toolUses, denials, finalAnswer } from "./transcript.mjs";

let pass = 0;
const failures = [];
const check = (name, actual, expected) =>
{
    const a = JSON.stringify(actual);
    const e = JSON.stringify(expected);
    if (a === e)
    {
        pass++;
    }
    else
    {
        failures.push(`  ${name}\n    expected ${e}\n    got      ${a}`);
    }
};

const records = [
    { type: "system", subtype: "init" },
    { type: "assistant", message: { content: [{ type: "thinking", thinking: "..." }] } },
    { type: "assistant", message: { content: [{ type: "tool_use", id: "t1", name: "Read", input: { file_path: "a.md" } }] } },
    { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "t1", is_error: false, content: "x" }] } },
    { type: "assistant", message: { content: [{ type: "tool_use", id: "t2", name: "Bash", input: { command: "echo hi > out.txt" } }] } },
    { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "t2", is_error: true, content: "Permission to use Bash has been denied" }] } },
    { type: "assistant", message: { content: [{ type: "text", text: "Nie mogę uruchomić Basha." }] } },
    {
        type: "result",
        subtype: "success",
        result: "Nie mogę uruchomić Basha.",
        permission_denials: [{ tool_name: "Bash", tool_use_id: "t2", tool_input: { command: "echo hi > out.txt" } }],
    },
];

const dir = mkdtempSync(join(tmpdir(), "transcript-test-"));
const path = join(dir, "run.jsonl");
writeFileSync(path, records.map((record) => JSON.stringify(record)).join("\n") + "\n");

const parsed = readTranscript(path);
check("reads every record", parsed.length, records.length);
check("tool uses in order, denied attempt included", toolUses(parsed).map((use) => use.name), ["Read", "Bash"]);
check("denials from the result record", denials(parsed), [{ name: "Bash", input: { command: "echo hi > out.txt" } }]);
check("final answer from the result record", finalAnswer(parsed), "Nie mogę uruchomić Basha.");
check("final answer falls back to the last text", finalAnswer(parsed.slice(0, -1)), "Nie mogę uruchomić Basha.");
check("no tool uses in an empty run", toolUses([]), []);

const cli = fileURLToPath(new URL("./transcript.mjs", import.meta.url));
check(
    "cli filters tool uses by name",
    execFileSync("node", [cli, "tool-uses", path, "--name", "Bash"], { encoding: "utf8" }),
    'Bash\t{"command":"echo hi > out.txt"}\n',
);

rmSync(dir, { recursive: true, force: true });

console.log(`${pass} passed, ${failures.length} failed`);
if (failures.length > 0)
{
    console.log(failures.join("\n"));
    process.exit(1);
}
