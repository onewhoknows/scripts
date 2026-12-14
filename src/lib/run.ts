// scripts/src/lib/run.ts

import { execFileSync } from 'node:child_process'

export function run(cmd: string, args: string[]): void {
  console.log(`\n$ ${cmd} ${args.join(' ')}\n`)
  execFileSync(cmd, args, { stdio: 'inherit' })
}
