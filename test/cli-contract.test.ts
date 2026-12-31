import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createProgram, runCli } from '../src/cli.js'
import type { ProcessRunner } from '../src/core/runner.js'

function writeJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8')
}

describe('CLI v2 -> v3 backward-compatibility contract', () => {
  let tmpDir: string
  let taskDir: string
  let webDir: string

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'azde-cli-contract-'))
    taskDir = path.join(tmpDir, 'tasks', 'hello-task')
    webDir = path.join(tmpDir, 'websites')

    writeJson(path.join(taskDir, 'package.json'), { name: 'hello-task' })
    writeJson(path.join(taskDir, 'tsconfig.json'), { compilerOptions: { outDir: 'dist' } })
    writeJson(path.join(taskDir, 'task.json'), { name: 'hello-task' })
    writeJson(path.join(webDir, 'package.json'), { name: 'websites' })
  })

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  })

  it('exposes only azde-scripts and azde binaries (pola-ext removed in v3)', () => {
    const pkgPath = path.resolve(import.meta.dirname, '..', 'package.json')
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { bin: Record<string, string> }
    expect(Object.keys(pkg.bin)).toEqual(['azde-scripts', 'azde'])
    expect(pkg.bin['pola-ext']).toBeUndefined()
  })

  it('registers all v2 commands plus test and validate commands', () => {
    const program = createProgram()
    const commandNames = program.commands.map((c) => c.name())
    expect(commandNames).toEqual([
      'create',
      'install',
      'build',
      'test',
      'package',
      'validate',
      'hello',
    ])
  })

  it('supports `build` for tasks and websites, and `build tasks -c dist`', async () => {
    const execNpm = vi.fn()
    const runner: ProcessRunner = { execNpm }

    const code1 = await runCli(['node', 'azde-scripts', 'build'], {
      cwd: tmpDir,
      runner,
      logger: () => {},
    })
    expect(code1).toBe(0)
    expect(execNpm).toHaveBeenNthCalledWith(1, ['run', 'build'], taskDir)
    expect(execNpm).toHaveBeenNthCalledWith(2, ['run', 'build'], webDir)

    execNpm.mockClear()
    const customOut = path.join(taskDir, 'custom-out')
    fs.mkdirSync(customOut, { recursive: true })

    const code2 = await runCli(['node', 'azde-scripts', 'build', 'tasks', '-c', 'custom-out'], {
      cwd: tmpDir,
      runner,
      logger: () => {},
    })
    expect(code2).toBe(0)
    expect(fs.existsSync(customOut)).toBe(false)
    expect(execNpm).toHaveBeenCalledTimes(1)
    expect(execNpm).toHaveBeenCalledWith(['run', 'build'], taskDir)

    // --no-clean keeps dist intact
    execNpm.mockClear()
    const distDir = path.join(taskDir, 'dist')
    fs.mkdirSync(distDir, { recursive: true })
    const code3 = await runCli(['node', 'azde-scripts', 'build', 'tasks', '--no-clean'], {
      cwd: tmpDir,
      runner,
      logger: () => {},
    })
    expect(code3).toBe(0)
    expect(fs.existsSync(distDir)).toBe(true)
  })

  it('supports `install`, `install tasks`, and `install tasks -n run -s custom`', async () => {
    const execNpm = vi.fn()
    const runner: ProcessRunner = { execNpm }

    const code1 = await runCli(['node', 'azde-scripts', 'install'], {
      cwd: tmpDir,
      runner,
      logger: () => {},
    })
    expect(code1).toBe(0)
    expect(execNpm).toHaveBeenNthCalledWith(1, ['i'], taskDir)
    expect(execNpm).toHaveBeenNthCalledWith(2, ['i'], webDir)

    execNpm.mockClear()
    const code2 = await runCli(
      ['node', 'azde-scripts', 'install', 'tasks', '-n', 'run', '-s', 'custom'],
      { cwd: tmpDir, runner, logger: () => {} },
    )
    expect(code2).toBe(0)
    expect(execNpm).toHaveBeenCalledWith(['run', 'custom'], taskDir)
  })

  it('supports `package` and `package tasks` with `--omit=dev`', async () => {
    const execNpm = vi.fn()
    const runner: ProcessRunner = { execNpm }

    const code = await runCli(['node', 'azde-scripts', 'package'], {
      cwd: tmpDir,
      runner,
      logger: () => {},
    })
    expect(code).toBe(0)
    expect(execNpm).toHaveBeenCalledWith(
      ['install', '--omit=dev', '--no-package-lock', '--no-audit', '--no-fund'],
      path.join(taskDir, 'dist'),
    )

    execNpm.mockClear()
    const codeComp = await runCli(['node', 'azde-scripts', 'package', 'tasks'], {
      cwd: tmpDir,
      runner,
      logger: () => {},
    })
    expect(codeComp).toBe(0)
    expect(execNpm).toHaveBeenCalledWith(
      ['install', '--omit=dev', '--no-package-lock', '--no-audit', '--no-fund'],
      path.join(taskDir, 'dist'),
    )
  })

  it('supports `test` command for both per-component scripts and unified root Jest', async () => {
    // 1. Unified root Jest (v3 default: components have no local test script)
    writeJson(path.join(tmpDir, 'package.json'), {
      name: 'root-ext',
      scripts: { test: 'jest --coverage' },
    })

    const execNpm = vi.fn()
    const runner: ProcessRunner = { execNpm }

    const rootCode = await runCli(['node', 'azde-scripts', 'test'], {
      cwd: tmpDir,
      runner,
      logger: () => {},
    })
    expect(rootCode).toBe(0)
    expect(execNpm).toHaveBeenCalledTimes(1)
    expect(execNpm).toHaveBeenCalledWith(['test'], tmpDir)

    execNpm.mockClear()
    const filteredCode = await runCli(['node', 'azde-scripts', 'test', 'tasks'], {
      cwd: tmpDir,
      runner,
      logger: () => {},
    })
    expect(filteredCode).toBe(0)
    expect(execNpm).toHaveBeenCalledWith(['test', '--', 'tasks'], tmpDir)

    // 2. Legacy per-component test scripts
    writeJson(path.join(taskDir, 'package.json'), {
      name: 'hello-task',
      scripts: { test: 'jest' },
    })
    writeJson(path.join(webDir, 'package.json'), {
      name: 'websites',
      scripts: { test: 'jest' },
    })

    execNpm.mockClear()
    const localCode = await runCli(['node', 'azde-scripts', 'test'], {
      cwd: tmpDir,
      runner,
      logger: () => {},
    })
    expect(localCode).toBe(0)
    expect(execNpm).toHaveBeenNthCalledWith(1, ['test'], taskDir)
    expect(execNpm).toHaveBeenNthCalledWith(2, ['test'], webDir)
  })

  it('supports `hello [name]` and `hello -n <name>`', async () => {
    const logs: string[] = []
    const code1 = await runCli(['node', 'azde-scripts', 'hello', 'David'], {
      logger: (msg) => logs.push(msg),
    })
    expect(code1).toBe(0)
    expect(logs[0]).toBe('Hello David from here')

    logs.length = 0
    const code2 = await runCli(['node', 'azde-scripts', 'hello', '-n', 'Alice'], {
      logger: (msg) => logs.push(msg),
    })
    expect(code2).toBe(0)
    expect(logs[0]).toBe('Hello Alice from here')
  })

  it('supports `create extension --yes --skip-install` and rejects invalid generator type', async () => {
    const code = await runCli(
      [
        'node',
        'azde-scripts',
        'create',
        'extension',
        '--id',
        'contract-ext',
        '--publisher',
        'acme',
        '--yes',
        '--skip-install',
      ],
      { cwd: tmpDir },
    )
    expect(code).toBe(0)
    expect(fs.existsSync(path.join(tmpDir, 'contract-ext', 'vss-extension.json'))).toBe(true)

    const stderrWrite = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
    const badCode = await runCli(['node', 'azde-scripts', 'create', 'invalid-type'], {
      cwd: tmpDir,
    })
    stderrWrite.mockRestore()
    expect(badCode).not.toBe(0)
  })

  it('returns non-zero exit code and logs cleanly on CliError and unexpected errors', async () => {
    const errors: string[] = []
    const invalidIdCode = await runCli(
      ['node', 'azde-scripts', 'create', 'extension', '--id', 'INVALID ID', '--yes'],
      { cwd: tmpDir, errorLogger: (m) => errors.push(m) },
    )
    expect(invalidIdCode).toBe(1)
    expect(errors[0]).toContain('Invalid extension ID')

    errors.length = 0
    const throwingRunner: ProcessRunner = {
      execNpm: () => {
        throw new Error('boom')
      },
    }
    const unexpectedCode = await runCli(['node', 'azde-scripts', 'build', 'tasks'], {
      cwd: tmpDir,
      runner: throwingRunner,
      logger: () => {},
      errorLogger: (m) => errors.push(m),
    })
    expect(unexpectedCode).toBe(1)
    expect(errors[0]).toContain('Unexpected error: boom')
  })
})
