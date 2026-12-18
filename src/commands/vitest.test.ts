// scripts/src/commands/vitest.test.ts

import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest'

vi.mock('../lib/run.ts', () => ({ run: vi.fn() }))
vi.mock('../lib/resolve.ts', () => ({
  resolveBin: vi.fn((name: string) => `/path/to/${name}`),
}))
vi.mock('../lib/writeTotalBadge.ts', () => ({ writeTotalBadge: vi.fn() }))
vi.mock('node:fs', () => {
  const mocks = {
    existsSync: vi.fn(),
    readFileSync: vi.fn(),
    writeFileSync: vi.fn(),
    mkdirSync: vi.fn(),
    rmSync: vi.fn(),
  }
  return { ...mocks, default: mocks }
})

import fs from 'node:fs'
import { run } from '../lib/run.ts'
import { writeTotalBadge } from '../lib/writeTotalBadge.ts'
import { vitestDev, vitestBuild } from './vitest.ts'

const mockedRun = vi.mocked(run)
const mockedWriteTotalBadge = vi.mocked(writeTotalBadge)
const mockedExistsSync = vi.mocked(fs.existsSync)
const mockedReadFileSync = vi.mocked(fs.readFileSync)
const mockedWriteFileSync = vi.mocked(fs.writeFileSync)
const mockedMkdirSync = vi.mocked(fs.mkdirSync)
const mockedRmSync = vi.mocked(fs.rmSync)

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

describe('vitestDev', () => {
  it('runs vitest with the config path', () => {
    vitestDev()

    expect(mockedRun).toHaveBeenCalledWith('/path/to/vitest', [
      'run', '--config', 'vitest/vitest.config.ts',
    ])
  })
})

describe('vitestBuild', () => {
  it('exits when coverage/coverage-summary.json is missing', () => {
    mockedExistsSync.mockReturnValueOnce(false)

    expect(() => vitestBuild()).toThrow('process.exit(1)')
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('not found'))
    expect(exitSpy).toHaveBeenCalledWith(1)
  })

  it('runs vitest with coverage, writes pretty vitest/coverage.json, then removes coverage/', () => {
    mockedExistsSync.mockReturnValueOnce(true)
    mockedReadFileSync.mockReturnValueOnce('{"total":{"lines":{"pct":100}}}')

    vitestBuild()

    expect(mockedRun).toHaveBeenCalledWith('/path/to/vitest', [
      'run', '--coverage', '--config', 'vitest/vitest.config.ts',
    ])
    expect(mockedMkdirSync).toHaveBeenCalledWith(expect.stringContaining('vitest'), { recursive: true })
    expect(mockedWriteFileSync).toHaveBeenCalledWith(
      expect.stringContaining('vitest/coverage.json'),
      expect.stringContaining('"pct": 100'),
      'utf8',
    )
    expect(mockedRmSync).toHaveBeenCalledWith('./coverage', { recursive: true, force: true })
  })

  it('delegates to writeTotalBadge', () => {
    mockedExistsSync.mockReturnValueOnce(true)
    mockedReadFileSync.mockReturnValueOnce('{"total":{"lines":{"pct":100}}}')

    vitestBuild()
    expect(mockedWriteTotalBadge).toHaveBeenCalledOnce()
  })
})
