// scripts/src/lib/run.test.ts

import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest'

vi.mock('node:child_process', () => ({ execFileSync: vi.fn() }))

import { execFileSync } from 'node:child_process'
import { run } from './run'

const mockedExecFileSync = vi.mocked(execFileSync)

let logSpy: MockInstance

beforeEach(() => {
  vi.clearAllMocks()
  logSpy = vi.spyOn(console, 'log').mockImplementation(() => { })
})

afterEach(() => {
  logSpy.mockRestore()
})

describe('run', () => {
  it('logs the command and executes it via execFileSync', () => {
    run('echo', ['hello', 'world'])
    expect(logSpy).toHaveBeenCalledWith('\n$ echo hello world\n')
    expect(mockedExecFileSync).toHaveBeenCalledWith('echo', ['hello', 'world'], {
      stdio: 'inherit',
    })
  })

  it('propagates execFileSync errors', () => {
    mockedExecFileSync.mockImplementationOnce(() => {
      throw new Error('boom')
    })
    expect(() => run('echo', ['x'])).toThrow('boom')
  })
})
