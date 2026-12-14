// scripts/src/lib/resolve.test.ts

import path from 'node:path'
import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest'

const { mockedExistsSync, mockHomedir } = vi.hoisted(() => ({
  mockedExistsSync: vi.fn(),
  mockHomedir: vi.fn(),
}))

vi.mock('node:fs', () => ({
  existsSync: mockedExistsSync,
}))

vi.mock('node:os', () => ({
  default: { homedir: mockHomedir },
  homedir: mockHomedir,
}))

vi.mock('node:module', () => ({
  createRequire: vi.fn(),
}))

import { createRequire } from 'node:module'
import { resolveBin, resolveTsc, resolveEsbuild, resolveVolta } from './resolve.ts'

const mockedCreateRequire = vi.mocked(createRequire)
const originalPath = process.env.PATH

let exitSpy: MockInstance
let errorSpy: MockInstance
let cwdSpy: MockInstance

beforeEach(() => {
  vi.clearAllMocks()
  mockedExistsSync.mockReturnValue(false)
  mockHomedir.mockReturnValue('/home/testuser')
  cwdSpy = vi.spyOn(process, 'cwd').mockReturnValue('/fake/project')
  exitSpy = vi.spyOn(process, 'exit').mockImplementation((code) => {
    throw new Error(`process.exit(${String(code)})`)
  })
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => { })
})

afterEach(() => {
  if (originalPath === undefined) {
    delete process.env.PATH
  } else {
    process.env.PATH = originalPath
  }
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

describe('resolveVolta', () => {
  it('returns volta from the first matching PATH entry', () => {
    process.env.PATH = `/custom/bin${path.delimiter}/other/bin`
    mockedExistsSync.mockImplementation((p) => p === path.join('/custom/bin', 'volta'))

    expect(resolveVolta()).toBe(path.join('/custom/bin', 'volta'))
    expect(mockedExistsSync).toHaveBeenCalledTimes(1)
  })

  it('skips empty PATH segments', () => {
    process.env.PATH = `${path.delimiter}/usr/local/bin${path.delimiter}`
    mockedExistsSync.mockImplementation((p) => p === path.join('/usr/local/bin', 'volta'))

    expect(resolveVolta()).toBe(path.join('/usr/local/bin', 'volta'))
  })

  it('falls back to ~/.volta/bin/volta when not found on PATH', () => {
    process.env.PATH = '/usr/bin'
    const fallback = path.join('/home/testuser', '.volta', 'bin', 'volta')
    mockedExistsSync.mockImplementation((p) => p === fallback)

    expect(resolveVolta()).toBe(fallback)
    expect(mockHomedir).toHaveBeenCalledTimes(1)
  })

  it('handles an unset PATH and still checks ~/.volta/bin/volta', () => {
    delete process.env.PATH
    const fallback = path.join('/home/testuser', '.volta', 'bin', 'volta')
    mockedExistsSync.mockImplementation((p) => p === fallback)

    expect(resolveVolta()).toBe(fallback)
  })

  it('logs an install message and exits 1 when volta is not found', () => {
    process.env.PATH = '/usr/bin'
    mockedExistsSync.mockReturnValue(false)

    expect(() => resolveVolta()).toThrow('process.exit(1)')
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('volta not found'))
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('curl https://get.volta.sh | bash'),
    )
    expect(exitSpy).toHaveBeenCalledWith(1)
  })
})
