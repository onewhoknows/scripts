// scripts/src/commands/git.ts

import { run } from '../lib/run.ts'
import { parseArgs } from 'node:util'
import { execSync } from 'node:child_process'


export function gitAddCommitPush(args: string[]): void {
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

  const hash = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim()
  console.log(`\n✅ Pushed ${hash}`)
}
