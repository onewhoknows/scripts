// scripts/src/lib/writeTotalBadge.test.ts

import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest'

vi.mock('node:fs', () => {
  const mocks = {
    existsSync: vi.fn(),
    readFileSync: vi.fn(),
    mkdirSync: vi.fn(),
    writeFileSync: vi.fn(),
  }
  return { ...mocks, default: mocks }
})

import fs from 'node:fs'
import path from 'node:path'
import { writeTotalBadge } from './writeTotalBadge'

const mockedExistsSync = vi.mocked(fs.existsSync)
const mockedReadFileSync = vi.mocked(fs.readFileSync)
const mockedMkdirSync = vi.mocked(fs.mkdirSync)
const mockedWriteFileSync = vi.mocked(fs.writeFileSync)

const summaryPath = path.resolve('vitest/coverage.json')
const outputPath = path.resolve('vitest/badge.svg')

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

function makeSummary(pcts: Record<'lines' | 'statements' | 'functions' | 'branches', unknown>): string {
  return JSON.stringify({
    total: {
      lines: { pct: pcts.lines },
      statements: { pct: pcts.statements },
      functions: { pct: pcts.functions },
      branches: { pct: pcts.branches },
    },
  })
}

function writtenSvg(): string {
  const call = mockedWriteFileSync.mock.calls[0]
  if (!call) throw new Error('writeFileSync was not called')
  return call[1] as string
}

describe('writeTotalBadge', () => {
  it('exits when vitest/coverage.json does not exist', () => {
    mockedExistsSync.mockReturnValueOnce(false)

    expect(() => writeTotalBadge()).toThrow('process.exit(1)')
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('not found'))
    expect(exitSpy).toHaveBeenCalledWith(1)
  })

  it('reads from vitest/coverage.json', () => {
    mockedExistsSync.mockReturnValueOnce(true)
    mockedReadFileSync.mockReturnValueOnce(makeSummary({ lines: 100, statements: 100, functions: 100, branches: 100 }))

    writeTotalBadge()

    expect(mockedReadFileSync).toHaveBeenCalledWith(summaryPath, 'utf8')
  })

  it('writes a 100% badge with the >=90% color', () => {
    mockedExistsSync.mockReturnValueOnce(true)
    mockedReadFileSync.mockReturnValueOnce(makeSummary({ lines: 100, statements: 100, functions: 100, branches: 100 }))

    writeTotalBadge()

    expect(mockedMkdirSync).toHaveBeenCalledWith(path.dirname(outputPath), { recursive: true })
    expect(mockedWriteFileSync).toHaveBeenCalledWith(outputPath, expect.any(String), 'utf8')

    const svg = writtenSvg()
    expect(svg).toContain('aria-label="Test coverage - Total: 100%"')
    expect(svg).toContain('fill="#4b0"')
    expect(svg).toContain('width="196"') // 146 label + 50 for "100%" (4 chars)
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('100%'))
  })

  it('writes an 80% badge with the 75-89% color', () => {
    mockedExistsSync.mockReturnValueOnce(true)
    mockedReadFileSync.mockReturnValueOnce(makeSummary({ lines: 80, statements: 80, functions: 80, branches: 80 }))

    writeTotalBadge()

    const svg = writtenSvg()
    expect(svg).toContain('Test coverage - Total: 80%')
    expect(svg).toContain('fill="#97ca00"')
  })

  it('writes a 60% badge with the 50-74% color', () => {
    mockedExistsSync.mockReturnValueOnce(true)
    mockedReadFileSync.mockReturnValueOnce(makeSummary({ lines: 60, statements: 60, functions: 60, branches: 60 }))

    writeTotalBadge()

    const svg = writtenSvg()
    expect(svg).toContain('Test coverage - Total: 60%')
    expect(svg).toContain('fill="#dfb317"')
  })

  it('writes a 40% badge with the below-50% color', () => {
    mockedExistsSync.mockReturnValueOnce(true)
    mockedReadFileSync.mockReturnValueOnce(makeSummary({ lines: 40, statements: 40, functions: 40, branches: 40 }))

    writeTotalBadge()

    const svg = writtenSvg()
    expect(svg).toContain('Test coverage - Total: 40%')
    expect(svg).toContain('fill="#e05d44"')
  })

  it('formats non-integer averages to 1 decimal place', () => {
    mockedExistsSync.mockReturnValueOnce(true)
    mockedReadFileSync.mockReturnValueOnce(makeSummary({ lines: 87.5, statements: 87.5, functions: 87.5, branches: 87.5 }))

    writeTotalBadge()

    const svg = writtenSvg()
    expect(svg).toContain('Test coverage - Total: 87.5%')
    expect(svg).toContain('fill="#97ca00"')
  })

  it('filters out "Unknown" pcts', () => {
    mockedExistsSync.mockReturnValueOnce(true)
    mockedReadFileSync.mockReturnValueOnce(makeSummary({ lines: 'Unknown', statements: 100, functions: 100, branches: 100 }))

    writeTotalBadge()

    // 3 remaining metrics × 100 / 3 = 100 → "100%"
    const svg = writtenSvg()
    expect(svg).toContain('Test coverage - Total: 100%')
    expect(svg).toContain('fill="#4b0"')
  })

  it('filters out non-finite numeric pcts', () => {
    mockedExistsSync.mockReturnValueOnce(true)
    mockedReadFileSync.mockReturnValueOnce('{}')

    // JSON.stringify turns Infinity into null, so we mock JSON.parse for this one case
    // to exercise the `typeof pct === 'number' && Number.isFinite(pct)` short-circuit.
    vi.spyOn(JSON, 'parse').mockReturnValueOnce({
      total: {
        lines: { pct: Infinity },
        statements: { pct: 100 },
        functions: { pct: 100 },
        branches: { pct: 100 },
      },
    } as never)

    writeTotalBadge()

    // Infinity filtered out; 3 remaining × 100 / 3 = 100 → "100%"
    expect(writtenSvg()).toContain('Test coverage - Total: 100%')
  })

  it('defaults to 0% when total is missing', () => {
    mockedExistsSync.mockReturnValueOnce(true)
    mockedReadFileSync.mockReturnValueOnce('{}')

    writeTotalBadge()

    const svg = writtenSvg()
    expect(svg).toContain('Test coverage - Total: 0%')
    expect(svg).toContain('fill="#e05d44"')
    expect(svg).toContain('width="181"') // 146 label + 35 for "0%" (2 chars)
  })
})
