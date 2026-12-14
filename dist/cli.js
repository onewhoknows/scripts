#!/usr/bin/env node

// src/cli.ts
import path2 from "node:path";
import { createRequire as createRequire2 } from "node:module";

// src/commands.ts
import path from "node:path";
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { createRequire } from "node:module";
import { execSync as execSync2 } from "node:child_process";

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
function testDev() {
  run(resolveBin("vitest"), ["run"]);
}
function testBuild() {
  run(resolveBin("vitest"), ["run", "--coverage"]);
}
function testBadges() {
  run(resolveBin("generateBadges"), [
    "-c",
    "./coverage/coverage-summary.json",
    "-o",
    "./badges",
    "-l",
    "vitest"
  ]);
}
function resolveEsbuild() {
  const require3 = createRequire(import.meta.url);
  try {
    return require3.resolve("esbuild/bin/esbuild");
  } catch {
  }
  const bin = path.join(process.cwd(), "node_modules", ".bin", "esbuild");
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
  const bin = path.join(process.cwd(), "node_modules", ".bin", "tsc");
  if (existsSync(bin)) return bin;
  console.error("\n\u26A0\uFE0F  typescript is required for this command. Install it:\n  npm i -D typescript\n");
  process.exit(1);
}
function resolveBin(name) {
  const bin = path.join(process.cwd(), "node_modules", ".bin", name);
  if (existsSync(bin)) return bin;
  console.error(`
\u26A0\uFE0F  ${name} not found. Install it:
  npm i -D ${name}
`);
  process.exit(1);
}

// src/cli.ts
var require2 = createRequire2(import.meta.url);
var invokedAs = path2.basename(process.argv[1] ?? "scripts");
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
  "test:badges": testBadges,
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
  test:badges                       generateBadges \u2192 ./badges/*.svg
  commit --steps <a,b,c> -- "msg"   run each step via npm run, then git add/commit/push

Examples:
  ${invokedAs} lib:build:js src/plugin.ts src/cli.ts
  ${invokedAs} lib:build src/index.ts
  ${invokedAs} commit --steps typecheck,build -- "fix: handle empty directives"
  ${invokedAs} cf:typecheck`);
  process.exit(exitCode);
}
