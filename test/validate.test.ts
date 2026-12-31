import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { runCli } from '../src/cli.js'
import { validateExtension } from '../src/core/validator.js'
import { runGenerator } from '../src/scaffolder/index.js'

function writeJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8')
}

describe('extension validator and `validate` CLI command', () => {
  let tmpDir: string

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'azde-validate-'))
  })

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  })

  it('reports error when vss-extension.json is missing or invalid JSON', () => {
    const missing = validateExtension(tmpDir)
    expect(missing.ok).toBe(false)
    expect(missing.issues[0]?.message).toContain('not found')

    fs.writeFileSync(path.join(tmpDir, 'vss-extension.json'), '{ bad json', 'utf8')
    const invalid = validateExtension(tmpDir)
    expect(invalid.ok).toBe(false)
    expect(invalid.issues[0]?.message).toContain('Invalid JSON')
  })

  it('validates a freshly scaffolded extension with zero errors (only dist warnings before build)', async () => {
    const ext = await runGenerator('extension', {
      cwd: tmpDir,
      id: 'valid-ext',
      publisher: 'acme',
      yes: true,
      skipInstall: true,
    })
    await runGenerator('task', {
      cwd: ext.targetDir,
      id: 'valid-task',
      yes: true,
      skipInstall: true,
    })

    const beforeBuild = validateExtension(ext.targetDir)
    expect(beforeBuild.ok).toBe(true)
    expect(
      beforeBuild.issues.some((i) => i.severity === 'warning' && i.message.includes('dist')),
    ).toBe(true)

    // Strict mode fails when dist warning exists
    const logs: string[] = []
    const errors: string[] = []
    const strictCode = await runCli(
      ['node', 'azde-scripts', 'validate', ext.targetDir, '--strict'],
      {
        logger: (m) => logs.push(m),
        errorLogger: (m) => errors.push(m),
      },
    )
    expect(strictCode).toBe(1)

    // Create dist folder -> 0 errors and 0 warnings
    fs.mkdirSync(path.join(ext.targetDir, 'tasks', 'valid-task', 'dist'), { recursive: true })
    const afterBuild = validateExtension(ext.targetDir)
    expect(afterBuild.ok).toBe(true)
    expect(afterBuild.issues).toEqual([])

    const okCode = await runCli(['node', 'azde-scripts', 'validate', ext.targetDir, '--strict'], {
      logger: (m) => logs.push(m),
      errorLogger: (m) => errors.push(m),
    })
    expect(okCode).toBe(0)
  })

  it('detects missing assets, backslashes, duplicate UUIDs, and deprecated Node handlers', () => {
    const dupId = crypto.randomUUID()
    writeJson(path.join(tmpDir, 'vss-extension.json'), {
      manifestVersion: 1,
      name: 'Broken Ext',
      publisher: 'acme',
      version: '1.0.0',
      icons: { default: 'static/images/missing.png' },
      files: [{ path: 'tasks\\t1\\dist' }],
    })

    writeJson(path.join(tmpDir, 'tasks', 't1', 'task.json'), {
      id: dupId,
      name: 't1',
      execution: { Node10: { target: 'index.js' } },
    })

    writeJson(path.join(tmpDir, 'gates', 'g1', 'task.json'), {
      id: dupId,
      name: 'g1',
      execution: { Node20_1: { target: 'index.js' } },
    })

    const report = validateExtension(tmpDir)
    expect(report.ok).toBe(false)

    const messages = report.issues.map((i) => i.message).join('\n')
    expect(messages).toContain('missing.png')
    expect(messages).toContain('backslashes')
    expect(messages).toContain('Duplicate task/gate UUID')
    expect(messages).toContain('Deprecated Azure Pipelines execution handler "Node10"')
    expect(messages).toContain('consider adding "Node24"')
  })
})
