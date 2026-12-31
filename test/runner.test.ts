import { describe, expect, it, vi } from 'vitest'
import { CliError, UserCancelledError } from '../src/core/errors.js'

const spawnSyncMock = vi.fn()

vi.mock('node:child_process', () => ({
  spawnSync: (...args: unknown[]) => spawnSyncMock(...args),
}))

import { NodeProcessRunner, parseCommandArgs } from '../src/core/runner.js'

describe('process runner and errors', () => {
  it('parses npm command strings into trimmed argument tokens', () => {
    expect(parseCommandArgs('  run   build  ')).toEqual(['run', 'build'])
    expect(parseCommandArgs('i')).toEqual(['i'])
    expect(parseCommandArgs('')).toEqual([])
  })

  it('executes npm with --quiet appended once and succeeds on status 0', () => {
    spawnSyncMock.mockReturnValueOnce({ status: 0 })
    const runner = new NodeProcessRunner()
    runner.execNpm(['run', 'build'], '/tmp/project')

    expect(spawnSyncMock).toHaveBeenCalledWith(
      'npm',
      ['run', 'build', '--quiet'],
      expect.objectContaining({ cwd: '/tmp/project', stdio: 'inherit' }),
    )

    spawnSyncMock.mockClear()
    spawnSyncMock.mockReturnValueOnce({ status: 0 })
    runner.execNpm(['install', '-q'], '/tmp/project')
    expect(spawnSyncMock).toHaveBeenCalledWith(
      'npm',
      ['install', '-q'],
      expect.objectContaining({ cwd: '/tmp/project' }),
    )
  })

  it('throws CliError with child status code when npm exits non-zero', () => {
    spawnSyncMock.mockReturnValueOnce({ status: 2 })
    const runner = new NodeProcessRunner()

    try {
      runner.execNpm(['test'], '/tmp/project')
      expect.unreachable('should have thrown')
    } catch (error) {
      expect(error).toBeInstanceOf(CliError)
      expect((error as CliError).exitCode).toBe(2)
    }
  })

  it('throws CliError when spawnSync returns an OS error', () => {
    spawnSyncMock.mockReturnValueOnce({ error: new Error('ENOENT'), status: null })
    const runner = new NodeProcessRunner()

    expect(() => runner.execNpm(['install'], '/tmp/project')).toThrow(CliError)
  })

  it('sets exit code 130 for UserCancelledError', () => {
    const err = new UserCancelledError()
    expect(err.exitCode).toBe(130)
    expect(err.name).toBe('UserCancelledError')
  })
})
