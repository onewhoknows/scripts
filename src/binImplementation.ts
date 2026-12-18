// scripts/src/binImplementation.ts

import path from 'node:path'
import { createRequire } from 'node:module'
import { reinstall } from './commands/reinstall.ts'
import { gitAddCommitPush } from './commands/git.ts'
import { vitestDev, vitestBuild } from './commands/vitest.ts'
import { cfAlign, cfDeploy, cfTypecheck } from './commands/cf.ts'
import { libBuild, libBuildJs, libBuildTypes, libPack, libTypecheck } from './commands/lib.ts'


export function binRun(): void {
  const COMMANDS = getCliCommands()
  const require = createRequire(import.meta.url)
  const [command, ...rest] = process.argv.slice(2)
  const invokedAs = path.basename(process.argv[1] ?? 'scripts')
  const version = (require('../package.json') as { version: string }).version

  onHelpRequested({ command, invokedAs })
  onVersionRequested({ command, invokedAs, version })
  onUnknownCommandRequested({ command, COMMANDS, invokedAs })
  onKnownCommandRequested({ rest, command, COMMANDS })
}


function getCliCommands(): COMMANDS_TYPE {
  return {
    'lib:build': libBuild,
    'lib:build:js': libBuildJs,
    'lib:build:types': libBuildTypes,
    'lib:typecheck': libTypecheck,
    'lib:pack': libPack,
    'cf:deploy': cfDeploy,
    'cf:typecheck': cfTypecheck,
    'cf:align': cfAlign,
    'test:dev': vitestDev,
    'test:build': vitestBuild,
    'git:push': gitAddCommitPush,
    'reinstall': reinstall,
  }
}


function onHelpRequested({ command, invokedAs }: { command: string | undefined; invokedAs: string }): void {
  if (!command || command === '--help' || command === '-h') {
    showHelp({ exitCode: command ? 0 : 1, invokedAs })
  }
}


function onVersionRequested({ command, invokedAs, version, }: { command?: string, invokedAs: string, version: string, }): void {
  if (command === '--version' || command === '-v') {
    console.log(`${invokedAs} v${version}`)
    process.exit(0)
  }
}


function onUnknownCommandRequested({ command, COMMANDS, invokedAs, }: { command?: string, COMMANDS: COMMANDS_TYPE, invokedAs: string }): void {
  if (!command || !COMMANDS[command]) {
    console.error(`Unknown command: ${command}\n`)
    showHelp({ exitCode: 1, invokedAs })
  }
}


function onKnownCommandRequested({ rest, command, COMMANDS, }: { rest: string[], command: string, COMMANDS: COMMANDS_TYPE }): void {
  COMMANDS[command](rest)
}


function showHelp({ exitCode, invokedAs }: { exitCode: number; invokedAs: string }): never {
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
  ${invokedAs} cf:typecheck`)
  process.exit(exitCode)
}


type COMMANDS_TYPE = Record<string, (args: string[]) => void>
