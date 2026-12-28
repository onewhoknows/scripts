// scripts/src/commands/lib.ts

import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { run } from '../lib/run.ts'
import { mkdtempSync, rmSync } from 'node:fs'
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
    '--splitting',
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
  const tmpDir = mkdtempSync(join(tmpdir(), 'typecheck-'))

  try {
    run(resolveTsc(), [
      '--noEmit', 'false',
      '--declaration',
      '--emitDeclarationOnly',
      '--outDir', tmpDir,
      '--rootDir', 'src',
    ])
  } finally {
    rmSync(tmpDir, { recursive: true, force: true })
  }
}


export function libPack(args: string[] = []): void {
  run('npm', ['pack', '--dry-run', ...args])
}
