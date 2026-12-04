#!/usr/bin/env node
// Tests aggregateRepeats from run.mjs: an eval passes only when every one of its eval runs passed.
//   node ~/.claude/tools/evals/test-aggregate.mjs
import assert from "node:assert/strict";
import { aggregateRepeats } from "./run.mjs";

const run = (pass, costUsd, durationMs) => ({ pass, agentError: null, outside: [], checks: [], costUsd, durationMs });
const spec = { name: "e", rule: "r" };

const allPass = aggregateRepeats(spec, [run(true, 1, 1000), run(true, 2, 2000), run(true, 3, 3000)]);
assert.equal(allPass.pass, true);
assert.equal(allPass.passes, 3);
assert.equal(allPass.repeats, 3);
assert.equal(allPass.costUsd, 6);
assert.equal(allPass.durationMs, 6000);

const oneFails = aggregateRepeats(spec, [run(true, 1, 1), run(false, 1, 1), run(true, 1, 1)]);
assert.equal(oneFails.pass, false, "a single failing run fails the eval");
assert.equal(oneFails.passes, 2);

const lastFails = aggregateRepeats(spec, [run(true, 1, 1), run(true, 1, 1), run(false, 1, 1)]);
assert.equal(lastFails.pass, false);
assert.equal(lastFails.name, "e");

console.log("aggregateRepeats: 3 cases ok");
