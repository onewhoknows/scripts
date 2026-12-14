// scripts/src/lib/resolve.test.ts

import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest'

vi.mock('node:fs', () => ({ existsSync: vi.fn() }))
vi.mock('node:module', () => ({ createRequire: vi.fn() }))

import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolveBin, resolveTsc, resolveEsbuild } from './resolve'

const mockedExistsSync = vi.mocked(existsSync)
const mockedCreateRequire = vi.mocked(createRequire)

let exitSpy: MockInstance
let errorSpy: MockInstance
let cwdSpy: MockInstance

beforeEach(() => {
  vi.clearAllMocks()
  cwdSpy = vi.spyOn(process, 'cwd').mockReturnValue('/fake/project')
  exitSpy = vi.spyOn(process, 'exit').mockImplementation((code) => {
    throw new Error(`process.exit(${String(code)})`)
  })
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => { })
})

afterEach(() => {
  cwdSpy.mockRestore()
  exitSpy.mockRestore()
  errorSpy.mockRestore()
})

describe('resolveBin', () => {
  it('returns the .bin path when it exists', () => {
    mockedExistsSync.mockReturnValue(true)
    expect(resolveBin('vitest')).toBe('/fake/project/node_modules/.bin/vitest')
  })

  it('exits when the .bin path does not exist', () => {
    mockedExistsSync.mockReturnValue(false)
    expect(() => resolveBin('vitest')).toThrow('process.exit(1)')
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('vitest not found'))
    expect(exitSpy).toHaveBeenCalledWith(1)
  })
})

describe('resolveTsc', () => {
  it('returns the resolved typescript path when require.resolve succeeds', () => {
    mockedCreateRequire.mockReturnValue({
      resolve: vi.fn().mockReturnValue('/resolved/typescript/bin/tsc'),
    } as never)
    expect(resolveTsc()).toBe('/resolved/typescript/bin/tsc')
  })

  it('falls back to .bin/tsc when require.resolve throws', () => {
    mockedCreateRequire.mockReturnValue({
      resolve: vi.fn().mockImplementation(() => {
        throw new Error('Cannot find module')
      }),
    } as never)
    mockedExistsSync.mockReturnValue(true)
    expect(resolveTsc()).toBe('/fake/project/node_modules/.bin/tsc')
  })

  it('exits when neither path resolves', () => {
    mockedCreateRequire.mockReturnValue({
      resolve: vi.fn().mockImplementation(() => {
        throw new Error('Cannot find module')
      }),
    } as never)
    mockedExistsSync.mockReturnValue(false)
    expect(() => resolveTsc()).toThrow('process.exit(1)')
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('typescript'))
    expect(exitSpy).toHaveBeenCalledWith(1)
  })
})

describe('resolveEsbuild', () => {
  it('returns the resolved esbuild path when require.resolve succeeds', () => {
    mockedCreateRequire.mockReturnValue({
      resolve: vi.fn().mockReturnValue('/resolved/esbuild/bin/esbuild'),
    } as never)
    expect(resolveEsbuild()).toBe('/resolved/esbuild/bin/esbuild')
  })

  it('falls back to .bin/esbuild when require.resolve throws', () => {
    mockedCreateRequire.mockReturnValue({
      resolve: vi.fn().mockImplementation(() => {
        throw new Error('Cannot find module')
      }),
    } as never)
    mockedExistsSync.mockReturnValue(true)
    expect(resolveEsbuild()).toBe('/fake/project/node_modules/.bin/esbuild')
  })

  it('exits when neither path resolves', () => {
    mockedCreateRequire.mockReturnValue({
      resolve: vi.fn().mockImplementation(() => {
        throw new Error('Cannot find module')
      }),
    } as never)
    mockedExistsSync.mockReturnValue(false)
    expect(() => resolveEsbuild()).toThrow('process.exit(1)')
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('esbuild'))
    expect(exitSpy).toHaveBeenCalledWith(1)
  })
})
