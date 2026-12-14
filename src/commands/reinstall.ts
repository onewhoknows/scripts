// scripts/src/commands/reinstall.ts

import fs from 'node:fs'
import path from 'node:path'
import { cfAlign } from './cf.ts'
import { run } from '../lib/run.ts'


export function reinstall(): void {
  cfAlign()
  fs.rmSync(path.resolve(process.cwd(), 'node_modules'), { recursive: true, force: true })
  fs.rmSync(path.resolve(process.cwd(), 'package-lock.json'), { force: true })
  run('npm', ['cache', 'clean', '--force'])
  run('npm', ['install'])
}
