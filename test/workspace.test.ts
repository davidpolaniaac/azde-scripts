import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CliError } from '../src/core/errors.js'
import { packageTaskDir } from '../src/core/packager.js'
import type { ProcessRunner } from '../src/core/runner.js'
import {
  cleanTargetDir,
  discoverComponentDirs,
  resolveOutDir,
  runNpmForComponent,
} from '../src/core/workspace.js'

function writeJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8')
}

describe('workspace and packager core', () => {
  let tmpDir: string

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'azde-workspace-'))
  })

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  })

  it('discovers direct, nested, and multi-version component layouts deterministically', () => {
    // Layout 1: websites/package.json
    const webDir = path.join(tmpDir, 'websites')
    writeJson(path.join(webDir, 'package.json'), { name: 'websites' })

    // Layout 2 & 3 under tasks/
    const tasksDir = path.join(tmpDir, 'tasks')
    const singleTask = path.join(tasksDir, 'alpha-task')
    const multiV1 = path.join(tasksDir, 'beta-task', 'v1')
    const multiV2 = path.join(tasksDir, 'beta-task', 'v2')
    writeJson(path.join(singleTask, 'package.json'), { name: 'alpha' })
    writeJson(path.join(multiV1, 'package.json'), { name: 'beta-v1' })
    writeJson(path.join(multiV2, 'package.json'), { name: 'beta-v2' })
    // Non-directory file inside tasks/ should be ignored
    fs.writeFileSync(path.join(tasksDir, 'README.md'), 'ignore me', 'utf8')

    expect(discoverComponentDirs(webDir)).toEqual([webDir])
    expect(discoverComponentDirs(tasksDir)).toEqual([singleTask, multiV1, multiV2])
    expect(discoverComponentDirs(path.join(tmpDir, 'does-not-exist'))).toEqual([])
  })

  it('resolves outDir from tsconfig.json including JSONC comments and trailing commas', () => {
    const projectDir = path.join(tmpDir, 'task-a')
    fs.mkdirSync(projectDir, { recursive: true })
    fs.writeFileSync(
      path.join(projectDir, 'tsconfig.json'),
      `{
        // line comment
        "compilerOptions": {
          /* block comment */
          "outDir": "build/out",
        },
      }`,
      'utf8',
    )

    expect(resolveOutDir(projectDir)).toBe('build/out')
  })

  it('falls back to dist when tsconfig.json is absent and throws CliError on malformed JSON', () => {
    const emptyDir = path.join(tmpDir, 'empty')
    fs.mkdirSync(emptyDir, { recursive: true })
    expect(resolveOutDir(emptyDir)).toBe('dist')

    const brokenDir = path.join(tmpDir, 'broken')
    fs.mkdirSync(brokenDir, { recursive: true })
    fs.writeFileSync(path.join(brokenDir, 'tsconfig.json'), '{ invalid json', 'utf8')
    expect(() => resolveOutDir(brokenDir)).toThrow(CliError)
  })

  it('cleans outDirConfig or explicit folder safely using native fs.rmSync', () => {
    const taskDir = path.join(tmpDir, 'my-task')
    writeJson(path.join(taskDir, 'tsconfig.json'), { compilerOptions: { outDir: 'compiled' } })
    const compiledFile = path.join(taskDir, 'compiled', 'index.js')
    fs.mkdirSync(path.dirname(compiledFile), { recursive: true })
    fs.writeFileSync(compiledFile, 'console.log(1)', 'utf8')

    cleanTargetDir(taskDir, 'outDirConfig')
    expect(fs.existsSync(path.join(taskDir, 'compiled'))).toBe(false)

    const cacheDir = path.join(taskDir, 'custom-cache')
    fs.mkdirSync(cacheDir, { recursive: true })
    cleanTargetDir(taskDir, 'custom-cache')
    expect(fs.existsSync(cacheDir)).toBe(false)
  })

  it('runs npm command for all discovered components using injected runner', () => {
    const taskDir = path.join(tmpDir, 'tasks', 't1')
    writeJson(path.join(taskDir, 'package.json'), { name: 't1' })
    writeJson(path.join(taskDir, 'tsconfig.json'), { compilerOptions: { outDir: 'dist' } })
    fs.mkdirSync(path.join(taskDir, 'dist'), { recursive: true })

    const execNpm = vi.fn()
    const runner: ProcessRunner = { execNpm }

    const processed = runNpmForComponent('tasks', ['run', 'build'], {
      cwd: tmpDir,
      cleanFolder: 'outDirConfig',
      runner,
      logger: () => {},
    })

    expect(processed).toEqual([taskDir])
    expect(fs.existsSync(path.join(taskDir, 'dist'))).toBe(false)
    expect(execNpm).toHaveBeenCalledWith(['run', 'build'], taskDir)
  })

  it('packages task assets into outDir and installs with --omit=dev', () => {
    const taskDir = path.join(tmpDir, 'tasks', 'sample')
    writeJson(path.join(taskDir, 'tsconfig.json'), { compilerOptions: { outDir: 'dist' } })
    writeJson(path.join(taskDir, 'package.json'), { name: 'sample' })
    writeJson(path.join(taskDir, 'task.json'), { name: 'sample' })
    fs.writeFileSync(path.join(taskDir, 'icon.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]))
    fs.mkdirSync(path.join(taskDir, 'files'), { recursive: true })
    fs.writeFileSync(path.join(taskDir, 'files', 'extra.txt'), 'hello', 'utf8')

    const execNpm = vi.fn()
    packageTaskDir(taskDir, { execNpm })

    const outDir = path.join(taskDir, 'dist')
    expect(fs.existsSync(path.join(outDir, 'icon.png'))).toBe(true)
    expect(fs.existsSync(path.join(outDir, 'task.json'))).toBe(true)
    expect(fs.existsSync(path.join(outDir, 'package.json'))).toBe(true)
    expect(fs.readFileSync(path.join(outDir, 'files', 'extra.txt'), 'utf8')).toBe('hello')
    expect(execNpm).toHaveBeenCalledWith(
      ['install', '--omit=dev', '--no-package-lock', '--no-audit', '--no-fund'],
      outDir,
    )
  })
})
