/// <reference types="node" />

// scripts/src/commands/cf.test.ts

import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../lib/run.ts', () => ({ run: vi.fn() }))
vi.mock('../lib/resolve.ts', () => ({
  resolveTsc: vi.fn(() => '/path/to/tsc'),
  resolveVolta: vi.fn(() => '/path/to/volta'),
}))

import { run } from '../lib/run.ts'
import { resolveVolta } from '../lib/resolve.ts'
import { cfDeploy, cfTypecheck, cfAlign } from './cf.ts'

const mockedRun = vi.mocked(run)
const mockedResolveVolta = vi.mocked(resolveVolta)

beforeEach(() => {
  vi.clearAllMocks()
  mockedResolveVolta.mockReturnValue('/path/to/volta')
})

describe('cfDeploy', () => {
  it('runs cf deploy --prebuilt', () => {
    cfDeploy()
    expect(mockedRun).toHaveBeenCalledWith('cf', ['deploy', '--prebuilt'])
  })
})

describe('cfTypecheck', () => {
  it('runs cf workers types then tsc via node', () => {
    cfTypecheck()

    expect(mockedRun).toHaveBeenCalledTimes(2)
    expect(mockedRun).toHaveBeenNthCalledWith(1, 'cf', ['workers', 'types'])
    expect(mockedRun).toHaveBeenNthCalledWith(2, process.execPath, ['/path/to/tsc'])
  })
})

describe('cfAlign', () => {
  it('installs node and npm versions via volta', () => {
    cfAlign()

    expect(mockedResolveVolta).toHaveBeenCalledTimes(1)
    expect(mockedRun).toHaveBeenCalledWith('/path/to/volta', [
      'install',
      'node@24.22.1',
      'npm@10.9.2',
    ])
  })
})
