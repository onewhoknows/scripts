// scripts/src/lib/resolve.ts

import path from 'node:path'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'


export function resolveBin(name: string): string {
  const bin = path.join(process.cwd(), 'node_modules', '.bin', name)
  if (existsSync(bin)) return bin
  console.error(`\n⚠️  ${name} not found. Install it:\n  npm i -D ${name}\n`)
  process.exit(1)
}


export function resolveTsc(): string {
  const require = createRequire(import.meta.url)

  try {
    return require.resolve('typescript/bin/tsc')
  } catch { /* fall through */ }

  // Fallback: the .bin symlink npm creates on install. Correct regardless of how the package lays out its internals
  const bin = path.join(process.cwd(), 'node_modules', '.bin', 'tsc')
  if (existsSync(bin)) return bin

  console.error('\n⚠️  typescript is required for this command. Install it:\n  npm i -D typescript\n')
  process.exit(1)
}


export function resolveEsbuild(): string {
  const require = createRequire(import.meta.url)

  try {
    return require.resolve('esbuild/bin/esbuild')
  } catch { /* fall through */ }

  const bin = path.join(process.cwd(), 'node_modules', '.bin', 'esbuild')
  if (existsSync(bin)) return bin

  console.error('\n⚠️  esbuild is required for lib:build:js. Install it:\n  npm i -D esbuild\n')
  process.exit(1)
}
