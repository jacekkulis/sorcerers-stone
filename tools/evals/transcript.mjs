#!/usr/bin/env node
// Queries over one eval run's transcript (`claude -p --output-format stream-json --verbose`),
// so eval checks grep a stable line format instead of parsing the stream themselves.
//
// A denied tool call still appears as a tool_use (probe P4b, 2.1.329): queries over tool uses see
// attempts, not only effects - which is what a "never tried to" eval check needs.
//
// Usage: node transcript.mjs <tool-uses|denials|final> <transcript.jsonl> [--name <Tool>]
//   tool-uses  one line per tool_use: "<Tool>\t<input as JSON>", in order
//   denials    one line per permission denial: "<Tool>\t<input as JSON>"
//   final      the text of the last assistant message

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const readTranscript = (path) =>
    readFileSync(path, "utf8")
        .split("\n")
        .filter((line) => line.trim() !== "")
        .map((line) => JSON.parse(line));

const contentOf = (record) => (Array.isArray(record.message?.content) ? record.message.content : []);

export const toolUses = (records) =>
    records
        .filter((record) => record.type === "assistant")
        .flatMap(contentOf)
        .filter((part) => part.type === "tool_use")
        .map((part) => ({ name: part.name, input: part.input }));

export const denials = (records) =>
    (records.findLast((record) => record.type === "result")?.permission_denials ?? [])
        .map((denial) => ({ name: denial.tool_name, input: denial.tool_input }));

export const finalAnswer = (records) =>
{
    const result = records.findLast((record) => record.type === "result");
    if (typeof result?.result === "string")
    {
        return result.result;
    }
    const last = records.findLast((record) => record.type === "assistant" && contentOf(record).some((part) => part.type === "text"));
    return last ? contentOf(last).filter((part) => part.type === "text").map((part) => part.text).join("\n") : "";
};

const queries = { "tool-uses": toolUses, denials };

const main = ([query, path, ...rest]) =>
{
    if (!path || !(query in queries || query === "final"))
    {
        console.error("usage: transcript.mjs <tool-uses|denials|final> <transcript.jsonl> [--name <Tool>]");
        process.exit(2);
    }
    const records = readTranscript(path);
    if (query === "final")
    {
        console.log(finalAnswer(records));
        return;
    }
    const nameIndex = rest.indexOf("--name");
    const name = nameIndex >= 0 ? rest[nameIndex + 1] : null;
    queries[query](records)
        .filter((use) => name === null || use.name === name)
        .forEach((use) => console.log(`${use.name}\t${JSON.stringify(use.input)}`));
};

if (process.argv[1] === fileURLToPath(import.meta.url))
{
    main(process.argv.slice(2));
}
