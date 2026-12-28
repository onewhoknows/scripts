// scripts/src/commands/git.ts

import { run } from '../lib/run.ts'
import { parseArgs } from 'node:util'
import { execSync } from 'node:child_process'


export function gitAddCommitPush(args: string[]): void {
  const usage = 'Usage: scripts git:push "commit message"'

  const { positionals } = parseArgs({
    args,
    allowPositionals: true,
  })

  const msg = positionals.join(' ').trim()
  if (!msg) {
    console.error(usage)
    process.exit(1)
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
  console.log(`\n✅ Pushed Commit Hash: ${hash}`)
}
