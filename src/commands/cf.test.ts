// scripts/src/commands/cf.test.ts

import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../lib/run.ts', () => ({ run: vi.fn() }))
vi.mock('../lib/resolve.ts', () => ({ resolveTsc: vi.fn(() => '/path/to/tsc') }))

import { run } from '../lib/run.ts'
import { cfDeploy, cfTypecheck } from './cf.ts'

const mockedRun = vi.mocked(run)

beforeEach(() => {
  vi.clearAllMocks()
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
