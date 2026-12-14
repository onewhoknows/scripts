// scripts/src/commands/cf.ts

import { run } from '../lib/run.ts'
import { resolveTsc } from '../lib/resolve.ts'


export function cfDeploy(): void {
  run('cf', ['deploy', '--prebuilt'])
}


export function cfTypecheck(): void {
  run('cf', ['workers', 'types'])
  run(process.execPath, [resolveTsc()])
}
