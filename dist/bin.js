#!/usr/bin/env node

// src/binImplementation.ts
import path5 from "node:path";
import { createRequire as createRequire2 } from "node:module";

// src/commands/reinstall.ts
import fs from "node:fs";
import path2 from "node:path";

// src/lib/run.ts
import { execFileSync } from "node:child_process";
function run(cmd, args) {
  console.log(`
$ ${cmd} ${args.join(" ")}
`);
  execFileSync(cmd, args, { stdio: "inherit" });
}

// src/lib/resolve.ts
import os from "node:os";
import path from "node:path";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
function resolveBin(name) {
  const bin = path.join(process.cwd(), "node_modules", ".bin", name);
  if (existsSync(bin)) return bin;
  console.error(`
\u26A0\uFE0F  ${name} not found. Install it:
  npm i -D ${name}
`);
  process.exit(1);
}
function resolveTsc() {
  const require2 = createRequire(import.meta.url);
  try {
    return require2.resolve("typescript/bin/tsc");
  } catch {
  }
  const bin = path.join(process.cwd(), "node_modules", ".bin", "tsc");
  if (existsSync(bin)) return bin;
  console.error("\n\u26A0\uFE0F  typescript is required for this command. Install it:\n  npm i -D typescript\n");
  process.exit(1);
}
function resolveEsbuild() {
  const require2 = createRequire(import.meta.url);
  try {
    return require2.resolve("esbuild/bin/esbuild");
  } catch {
  }
  const bin = path.join(process.cwd(), "node_modules", ".bin", "esbuild");
  if (existsSync(bin)) return bin;
  console.error("\n\u26A0\uFE0F  esbuild is required for lib:build:js. Install it:\n  npm i -D esbuild\n");
  process.exit(1);
}
function resolveVolta() {
  const pathEnv = process.env.PATH ?? "";
  for (const dir of pathEnv.split(path.delimiter)) {
    if (!dir) continue;
    const candidate = path.join(dir, "volta");
    if (existsSync(candidate)) return candidate;
  }
  const defaultVolta = path.join(os.homedir(), ".volta", "bin", "volta");
  if (existsSync(defaultVolta)) return defaultVolta;
  console.error("\n\u26A0\uFE0F  volta not found. Install it:\n  curl https://get.volta.sh | bash\n");
  process.exit(1);
}

// src/commands/cf.ts
function cfDeploy() {
  run("cf", ["deploy", "--prebuilt"]);
}
function cfTypecheck() {
  run("cf", ["workers", "types"]);
  run(process.execPath, [resolveTsc()]);
}
function cfAlign() {
  run(resolveVolta(), ["install", "node@24.22.1", "npm@10.9.2"]);
}

// src/commands/reinstall.ts
function reinstall() {
  cfAlign();
  fs.rmSync(path2.resolve(process.cwd(), "node_modules"), { recursive: true, force: true });
  fs.rmSync(path2.resolve(process.cwd(), "package-lock.json"), { force: true });
  run("npm", ["cache", "clean", "--force"]);
  run("npm", ["install"]);
}

// src/commands/git.ts
import { parseArgs } from "node:util";
import { execSync } from "node:child_process";
function gitAddCommitPush(args) {
  const usage = 'Usage: scripts git:push "commit message"';
  const { positionals } = parseArgs({
    args,
    allowPositionals: true
  });
  const msg = positionals.join(" ").trim();
  if (!msg) {
    console.error(usage);
    process.exit(1);
  }
  const status = execSync("git status --porcelain", { encoding: "utf8" }).trim();
  if (!status) {
    console.log("\nNothing to commit \u2014 working tree is clean.");
    process.exit(0);
  }
  run("git", ["add", "-A"]);
  run("git", ["commit", "-m", msg]);
  run("git", ["push"]);
  const hash = execSync("git rev-parse HEAD", { encoding: "utf8" }).trim();
  console.log(`
\u2705 Pushed Commit Hash: ${hash}`);
}

// src/commands/vitest.ts
import path4 from "node:path";

// src/lib/writeTotalBadge.ts
import fs2 from "node:fs";
import path3 from "node:path";
var VITEST_ICON_BASE64 = "PHN2ZyBmaWxsPSIjMDBGRjc0IiByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+Vml0ZXN0PC90aXRsZT48cGF0aCBkPSJNMTEuNTQ1IDIzLjNhLjYxMy42MTMgMCAwIDEtLjg5NS4xOTdMLjI1MiAxNS45MzZBLjYxLjYxIDAgMCAxIDAgMTUuNDM5VjYuMzI1YzAtLjUwMi41NjktLjc5Mi45NzUtLjQ5N2w2LjM1OCA0LjYyNGMuNTk0LjQzMyAxLjQzMi4yNSAxLjc5My0uMzlMMTQuMzkzLjdhLjYyLjYyIDAgMCAxIC41MzUtLjMxNGg4LjQ1NWEuNjEzLjYxMyAwIDAgMSAuNTM3LjkxNnoiLz48L3N2Zz4=";
function writeTotalBadge() {
  const summaryPath = path3.resolve("vitest/coverage.json");
  const outputPath = path3.resolve("vitest/badge.svg");
  if (!fs2.existsSync(summaryPath)) {
    console.error(`\u26A0\uFE0F  ${summaryPath} not found. Run \`scripts test:build\` first.`);
    process.exit(1);
  }
  const raw = fs2.readFileSync(summaryPath, "utf8");
  const summary = JSON.parse(raw);
  const total = summary.total ?? {};
  const metrics = ["lines", "statements", "functions", "branches"].map((key) => total[key]?.pct).filter((pct) => typeof pct === "number" && Number.isFinite(pct));
  const rawPct = metrics.length > 0 ? metrics.reduce((sum, n) => sum + n, 0) / metrics.length : 0;
  const formattedPct = `${Number.isInteger(rawPct) ? rawPct : rawPct.toFixed(1)}%`;
  const fillColor = getBadgeColor(rawPct);
  const labelText = "Test coverage - Total";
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
  fs2.mkdirSync(path3.dirname(outputPath), { recursive: true });
  fs2.writeFileSync(outputPath, `${svg}
`, "utf8");
  console.log(`\u2705 Wrote ${outputPath} (${formattedPct})`);
}
function getBadgeColor(pct) {
  if (pct >= 90) return "#4b0";
  if (pct >= 75) return "#97ca00";
  if (pct >= 50) return "#dfb317";
  return "#e05d44";
}

// src/commands/vitest.ts
import { existsSync as existsSync2, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
var VITEST_CONFIG = "vitest/vitest.config.ts";
function vitestDev() {
  run(resolveBin("vitest"), ["run", "--config", VITEST_CONFIG]);
}
function vitestBuild() {
  run(resolveBin("vitest"), ["run", "--coverage", "--config", VITEST_CONFIG]);
  writePrettyCoverage();
  writeTotalBadge();
}
function writePrettyCoverage() {
  const summaryPath = path4.resolve("coverage/coverage-summary.json");
  const outputPath = path4.resolve("vitest/coverage.json");
  if (!existsSync2(summaryPath)) {
    console.error(`\u26A0\uFE0F  ${summaryPath} not found. Did vitest --coverage run?`);
    process.exit(1);
  }
  const coverage = JSON.parse(readFileSync(summaryPath, "utf8"));
  mkdirSync(path4.dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, JSON.stringify(coverage, null, 4) + "\n", "utf8");
  rmSync("./coverage", { recursive: true, force: true });
}

// src/commands/lib.ts
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mkdtempSync, rmSync as rmSync2 } from "node:fs";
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
    "--splitting",
    "--platform=node",
    "--format=esm",
    "--outdir=dist",
    "--packages=external",
    "--loader:.html=text"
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
  const tmpDir = mkdtempSync(join(tmpdir(), "typecheck-"));
  try {
    run(resolveTsc(), [
      "--noEmit",
      "false",
      "--declaration",
      "--emitDeclarationOnly",
      "--outDir",
      tmpDir,
      "--rootDir",
      "src"
    ]);
  } finally {
    rmSync2(tmpDir, { recursive: true, force: true });
  }
}
function libPack(args = []) {
  run("npm", ["pack", "--dry-run", ...args]);
}

// src/binImplementation.ts
function binRun() {
  const COMMANDS = getCliCommands();
  const require2 = createRequire2(import.meta.url);
  const [command, ...rest] = process.argv.slice(2);
  const invokedAs = path5.basename(process.argv[1] ?? "scripts");
  const version = require2("../package.json").version;
  onHelpRequested({ command, invokedAs });
  onVersionRequested({ command, invokedAs, version });
  onUnknownCommandRequested({ command, COMMANDS, invokedAs });
  onKnownCommandRequested({ rest, command, COMMANDS });
}
function getCliCommands() {
  return {
    "lib:build": libBuild,
    "lib:build:js": libBuildJs,
    "lib:build:types": libBuildTypes,
    "lib:typecheck": libTypecheck,
    "lib:pack": libPack,
    "cf:deploy": cfDeploy,
    "cf:typecheck": cfTypecheck,
    "cf:align": cfAlign,
    "test:dev": vitestDev,
    "test:build": vitestBuild,
    "git:push": gitAddCommitPush,
    "reinstall": reinstall
  };
}
function onHelpRequested({ command, invokedAs }) {
  if (!command || command === "--help" || command === "-h") {
    showHelp({ exitCode: command ? 0 : 1, invokedAs });
  }
}
function onVersionRequested({ command, invokedAs, version }) {
  if (command === "--version" || command === "-v") {
    console.log(`${invokedAs} v${version}`);
    process.exit(0);
  }
}
function onUnknownCommandRequested({ command, COMMANDS, invokedAs }) {
  if (!command || !COMMANDS[command]) {
    console.error(`Unknown command: ${command}
`);
    showHelp({ exitCode: 1, invokedAs });
  }
}
function onKnownCommandRequested({ rest, command, COMMANDS }) {
  COMMANDS[command](rest);
}
function showHelp({ exitCode, invokedAs }) {
  console.log(`Usage: ${invokedAs} <command> [args]

Commands:
  git:push -- "msg"        Runs: "git add -A", "git commit -m" and "git push"
  cf:align                 Runs: "volta install" to align the node and npm version w/ Cloudflare Workers
  cf:deploy                Runs: "cf deploy --prebuilt"
  cf:typecheck             Runs: "cf workers types && tsc"
  reinstall                Runs: "cf:align" and scripts to remove node_modules and package-lock.json, Runs "npm cache clean install"
  test:dev                 Runs: "vitest run"
  test:build               Runs: "vitest run --coverage" (writes vitest/coverage.ts) & Runs script to write vitest/badge.svg
  lib:build:types          Runs: "tsc --noEmit false --emitDeclarationOnly --outDir dist --rootDir src"
  lib:typecheck            Runs: "tsc --noEmit false --declaration --emitDeclarationOnly --outDir <tmpDir> --rootDir src"
  lib:build:js <file...>   Runs: "esbuild --bundle --platform=node --format=esm --outdir=dist --packages=external --loader:.html=text"
  lib:build <file...>      Runs: "lib:build:js + lib:build:types"
  lib:pack                 Runs: "npm pack--dry - run" (plus any forwarded flags) to preview the files that'd be sent to npm during an "npm publish"

Examples:
  ${invokedAs} lib:build:js src/plugin.ts src/bin.ts
  ${invokedAs} lib:build src/index.ts
  ${invokedAs} commit --steps typecheck,build -- "fix: handle empty directives"
  ${invokedAs} cf:typecheck`);
  process.exit(exitCode);
}

// src/bin.ts
binRun();
