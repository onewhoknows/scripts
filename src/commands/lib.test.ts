/// <reference types="node" />

// scripts/src/commands/lib.test.ts

import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest'
import { join } from 'node:path'

vi.mock('../lib/run.ts', () => ({ run: vi.fn() }))
vi.mock('../lib/resolve.ts', () => ({
  resolveTsc: vi.fn(() => '/path/to/tsc'),
  resolveEsbuild: vi.fn(() => '/path/to/esbuild'),
}))
vi.mock('node:fs', () => {
  const mocks = {
    mkdtempSync: vi.fn(() => '/tmp/typecheck-abc123'),
    rmSync: vi.fn(),
  }
  return { ...mocks, default: mocks }
})
vi.mock('node:os', () => {
  const mocks = {
    tmpdir: vi.fn(() => '/tmp'),
  }
  return { ...mocks, default: mocks }
})

import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { run } from '../lib/run.ts'
import { libBuild, libBuildJs, libBuildTypes, libPack, libTypecheck } from './lib.ts'

const mockedRun = vi.mocked(run)
const mockedMkdtempSync = vi.mocked(mkdtempSync)
const mockedRmSync = vi.mocked(rmSync)
const mockedTmpdir = vi.mocked(tmpdir)

const TMP_DIR = '/tmp/typecheck-abc123'

let exitSpy: MockInstance
let errorSpy: MockInstance

beforeEach(() => {
  vi.clearAllMocks()
  mockedMkdtempSync.mockReturnValue(TMP_DIR)
  mockedTmpdir.mockReturnValue('/tmp')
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
      '--splitting',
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
      '--splitting',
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
  it('creates a temp dir under os.tmpdir() with a typecheck- prefix', () => {
    libTypecheck()

    expect(mockedTmpdir).toHaveBeenCalledTimes(1)
    expect(mockedMkdtempSync).toHaveBeenCalledWith(join('/tmp', 'typecheck-'))
  })

  it('runs tsc with declaration emit into the temp dir', () => {
    libTypecheck()

    expect(mockedRun).toHaveBeenCalledWith('/path/to/tsc', [
      '--noEmit', 'false',
      '--declaration',
      '--emitDeclarationOnly',
      '--outDir', TMP_DIR,
      '--rootDir', 'src',
    ])
  })

  it('removes the temp dir on success', () => {
    libTypecheck()

    expect(mockedRmSync).toHaveBeenCalledTimes(1)
    expect(mockedRmSync).toHaveBeenCalledWith(TMP_DIR, { recursive: true, force: true })
  })

  it('removes the temp dir even when tsc fails, then rethrows', () => {
    mockedRun.mockImplementationOnce(() => {
      throw new Error('tsc failed')
    })

    expect(() => libTypecheck()).toThrow('tsc failed')
    expect(mockedRmSync).toHaveBeenCalledWith(TMP_DIR, { recursive: true, force: true })
  })
})

describe('libPack', () => {
  it('runs npm pack --dry-run with no extra args by default', () => {
    libPack()

    expect(mockedRun).toHaveBeenCalledWith('npm', ['pack', '--dry-run'])
  })

  it('forwards additional args', () => {
    libPack(['--json'])

    expect(mockedRun).toHaveBeenCalledWith('npm', ['pack', '--dry-run', '--json'])
  })
})
