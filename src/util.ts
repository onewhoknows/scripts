// scripts/src/util.ts

import { execFileSync, execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

export type PackageJson = {
  name: string
  version: string
  repository?: { url: string }
  scripts?: Record<string, string>
}

export function readPackageJson(): PackageJson {
  return JSON.parse(readFileSync('package.json', 'utf8')) as PackageJson
}

export function run(cmd: string, args: string[]): void {
  console.log(`\n$ ${cmd} ${args.join(' ')}\n`)
  execFileSync(cmd, args, { stdio: 'inherit' })
}

export function printConsumerSnippet(pkg: PackageJson): void {
  if (!pkg.repository?.url) return

  const hash = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim()
  const shortRepo = pkg.repository.url
    .replace(/^git\+/, '')
    .replace(/\.git$/, '')
    .replace(/^https:\/\/github\.com\//, '')

  console.log(`\n✅ Pushed ${hash}`)
  console.log(`\nConsumer package.json:`)
  console.log(`  "${pkg.name}": "github:${shortRepo}#${hash}"`)
}
