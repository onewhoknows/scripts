/// <reference types="node" />

// scripts/src/commands/lib.test.ts

import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest'

vi.mock('../lib/run.ts', () => ({ run: vi.fn() }))
vi.mock('../lib/resolve.ts', () => ({
  resolveTsc: vi.fn(() => '/path/to/tsc'),
  resolveEsbuild: vi.fn(() => '/path/to/esbuild'),
}))

import { run } from '../lib/run.ts'
import { libBuild, libBuildJs, libBuildTypes, libTypecheck } from './lib.ts'

const mockedRun = vi.mocked(run)

let exitSpy: MockInstance
let errorSpy: MockInstance

beforeEach(() => {
  vi.clearAllMocks()
  exitSpy = vi.spyOn(process, 'exit').mockImplementation((code) => {
    throw new Error(`process.exit(${String(code)})`)
  })
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => { })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('libBuild', () => {
  it('runs libBuildJs then libBuildTypes', () => {
    libBuild(['src/index.ts'])

    expect(mockedRun).toHaveBeenCalledTimes(2)
    expect(mockedRun).toHaveBeenNthCalledWith(1, '/path/to/esbuild', [
      'src/index.ts',
      '--bundle',
      '--platform=node',
      '--format=esm',
      '--outdir=dist',
      '--packages=external',
      '--loader:.html=text',
    ])
    expect(mockedRun).toHaveBeenNthCalledWith(2, '/path/to/tsc', [
      '--noEmit', 'false',
      '--emitDeclarationOnly',
      '--outDir', 'dist',
      '--rootDir', 'src',
    ])
  })
})

describe('libBuildJs', () => {
  it('exits when no entry files are provided', () => {
    expect(() => libBuildJs([])).toThrow('process.exit(1)')
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('Usage'))
    expect(exitSpy).toHaveBeenCalledWith(1)
  })

  it('runs esbuild with the provided files and flags', () => {
    libBuildJs(['src/a.ts', 'src/b.ts'])

    expect(mockedRun).toHaveBeenCalledWith('/path/to/esbuild', [
      'src/a.ts', 'src/b.ts',
      '--bundle',
      '--platform=node',
      '--format=esm',
      '--outdir=dist',
      '--packages=external',
      '--loader:.html=text',
    ])
  })
})

describe('libBuildTypes', () => {
  it('runs tsc with declaration-only flags', () => {
    libBuildTypes()

    expect(mockedRun).toHaveBeenCalledWith('/path/to/tsc', [
      '--noEmit', 'false',
      '--emitDeclarationOnly',
      '--outDir', 'dist',
      '--rootDir', 'src',
    ])
  })
})

describe('libTypecheck', () => {
  it('runs tsc --noEmit', () => {
    libTypecheck()

    expect(mockedRun).toHaveBeenCalledWith('/path/to/tsc', ['--noEmit'])
  })
})
