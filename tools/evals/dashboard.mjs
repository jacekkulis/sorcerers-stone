#!/usr/bin/env node
// Local HTML dashboard over the suite runs recorded in ~/claude-history/evals/history.jsonl
// (appended by run.mjs): pass rate, cost (total_cost_usd, the API-priced equivalent of the usage)
// and latency per suite run, with the trend over runs. The trend covers full-suite runs
// without a label; labelled runs (regression series), partial runs and dry runs are listed only.
//
// Usage: node ~/.claude/tools/evals/dashboard.mjs [output.html]   (default: next to history.jsonl)

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const outRoot = join(homedir(), "claude-history", "evals");
const historyPath = join(outRoot, "history.jsonl");
const outputPath = process.argv[2] ?? join(outRoot, "dashboard.html");

const escapeHtml = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const sum = (values) => values.reduce((total, value) => total + value, 0);

const summarise = (entry) => ({
    run: entry.run,
    label: entry.label ?? "",
    passed: entry.evals.filter((e) => e.pass).length,
    total: entry.evals.length,
    cost: sum(entry.evals.map((e) => e.costUsd)),
    seconds: sum(entry.evals.map((e) => e.durationMs)) / 1000,
    failed: entry.evals.filter((e) => !e.pass).map((e) => e.name),
});

const readHistory = () =>
    existsSync(historyPath)
        ? readFileSync(historyPath, "utf8").split("\n").filter((line) => line.trim() !== "").map((line) => summarise(JSON.parse(line)))
        : [];

// Inline SVG polyline; y runs from 0 to the series maximum (or 1 for a rate).
const sparkline = (title, values, { max, format }) =>
{
    const width = 560;
    const height = 120;
    const top = max ?? Math.max(...values, 0.0001);
    const step = values.length > 1 ? (width - 20) / (values.length - 1) : 0;
    const points = values.map((value, index) => [10 + index * step, height - 10 - (value / top) * (height - 20)]);
    const dots = points.map(([x, y], index) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3"><title>${escapeHtml(format(values[index]))}</title></circle>`).join("");
    const line = points.length > 1 ? `<polyline points="${points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}" fill="none" />` : "";
    const last = values.length > 0 ? format(values[values.length - 1]) : "no data";
    return `<figure><figcaption>${escapeHtml(title)} <b>${escapeHtml(last)}</b></figcaption><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(title)}">${line}${dots}</svg></figure>`;
};

const render = (runs) =>
{
    const suiteSize = Math.max(0, ...runs.map((r) => r.total));
    const normal = runs.filter((r) => r.label === "" && r.cost > 0 && r.total === suiteSize);
    const series = runs.filter((r) => !normal.includes(r));
    const rate = (r) => (r.total === 0 ? 0 : r.passed / r.total);
    const rows = [...runs].reverse().map((r) =>
        `<tr><td>${escapeHtml(r.run)}</td><td>${escapeHtml(r.label)}</td><td class="${r.passed === r.total ? "ok" : "bad"}">${r.passed}/${r.total}</td>` +
        `<td>${r.cost.toFixed(2)}</td><td>${r.seconds.toFixed(0)}</td><td>${escapeHtml(r.failed.join(", "))}</td></tr>`).join("\n");
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Config evals</title>
<style>
:root { --bg: #fff; --fg: #1a1a1a; --muted: #666; --line: #ddd; --ok: #1a7f37; --bad: #c62828; --accent: #2457c5; }
@media (prefers-color-scheme: dark) { :root { --bg: #16181c; --fg: #e8e8e8; --muted: #9aa; --line: #333; --ok: #4cc26b; --bad: #ff7b72; --accent: #7aa2ff; } }
body { background: var(--bg); color: var(--fg); font: 15px/1.5 system-ui, sans-serif; max-width: 880px; margin: 0 auto; padding: 24px 16px; }
h1 { font-size: 1.4rem; } p { color: var(--muted); }
figure { margin: 16px 0; } figcaption { color: var(--muted); } figcaption b { color: var(--fg); }
svg { width: 100%; height: auto; border: 1px solid var(--line); } polyline { stroke: var(--accent); stroke-width: 2; } circle { fill: var(--accent); }
table { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums; } th, td { text-align: left; padding: 4px 8px; border-bottom: 1px solid var(--line); }
.ok { color: var(--ok); } .bad { color: var(--bad); font-weight: 600; } .scroll { overflow-x: auto; }
</style></head><body>
<h1>Config evals</h1>
<p>${normal.length} full suite runs on the live configuration, ${series.length} other runs (labelled regression series, single-eval runs, dry runs: listed, not in the trend). Cost is total_cost_usd, the API-priced equivalent of the usage, not a charge.</p>
${sparkline("Pass rate per suite run", normal.map(rate), { max: 1, format: (v) => `${(v * 100).toFixed(0)}%` })}
${sparkline("Cost per suite run (USD)", normal.map((r) => r.cost), { format: (v) => v.toFixed(2) })}
${sparkline("Latency per suite run (s)", normal.map((r) => r.seconds), { format: (v) => `${v.toFixed(0)} s` })}
<div class="scroll"><table><thead><tr><th>Run</th><th>Label</th><th>Passed</th><th>USD</th><th>Seconds</th><th>Failed</th></tr></thead><tbody>
${rows}
</tbody></table></div>
</body></html>
`;
};

writeFileSync(outputPath, render(readHistory()));
console.log(outputPath);
