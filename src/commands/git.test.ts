// scripts/src/commands/git.test.ts

import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest'

vi.mock('../lib/run.ts', () => ({ run: vi.fn() }))
vi.mock('node:child_process', () => ({ execSync: vi.fn() }))

import { execSync } from 'node:child_process'
import { run } from '../lib/run.ts'
import { gitAddCommitPush } from './git.ts'

const mockedExecSync = vi.mocked(execSync)
const mockedRun = vi.mocked(run)

let exitSpy: MockInstance
let errorSpy: MockInstance
let logSpy: MockInstance

beforeEach(() => {
  vi.clearAllMocks()
  exitSpy = vi.spyOn(process, 'exit').mockImplementation((code) => {
    throw new Error(`process.exit(${String(code)})`)
  })
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => { })
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => { })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('gitAddCommitPush', () => {
  it('exits when --steps is not provided', () => {
    expect(() => gitAddCommitPush(['some message'])).toThrow('process.exit(1)')
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('--steps'))
    expect(exitSpy).toHaveBeenCalledWith(1)
  })

  it('exits when the commit message is empty', () => {
    expect(() => gitAddCommitPush(['--steps', 'a,b'])).toThrow('process.exit(1)')
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('--steps'))
    expect(exitSpy).toHaveBeenCalledWith(1)
  })

  it('runs each step in order, then git add/commit/push, then logs the hash', () => {
    mockedExecSync
      .mockReturnValueOnce('M file.ts\n')   // git status --porcelain
      .mockReturnValueOnce('abc1234\n')      // git rev-parse HEAD

    gitAddCommitPush(['--steps', 'typecheck,build', 'fix: a thing'])

    expect(mockedRun).toHaveBeenCalledWith('npm', ['run', 'typecheck'])
    expect(mockedRun).toHaveBeenCalledWith('npm', ['run', 'build'])
    expect(mockedRun).toHaveBeenCalledWith('git', ['add', '-A'])
    expect(mockedRun).toHaveBeenCalledWith('git', ['commit', '-m', 'fix: a thing'])
    expect(mockedRun).toHaveBeenCalledWith('git', ['push'])
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('abc1234'))
  })

  it('trims whitespace and filters empty steps', () => {
    mockedExecSync
      .mockReturnValueOnce('M file.ts\n')
      .mockReturnValueOnce('abc1234\n')

    gitAddCommitPush(['--steps', ' a , , b ', 'msg'])

    expect(mockedRun).toHaveBeenCalledWith('npm', ['run', 'a'])
    expect(mockedRun).toHaveBeenCalledWith('npm', ['run', 'b'])
    expect(mockedRun).not.toHaveBeenCalledWith('npm', ['run', ''])
  })

  it('exits 0 when the working tree is clean', () => {
    mockedExecSync.mockReturnValueOnce('')

    expect(() => gitAddCommitPush(['--steps', 'build', 'msg'])).toThrow('process.exit(0)')
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('Nothing to commit'))
    expect(mockedRun).not.toHaveBeenCalledWith('git', ['add', '-A'])
  })

  it('joins multi-word messages', () => {
    mockedExecSync
      .mockReturnValueOnce('M file.ts\n')
      .mockReturnValueOnce('abc1234\n')

    gitAddCommitPush(['--steps', 'build', 'fix:', 'a', 'thing'])

    expect(mockedRun).toHaveBeenCalledWith('git', ['commit', '-m', 'fix: a thing'])
  })
})
