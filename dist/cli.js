#!/usr/bin/env node

// src/cli.ts
import path3 from "node:path";
import { createRequire as createRequire2 } from "node:module";

// src/commands.ts
import path2 from "node:path";
import { parseArgs } from "node:util";
import { createRequire } from "node:module";
import { execSync as execSync2 } from "node:child_process";

// src/badge.ts
import fs from "node:fs";
import path from "node:path";
var VITEST_ICON_BASE64 = "PHN2ZyBmaWxsPSIjMDBGRjc0IiByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+Vml0ZXN0PC90aXRsZT48cGF0aCBkPSJNMTEuNTQ1IDIzLjNhLjYxMy42MTMgMCAwIDEtLjg5NS4xOTdMLjI1MiAxNS45MzZBLjYxLjYxIDAgMCAxIDAgMTUuNDM5VjYuMzI1YzAtLjUwMi41NjktLjc5Mi45NzUtLjQ5N2w2LjM1OCA0LjYyNGMuNTk0LjQzMyAxLjQzMi4yNSAxLjc5My0uMzlMMTQuMzkzLjdhLjYyLjYyIDAgMCAxIC41MzUtLjMxNGg4LjQ1NWEuNjEzLjYxMyAwIDAgMSAuNTM3LjkxNnoiLz48L3N2Zz4=";
function generateTotalCoverageBadge() {
  const summaryPath = path.resolve("vitest/coverage.json");
  const outputPath = path.resolve("vitest/badge.svg");
  if (!fs.existsSync(summaryPath)) {
    console.error(`\u26A0\uFE0F  ${summaryPath} not found. Run \`scripts test:build\` first.`);
    process.exit(1);
  }
  const raw = fs.readFileSync(summaryPath, "utf8");
  const summary = JSON.parse(raw);
  const total = summary.total ?? {};
  const metrics = ["lines", "statements", "functions", "branches"].map((key) => total[key]?.pct).filter((pct) => typeof pct === "number" && Number.isFinite(pct));
  const rawPct = metrics.length > 0 ? metrics.reduce((sum, n) => sum + n, 0) / metrics.length : 0;
  const formattedPct = `${Number.isInteger(rawPct) ? rawPct : rawPct.toFixed(1)}%`;
  const fillColor = getBadgeColor(rawPct);
  const labelText = "Test coverage \u2013 Total";
  const labelWidth = 146;
  const labelTextLength = 1190;
  const labelTextX = 825;
  const valueCharWidthPx = 7.6;
  const valuePaddingPx = 20;
  const valueWidth = Math.max(
    34,
    Math.round(formattedPct.length * valueCharWidthPx + valuePaddingPx)
  );
  const totalWidth = labelWidth + valueWidth;
  const valueCenterX10 = (labelWidth + valueWidth / 2) * 10;
  const valueTextLength10 = Math.round(formattedPct.length * 74);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${labelText}: ${formattedPct}"><title>${labelText}: ${formattedPct}</title><filter id="blur"><feGaussianBlur stdDeviation="16"/></filter><linearGradient id="s" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient><clipPath id="r"><rect width="${totalWidth}" height="20" rx="3"/></clipPath><g clip-path="url(#r)"><rect width="${labelWidth}" height="20" fill="#555"/><rect x="${labelWidth}" width="${valueWidth}" height="20" fill="${fillColor}"/><rect width="${totalWidth}" height="20" fill="url(#s)"/></g><g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="110"><image x="5" y="3" width="14" height="14" href="data:image/svg+xml;base64,${VITEST_ICON_BASE64}"/><g transform="scale(.1)"><g aria-hidden="true" fill="#010101"><text x="${labelTextX}" y="150" fill-opacity=".8" filter="url(#blur)" textLength="${labelTextLength}">${labelText}</text><text x="${labelTextX}" y="150" fill-opacity=".3" textLength="${labelTextLength}">${labelText}</text></g><text x="${labelTextX}" y="140" textLength="${labelTextLength}">${labelText}</text></g><g transform="scale(.1)"><g aria-hidden="true" fill="#010101"><text x="${valueCenterX10}" y="150" fill-opacity=".8" filter="url(#blur)" textLength="${valueTextLength10}">${formattedPct}</text><text x="${valueCenterX10}" y="150" fill-opacity=".3" textLength="${valueTextLength10}">${formattedPct}</text></g><text x="${valueCenterX10}" y="140" textLength="${valueTextLength10}">${formattedPct}</text></g></g></svg>`;
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, `${svg}
`, "utf8");
  console.log(`\u2705 Wrote ${outputPath} (${formattedPct})`);
}
function getBadgeColor(pct) {
  if (pct >= 90) return "#4b0";
  if (pct >= 75) return "#97ca00";
  if (pct >= 50) return "#dfb317";
  return "#e05d44";
}

// src/util.ts
import { execFileSync, execSync } from "node:child_process";
import { readFileSync } from "node:fs";
function readPackageJson() {
  return JSON.parse(readFileSync("package.json", "utf8"));
}
function run(cmd, args) {
  console.log(`
$ ${cmd} ${args.join(" ")}
`);
  execFileSync(cmd, args, { stdio: "inherit" });
}
function printConsumerSnippet(pkg) {
  if (!pkg.repository?.url) return;
  const hash = execSync("git rev-parse HEAD", { encoding: "utf8" }).trim();
  const shortRepo = pkg.repository.url.replace(/^git\+/, "").replace(/\.git$/, "").replace(/^https:\/\/github\.com\//, "");
  console.log(`
\u2705 Pushed ${hash}`);
  console.log(`
Consumer package.json:`);
  console.log(`  "${pkg.name}": "github:${shortRepo}#${hash}"`);
}

// src/commands.ts
import { existsSync, readFileSync as readFileSync2, writeFileSync, mkdirSync, unlinkSync } from "node:fs";
function libBuild(args) {
  libBuildJs(args);
  libBuildTypes();
}
function libBuildJs(args) {
  if (args.length === 0) {
    console.error("Usage: scripts lib:build:js <file...>");
    process.exit(1);
  }
  run(resolveEsbuild(), [
    ...args,
    "--bundle",
    "--platform=node",
    "--format=esm",
    "--outdir=dist",
    "--external:vite"
  ]);
}
function libBuildTypes() {
  run(resolveTsc(), [
    "--noEmit",
    "false",
    "--emitDeclarationOnly",
    "--outDir",
    "dist",
    "--rootDir",
    "src"
  ]);
}
function libTypecheck() {
  run(resolveTsc(), ["--noEmit"]);
}
function cfDeploy() {
  run("cf", ["deploy", "--prebuilt"]);
}
function cfTypecheck() {
  run("cf", ["workers", "types"]);
  run(process.execPath, [resolveTsc()]);
}
function commit(args) {
  const usage = 'Usage: scripts commit --steps <step1,step2,...> -- "commit message"';
  const { values, positionals } = parseArgs({
    args,
    options: { steps: { type: "string" } },
    allowPositionals: true
  });
  if (!values.steps) {
    console.error(usage);
    process.exit(1);
  }
  const msg = positionals.join(" ").trim();
  if (!msg) {
    console.error(usage);
    process.exit(1);
  }
  const steps = values.steps.split(",").map((s) => s.trim()).filter(Boolean);
  for (const step of steps) {
    run("npm", ["run", step]);
  }
  const status = execSync2("git status --porcelain", { encoding: "utf8" }).trim();
  if (!status) {
    console.log("\nNothing to commit \u2014 working tree is clean.");
    process.exit(0);
  }
  run("git", ["add", "-A"]);
  run("git", ["commit", "-m", msg]);
  run("git", ["push"]);
  printConsumerSnippet(readPackageJson());
}
var VITEST_CONFIG = "vitest/vitest.config.ts";
function testDev() {
  run(resolveBin("vitest"), ["run", "--config", VITEST_CONFIG]);
}
function testBuild() {
  run(resolveBin("vitest"), ["run", "--coverage", "--config", VITEST_CONFIG]);
  writePrettyCoverage();
}
function testBadge() {
  generateTotalCoverageBadge();
}
function writePrettyCoverage() {
  const summaryPath = path2.resolve("coverage/coverage-summary.json");
  const outputPath = path2.resolve("vitest/coverage.json");
  if (!existsSync(summaryPath)) {
    console.error(`\u26A0\uFE0F  ${summaryPath} not found. Did vitest --coverage run?`);
    process.exit(1);
  }
  const coverage = JSON.parse(readFileSync2(summaryPath, "utf8"));
  mkdirSync(path2.dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, JSON.stringify(coverage, null, 4) + "\n", "utf8");
  unlinkSync(summaryPath);
}
function resolveEsbuild() {
  const require3 = createRequire(import.meta.url);
  try {
    return require3.resolve("esbuild/bin/esbuild");
  } catch {
  }
  const bin = path2.join(process.cwd(), "node_modules", ".bin", "esbuild");
  if (existsSync(bin)) return bin;
  console.error("\n\u26A0\uFE0F  esbuild is required for lib:build:js. Install it:\n  npm i -D esbuild\n");
  process.exit(1);
}
function resolveTsc() {
  const require3 = createRequire(import.meta.url);
  try {
    return require3.resolve("typescript/bin/tsc");
  } catch {
  }
  const bin = path2.join(process.cwd(), "node_modules", ".bin", "tsc");
  if (existsSync(bin)) return bin;
  console.error("\n\u26A0\uFE0F  typescript is required for this command. Install it:\n  npm i -D typescript\n");
  process.exit(1);
}
function resolveBin(name) {
  const bin = path2.join(process.cwd(), "node_modules", ".bin", name);
  if (existsSync(bin)) return bin;
  console.error(`
\u26A0\uFE0F  ${name} not found. Install it:
  npm i -D ${name}
`);
  process.exit(1);
}

// src/cli.ts
var require2 = createRequire2(import.meta.url);
var invokedAs = path3.basename(process.argv[1] ?? "scripts");
var version = require2("../package.json").version;
var COMMANDS = {
  "lib:build": libBuild,
  "lib:build:js": libBuildJs,
  "lib:build:types": libBuildTypes,
  "lib:typecheck": libTypecheck,
  "cf:deploy": cfDeploy,
  "cf:typecheck": cfTypecheck,
  "test:dev": testDev,
  "test:build": testBuild,
  "test:badge": testBadge,
  commit
};
var [command, ...rest] = process.argv.slice(2);
if (!command || command === "--help" || command === "-h") showHelp(command ? 0 : 1);
if (command === "--version" || command === "-v") {
  console.log(`${invokedAs} v${version}`);
  process.exit(0);
}
var handler = COMMANDS[command];
if (!handler) {
  console.error(`Unknown command: ${command}
`);
  showHelp(1);
}
handler(rest);
function showHelp(exitCode) {
  console.log(`Usage: ${invokedAs} <command> [args]

Commands:
  lib:build <file...>               lib:build:js + lib:build:types
  lib:build:js <file...>            esbuild \u2192 dist/ (bundle, esm, node, external: vite)
  lib:build:types                   tsc \u2192 dist/ (declarations only, outDir: dist, rootDir: src)
  lib:typecheck                     tsc --noEmit
  cf:deploy                         cf deploy --prebuilt
  cf:typecheck                      cf workers types && tsc
  test:dev                          vitest run (fast, no coverage)
  test:build                        vitest run --coverage (enforces thresholds)
  test:badge                        writes vitest/badge.svg from vitest/coverage.ts
  commit --steps <a,b,c> -- "msg"   run each step via npm run, then git add/commit/push

Examples:
  ${invokedAs} lib:build:js src/plugin.ts src/cli.ts
  ${invokedAs} lib:build src/index.ts
  ${invokedAs} commit --steps typecheck,build -- "fix: handle empty directives"
  ${invokedAs} cf:typecheck`);
  process.exit(exitCode);
}
