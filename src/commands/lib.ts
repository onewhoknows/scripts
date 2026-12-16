// scripts/src/commands/lib.ts

import { run } from '../lib/run.ts'
import { resolveTsc, resolveEsbuild } from '../lib/resolve.ts'


export function libBuild(args: string[]): void {
  libBuildJs(args)
  libBuildTypes()
}


export function libBuildJs(args: string[]): void {
  if (args.length === 0) {
    console.error('Usage: scripts lib:build:js <file...>')
    process.exit(1)
  }

  run(resolveEsbuild(), [
    ...args,
    '--bundle',
    '--platform=node',
    '--format=esm',
    '--outdir=dist',
    '--packages=external',
    '--loader:.html=text',
  ])
}


export function libBuildTypes(): void {
  run(resolveTsc(), [
    '--noEmit', 'false',
    '--emitDeclarationOnly',
    '--outDir', 'dist',
    '--rootDir', 'src',
  ])
}


export function libTypecheck(): void {
  run(resolveTsc(), ['--noEmit'])
}
