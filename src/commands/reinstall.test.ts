// scripts/src/commands/reinstall.test.ts

import path from 'node:path'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const { mockRmSync } = vi.hoisted(() => ({
  mockRmSync: vi.fn(),
}))

vi.mock('node:fs', () => ({
  default: { rmSync: mockRmSync },
  rmSync: mockRmSync,
}))

vi.mock('../lib/run.ts', () => ({
  run: vi.fn(),
}))

vi.mock('./cf.ts', () => ({
  cfAlign: vi.fn(),
}))

import { run } from '../lib/run.ts'
import { cfAlign } from './cf.ts'
import { reinstall } from './reinstall.ts'

const mockedRun = vi.mocked(run)
const mockedCfAlign = vi.mocked(cfAlign)

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(process, 'cwd').mockReturnValue('/test-root')
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('reinstall', () => {
  it('calls cfAlign, removes node_modules and package-lock.json, cleans cache, and installs', () => {
    reinstall()

    expect(mockedCfAlign).toHaveBeenCalledTimes(1)

    expect(mockedRun).toHaveBeenCalledTimes(2)
    expect(mockedRun).toHaveBeenNthCalledWith(1, 'npm', ['cache', 'clean', '--force'])
    expect(mockedRun).toHaveBeenNthCalledWith(2, 'npm', ['install'])

    expect(mockRmSync).toHaveBeenCalledTimes(2)
    expect(mockRmSync).toHaveBeenNthCalledWith(
      1,
      path.join('/test-root', 'node_modules'),
      { recursive: true, force: true },
    )
    expect(mockRmSync).toHaveBeenNthCalledWith(
      2,
      path.join('/test-root', 'package-lock.json'),
      { force: true },
    )
  })

  it('runs steps in strict order', () => {
    const order: string[] = []
    mockedCfAlign.mockImplementation(() => {
      order.push('cfAlign')
    })
    mockedRun.mockImplementation((cmd, args) => {
      order.push(`${cmd} ${(args ?? []).join(' ')}`)
    })
    mockRmSync.mockImplementation((target) => {
      order.push(`rm:${String(target)}`)
    })

    reinstall()

    expect(order).toEqual([
      'cfAlign',
      `rm:${path.join('/test-root', 'node_modules')}`,
      `rm:${path.join('/test-root', 'package-lock.json')}`,
      'npm cache clean --force',
      'npm install',
    ])
  })
})
