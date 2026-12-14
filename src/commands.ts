// scripts/src/commands.ts

import path from 'node:path'
import { parseArgs } from 'node:util'
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import { generateTotalCoverageBadge } from './badge.ts'
import { readPackageJson, run, printConsumerSnippet } from './util.ts'
import { existsSync, readFileSync, writeFileSync, mkdirSync, unlinkSync } from 'node:fs'

// ─── lib ────────────────────────────────────────────────────────────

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
    '--external:vite',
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

// ─── cf ─────────────────────────────────────────────────────────────

export function cfDeploy(): void {
  run('cf', ['deploy', '--prebuilt'])
}

export function cfTypecheck(): void {
  run('cf', ['workers', 'types'])
  run(process.execPath, [resolveTsc()])
}

// ─── commit ─────────────────────────────────────────────────────────

export function commit(args: string[]): void {
  const usage = 'Usage: scripts commit --steps <step1,step2,...> -- "commit message"'

  const { values, positionals } = parseArgs({
    args,
    options: { steps: { type: 'string' } },
    allowPositionals: true,
  })

  if (!values.steps) {
    console.error(usage)
    process.exit(1)
  }

  const msg = positionals.join(' ').trim()
  if (!msg) {
    console.error(usage)
    process.exit(1)
  }

  const steps = values.steps.split(',').map((s) => s.trim()).filter(Boolean)

  for (const step of steps) {
    run('npm', ['run', step])
  }

  const status = execSync('git status --porcelain', { encoding: 'utf8' }).trim()
  if (!status) {
    console.log('\nNothing to commit — working tree is clean.')
    process.exit(0)
  }

  run('git', ['add', '-A'])
  run('git', ['commit', '-m', msg])
  run('git', ['push'])
  printConsumerSnippet(readPackageJson())
}

// ─── test ───────────────────────────────────────────────────────────

const VITEST_CONFIG = 'vitest/vitest.config.ts'

export function testDev(): void {
  run(resolveBin('vitest'), ['run', '--config', VITEST_CONFIG])
}

export function testBuild(): void {
  run(resolveBin('vitest'), ['run', '--coverage', '--config', VITEST_CONFIG])
  writePrettyCoverage()
}

export function testBadge(): void {
  generateTotalCoverageBadge()
}

function writePrettyCoverage(): void {
  const summaryPath = path.resolve('coverage/coverage-summary.json')
  const outputPath = path.resolve('vitest/coverage.json')

  if (!existsSync(summaryPath)) {
    console.error(`⚠️  ${summaryPath} not found. Did vitest --coverage run?`)
    process.exit(1)
  }

  const coverage = JSON.parse(readFileSync(summaryPath, 'utf8'))
  mkdirSync(path.dirname(outputPath), { recursive: true })
  writeFileSync(outputPath, JSON.stringify(coverage, null, 4) + '\n', 'utf8')
  unlinkSync(summaryPath)
}

// ─── internal ───────────────────────────────────────────────────────

function resolveEsbuild(): string {
  const require = createRequire(import.meta.url)

  try {
    return require.resolve('esbuild/bin/esbuild')
  } catch { /* fall through */ }

  const bin = path.join(process.cwd(), 'node_modules', '.bin', 'esbuild')
  if (existsSync(bin)) return bin

  console.error('\n⚠️  esbuild is required for lib:build:js. Install it:\n  npm i -D esbuild\n')
  process.exit(1)
}

function resolveTsc(): string {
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

function resolveBin(name: string): string {
  const bin = path.join(process.cwd(), 'node_modules', '.bin', name)
  if (existsSync(bin)) return bin
  console.error(`\n⚠️  ${name} not found. Install it:\n  npm i -D ${name}\n`)
  process.exit(1)
}
