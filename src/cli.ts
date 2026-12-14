#!/usr/bin/env node
import path from 'node:path'
import { createRequire } from 'node:module'
import {
  libBuild,
  libBuildJs,
  libBuildTypes,
  libTypecheck,
  cfDeploy,
  cfTypecheck,
  testDev,
  testBuild,
  testBadges,
  commit,
} from './commands.ts'

const require = createRequire(import.meta.url)
const invokedAs = path.basename(process.argv[1] ?? 'scripts')
const version = (require('../package.json') as { version: string }).version

const COMMANDS: Record<string, (args: string[]) => void> = {
  'lib:build': libBuild,
  'lib:build:js': libBuildJs,
  'lib:build:types': libBuildTypes,
  'lib:typecheck': libTypecheck,
  'cf:deploy': cfDeploy,
  'cf:typecheck': cfTypecheck,
  'test:dev': testDev,
  'test:build': testBuild,
  'test:badges': testBadges,
  commit,
}

const [command, ...rest] = process.argv.slice(2)

if (!command || command === '--help' || command === '-h') showHelp(command ? 0 : 1)
if (command === '--version' || command === '-v') {
  console.log(`${invokedAs} v${version}`)
  process.exit(0)
}

const handler = COMMANDS[command]
if (!handler) {
  console.error(`Unknown command: ${command}\n`)
  showHelp(1)
}

handler(rest)

function showHelp(exitCode: number): never {
  console.log(`Usage: ${invokedAs} <command> [args]

Commands:
  lib:build <file...>               lib:build:js + lib:build:types
  lib:build:js <file...>            esbuild → dist/ (bundle, esm, node, external: vite)
  lib:build:types                   tsc → dist/ (declarations only, outDir: dist, rootDir: src)
  lib:typecheck                     tsc --noEmit
  cf:deploy                         cf deploy --prebuilt
  cf:typecheck                      cf workers types && tsc
  test:dev                          vitest run (fast, no coverage)
  test:build                        vitest run --coverage (enforces thresholds)
  test:badges                       generate badges/coverage-total.svg from coverage-summary.json
  commit --steps <a,b,c> -- "msg"   run each step via npm run, then git add/commit/push

Examples:
  ${invokedAs} lib:build:js src/plugin.ts src/cli.ts
  ${invokedAs} lib:build src/index.ts
  ${invokedAs} commit --steps typecheck,build -- "fix: handle empty directives"
  ${invokedAs} cf:typecheck`)
  process.exit(exitCode)
}
