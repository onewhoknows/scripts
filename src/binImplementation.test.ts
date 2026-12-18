/// <reference types="node" />

// scripts/src/binImplementation.test.ts

import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest'

vi.mock('./commands/reinstall.ts', () => ({ reinstall: vi.fn() }))
vi.mock('./commands/git.ts', () => ({ gitAddCommitPush: vi.fn() }))
vi.mock('./commands/cf.ts', () => ({
  cfAlign: vi.fn(),
  cfDeploy: vi.fn(),
  cfTypecheck: vi.fn(),
}))
vi.mock('./commands/vitest.ts', () => ({
  vitestDev: vi.fn(),
  vitestBuild: vi.fn(),
  vitestBadge: vi.fn(),
}))
vi.mock('./commands/lib.ts', () => ({
  libBuild: vi.fn(),
  libBuildJs: vi.fn(),
  libBuildTypes: vi.fn(),
  libTypecheck: vi.fn(),
}))

import { reinstall } from './commands/reinstall.ts'
import { cfAlign, cfDeploy, cfTypecheck } from './commands/cf.ts'
import { gitAddCommitPush } from './commands/git.ts'
import { libBuild, libBuildJs, libBuildTypes, libTypecheck } from './commands/lib.ts'
import { vitestDev, vitestBuild, vitestBadge } from './commands/vitest.ts'
import { binRun } from './binImplementation.ts'

const originalArgv = process.argv

let exitSpy: MockInstance
let logSpy: MockInstance
let errorSpy: MockInstance

beforeEach(() => {
  vi.clearAllMocks()
  exitSpy = vi.spyOn(process, 'exit').mockImplementation((code) => {
    throw new Error(`process.exit(${String(code)})`)
  })
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => { })
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => { })
})

afterEach(() => {
  process.argv = originalArgv
  vi.restoreAllMocks()
})

function runWithArgv(argv: string[]): void {
  process.argv = ['node', '/path/to/scripts', ...argv]
  binRun()
}

describe('binRun — help and version', () => {
  it('shows help and exits 1 with no args', () => {
    expect(() => runWithArgv([])).toThrow('process.exit(1)')
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('Usage:'))
    expect(exitSpy).toHaveBeenCalledWith(1)
  })

  it('shows help and exits 0 with --help', () => {
    expect(() => runWithArgv(['--help'])).toThrow('process.exit(0)')
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('Usage:'))
    expect(exitSpy).toHaveBeenCalledWith(0)
  })

  it('shows help and exits 0 with -h', () => {
    expect(() => runWithArgv(['-h'])).toThrow('process.exit(0)')
    expect(exitSpy).toHaveBeenCalledWith(0)
  })

  it('prints version and exits 0 with --version', () => {
    expect(() => runWithArgv(['--version'])).toThrow('process.exit(0)')
    expect(logSpy).toHaveBeenCalledWith(expect.stringMatching(/^scripts v\d+\.\d+\.\d+/))
    expect(exitSpy).toHaveBeenCalledWith(0)
  })

  it('prints version and exits 0 with -v', () => {
    expect(() => runWithArgv(['-v'])).toThrow('process.exit(0)')
    expect(logSpy).toHaveBeenCalledWith(expect.stringMatching(/^scripts v\d+\.\d+\.\d+/))
    expect(exitSpy).toHaveBeenCalledWith(0)
  })

  it('falls back to "scripts" as the invoked name when argv[1] is missing', () => {
    process.argv = ['node']
    expect(() => binRun()).toThrow('process.exit(1)')
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('Usage: scripts'))
  })
})

describe('binRun — unknown command', () => {
  it('errors and shows help, exits 1', () => {
    expect(() => runWithArgv(['nope'])).toThrow('process.exit(1)')
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('Unknown command: nope'))
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('Usage:'))
    expect(exitSpy).toHaveBeenCalledWith(1)
  })
})

describe('binRun — dispatch', () => {
  it.each([
    ['lib:build', ['src/index.ts'], libBuild, ['src/index.ts']],
    ['lib:build:js', ['src/a.ts', 'src/b.ts'], libBuildJs, ['src/a.ts', 'src/b.ts']],
    ['lib:build:types', [], libBuildTypes, []],
    ['lib:typecheck', [], libTypecheck, []],
    ['cf:deploy', [], cfDeploy, []],
    ['cf:typecheck', [], cfTypecheck, []],
    ['cf:align', [], cfAlign, []],
    ['test:dev', [], vitestDev, []],
    ['test:build', [], vitestBuild, []],
    ['test:badge', [], vitestBadge, []],
    ['git:push', ['--steps', 'a,b', 'msg'], gitAddCommitPush, ['--steps', 'a,b', 'msg']],
    ['reinstall', [], reinstall, []],
  ])('dispatches %s with expected args', (cmd, argvRest, handler, expectedArgs) => {
    runWithArgv([cmd, ...argvRest])
    expect(handler).toHaveBeenCalledWith(expectedArgs)
  })
})
