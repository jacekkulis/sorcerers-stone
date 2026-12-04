import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

execFileSync("node", ["build.mjs"]);
console.log(readFileSync("dist/index.html", "utf8").match(/<h1>(.*?)<\/h1>/)?.[1] ?? "(no heading)");
