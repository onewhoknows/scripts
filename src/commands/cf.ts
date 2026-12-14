// scripts/src/commands/cf.ts

import { run } from '../lib/run.ts'
import { resolveTsc, resolveVolta } from '../lib/resolve.ts'


export function cfDeploy(): void {
  run('cf', ['deploy', '--prebuilt'])
}


export function cfTypecheck(): void {
  run('cf', ['workers', 'types'])
  run(process.execPath, [resolveTsc()])
}


export function cfAlign(): void {
  run(resolveVolta(), ['install', 'node@24.22.1', 'npm@10.9.2'])
}
