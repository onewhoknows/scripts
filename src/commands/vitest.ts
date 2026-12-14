// scripts/src/commands/vitest.ts

import path from 'node:path'
import { run } from '../lib/run.ts'
import { resolveBin } from '../lib/resolve.ts'
import { writeTotalBadge } from '../lib/writeTotalBadge.ts'
import { existsSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'


const VITEST_CONFIG = 'vitest/vitest.config.ts'


export function vitestDev(): void {
  run(resolveBin('vitest'), ['run', '--config', VITEST_CONFIG])
}


export function vitestBuild(): void {
  run(resolveBin('vitest'), ['run', '--coverage', '--config', VITEST_CONFIG])
  writePrettyCoverage()
}


export function vitestBadge(): void {
  writeTotalBadge()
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
  rmSync('./coverage', { recursive: true, force: true })
}
