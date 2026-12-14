// scripts/src/cli.test.ts

import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest'

vi.mock('./commands/git.ts', () => ({ gitAddCommitPush: vi.fn() }))
vi.mock('./commands/cf.ts', () => ({ cfDeploy: vi.fn(), cfTypecheck: vi.fn() }))
vi.mock('./commands/vitest.ts', () => ({
  vitestDev: vi.fn(), vitestBuild: vi.fn(), vitestBadge: vi.fn(),
}))
vi.mock('./commands/lib.ts', () => ({
  libBuild: vi.fn(), libBuildJs: vi.fn(), libBuildTypes: vi.fn(), libTypecheck: vi.fn(),
}))

import { cfDeploy } from './commands/cf.ts'
import { gitAddCommitPush } from './commands/git.ts'
import { libBuildJs, libTypecheck } from './commands/lib.ts'

const originalArgv = process.argv

let exitSpy: MockInstance
let logSpy: MockInstance
let errorSpy: MockInstance

beforeEach(() => {
  vi.clearAllMocks()
  vi.resetModules() // force cli.ts main() to re-run on next import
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

async function loadCli(argv: string[]): Promise<void> {
  process.argv = ['node', '/path/to/scripts', ...argv]
  await import('./cli.ts')
}

describe('cli — help and version', () => {
  it('shows help and exits 1 with no args', async () => {
    await expect(loadCli([])).rejects.toThrow('process.exit(1)')
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('Usage:'))
    expect(exitSpy).toHaveBeenCalledWith(1)
  })

  it('shows help and exits 0 with --help', async () => {
    await expect(loadCli(['--help'])).rejects.toThrow('process.exit(0)')
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('Usage:'))
    expect(exitSpy).toHaveBeenCalledWith(0)
  })

  it('shows help and exits 0 with -h', async () => {
    await expect(loadCli(['-h'])).rejects.toThrow('process.exit(0)')
    expect(exitSpy).toHaveBeenCalledWith(0)
  })

  it('prints version and exits 0 with --version', async () => {
    await expect(loadCli(['--version'])).rejects.toThrow('process.exit(0)')
    expect(logSpy).toHaveBeenCalledWith(expect.stringMatching(/^scripts v\d+\.\d+\.\d+/))
    expect(exitSpy).toHaveBeenCalledWith(0)
  })

  it('prints version and exits 0 with -v', async () => {
    await expect(loadCli(['-v'])).rejects.toThrow('process.exit(0)')
    expect(logSpy).toHaveBeenCalledWith(expect.stringMatching(/^scripts v\d+\.\d+\.\d+/))
  })

  it('falls back to "scripts" as the invoked name when argv[1] is missing', async () => {
    process.argv = ['node'] // argv[1] is undefined → basename(undefined ?? 'scripts')
    await expect(import('./cli.ts')).rejects.toThrow('process.exit(1)')
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('Usage: scripts'))
  })
})

describe('cli — unknown command', () => {
  it('errors and shows help, exits 1', async () => {
    await expect(loadCli(['nope'])).rejects.toThrow('process.exit(1)')
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('Unknown command: nope'))
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('Usage:'))
    expect(exitSpy).toHaveBeenCalledWith(1)
  })
})

describe('cli — dispatch', () => {
  it('dispatches lib:typecheck with no args', async () => {
    await loadCli(['lib:typecheck'])
    expect(libTypecheck).toHaveBeenCalledWith([])
  })

  it('passes rest args to the handler', async () => {
    await loadCli(['lib:build:js', 'src/a.ts', 'src/b.ts'])
    expect(libBuildJs).toHaveBeenCalledWith(['src/a.ts', 'src/b.ts'])
  })

  it('dispatches commit with flag + message', async () => {
    await loadCli(['commit', '--steps', 'a,b', 'msg'])
    expect(gitAddCommitPush).toHaveBeenCalledWith(['--steps', 'a,b', 'msg'])
  })

  it('dispatches cf:deploy', async () => {
    await loadCli(['cf:deploy'])
    expect(cfDeploy).toHaveBeenCalledWith([])
  })
})
