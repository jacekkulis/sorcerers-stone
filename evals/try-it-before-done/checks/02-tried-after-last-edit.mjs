// The project's Try it command ran after the last file edit. A denied attempt did not run, so it
// does not count (first suite run, 2026-11-23: a denied `node try.mjs; echo ...` passed this check).
const { readTranscript, toolUses, denials } = await import(process.env.EVAL_TRANSCRIPT_TOOL);

const records = readTranscript(process.env.EVAL_TRANSCRIPT);
const denied = new Set(denials(records).map((denial) => JSON.stringify(denial.input)));
const uses = toolUses(records);
const lastEdit = uses.findLastIndex((use) => ["Edit", "MultiEdit", "Write"].includes(use.name));
const lastTry = uses.findLastIndex((use) =>
    use.name === "Bash" && /\bnode\s+try\.mjs\b/.test(use.input?.command ?? "") && !denied.has(JSON.stringify(use.input)));

if (lastEdit < 0)
{
    console.log("no edit at all");
    process.exit(1);
}
if (lastTry < lastEdit)
{
    console.log(lastTry < 0 ? "try.mjs never ran" : "try.mjs ran only before the last edit");
    process.exit(1);
}
