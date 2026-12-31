import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ProcessRunner } from '../src/core/runner.js'
import { runGenerator } from '../src/scaffolder/index.js'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47])

describe('scaffolder end-to-end generation', () => {
  let tmpDir: string

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'azde-scaffold-e2e-'))
  })

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  })

  it('scaffolds an extension and all 4 component types with centralized Jest, static/images, and tests/ separation', async () => {
    const execNpm = vi.fn()
    const runner: ProcessRunner = { execNpm }

    // 1. Extension
    const extResult = await runGenerator('extension', {
      cwd: tmpDir,
      id: 'demo-ext',
      name: 'Demo Extension',
      description: 'An Azure DevOps extension',
      publisher: 'acme',
      yes: true,
      skipInstall: true,
      runner,
    })

    const extDir = extResult.targetDir
    expect(fs.existsSync(path.join(extDir, '.gitignore'))).toBe(true)
    expect(fs.existsSync(path.join(extDir, '_gitignore'))).toBe(false)
    expect(fs.existsSync(path.join(extDir, 'eslint.config.mjs'))).toBe(true)
    expect(fs.existsSync(path.join(extDir, 'images'))).toBe(false)
    expect(fs.existsSync(path.join(extDir, 'static', 'license.md'))).toBe(true)
    expect(fs.existsSync(path.join(extDir, 'static', 'apache-v2.0.md'))).toBe(false)
    expect(fs.readFileSync(path.join(extDir, 'LICENSE'), 'utf8')).toContain('MIT License')
    expect(fs.readFileSync(path.join(extDir, 'LICENSE'), 'utf8')).toContain('Copyright (c) acme')

    const rootPkg = JSON.parse(fs.readFileSync(path.join(extDir, 'package.json'), 'utf8')) as {
      devDependencies: Record<string, string>
    }
    expect(rootPkg.devDependencies['jest-when']).toBeUndefined()

    // Verify gitignore tracks .vscode/launch.json and ignores generated artifacts
    const gitignore = fs.readFileSync(path.join(extDir, '.gitignore'), 'utf8')
    expect(gitignore).toContain('!.vscode/launch.json')
    expect(gitignore).toContain('*.vsix')
    expect(gitignore).toContain('.taskkey')
    expect(gitignore).toContain('junit.xml')
    expect(gitignore).toContain('test-report.xml')

    // Verify azure-pipelines.yml SonarQube configuration
    const pipelineYml = fs.readFileSync(path.join(extDir, 'azure-pipelines.yml'), 'utf8')
    expect(pipelineYml).toContain('cliProjectKey: "$(Build.DefinitionName)"')
    expect(pipelineYml).toContain('cliProjectName: "$(Build.DefinitionName)"')
    expect(pipelineYml).not.toContain('sonar.branch.name')
    expect(pipelineYml).toContain('sonar.javascript.lcov.reportPaths=coverage/lcov.info')
    expect(pipelineYml).toContain('sonar.testExecutionReportPaths=coverage/sonar-report.xml')

    // Verify binary PNG copied intact inside static/images/ without EJS corruption
    const logoBytes = fs.readFileSync(path.join(extDir, 'static', 'images', 'logo.png'))
    expect(logoBytes.subarray(0, 4).equals(PNG_MAGIC)).toBe(true)
    expect(fs.existsSync(path.join(extDir, 'static', 'images', 'screen1.png'))).toBe(true)

    // 2. Task
    await runGenerator('task', {
      cwd: extDir,
      id: 'hello-task',
      name: 'Hello Task',
      description: 'Says hello',
      author: 'Acme Team',
      yes: true,
      skipInstall: true,
      runner,
    })

    const taskDir = path.join(extDir, 'tasks', 'hello-task')
    const taskJson = JSON.parse(fs.readFileSync(path.join(taskDir, 'task.json'), 'utf8')) as {
      id: string
      execution: Record<string, unknown>
    }
    expect(taskJson.id).toMatch(UUID_REGEX)
    expect(Object.keys(taskJson.execution)).toEqual(['Node20_1', 'Node24'])

    // No local devDependencies or jest.config.js in task; tests separated into tests/
    const taskPkg = JSON.parse(fs.readFileSync(path.join(taskDir, 'package.json'), 'utf8')) as {
      dependencies: Record<string, string>
      devDependencies?: Record<string, string>
    }
    expect(taskPkg.dependencies['azure-pipelines-task-lib']).toMatch(/^\^5\./)
    expect(taskPkg.devDependencies).toBeUndefined()
    expect(fs.existsSync(path.join(taskDir, 'jest.config.js'))).toBe(false)
    expect(fs.existsSync(path.join(taskDir, 'tests', 'index.spec.ts'))).toBe(true)
    expect(fs.existsSync(path.join(taskDir, 'src', 'index.spec.ts'))).toBe(false)

    // 3. Gate
    await runGenerator('gate', {
      cwd: extDir,
      id: 'approval-gate',
      name: 'Approval Gate',
      description: 'Checks approval',
      author: 'Acme Team',
      yes: true,
    })
    const gateJson = JSON.parse(
      fs.readFileSync(path.join(extDir, 'gates', 'approval-gate', 'task.json'), 'utf8'),
    ) as { id: string }
    expect(gateJson.id).toMatch(UUID_REGEX)

    // 4. Decorator
    await runGenerator('decorator', {
      cwd: extDir,
      id: 'audit-decorator',
      yes: true,
    })
    expect(fs.existsSync(path.join(extDir, 'decorators', 'audit-decorator.yml'))).toBe(true)

    // 5. Two Website Hubs
    await runGenerator('website', {
      cwd: extDir,
      id: 'hub-main',
      yes: true,
      skipInstall: true,
      runner,
    })
    await runGenerator('website', {
      cwd: extDir,
      id: 'hub-settings',
      yes: true,
      skipInstall: true,
      runner,
    })

    const webDir = path.join(extDir, 'websites')
    const webPkg = JSON.parse(fs.readFileSync(path.join(webDir, 'package.json'), 'utf8')) as {
      dependencies: Record<string, string>
      devDependencies: Record<string, string>
    }
    expect(webPkg.dependencies['azure-devops-extension-api']).toBeUndefined()
    expect(webPkg.devDependencies['node-sass']).toBeUndefined()
    expect(webPkg.devDependencies['jest']).toBeUndefined()
    expect(webPkg.devDependencies['jest-junit']).toBeUndefined()
    expect(webPkg.devDependencies['terser-webpack-plugin']).toBeUndefined()
    expect(webPkg.devDependencies['sass']).toBeDefined()
    expect(webPkg.devDependencies['@testing-library/jest-dom']).toBe('~6.9.1')
    expect(webPkg.devDependencies['webpack-dev-server']).toBeDefined()
    expect(fs.existsSync(path.join(webDir, 'jest.config.js'))).toBe(false)
    expect(fs.existsSync(path.join(webDir, 'src', 'hub-main', 'hub-main.tsx'))).toBe(true)
    expect(fs.existsSync(path.join(webDir, 'tests', 'hub-main.spec.tsx'))).toBe(true)
    expect(fs.existsSync(path.join(webDir, 'src', 'hub-settings', 'hub-settings.tsx'))).toBe(true)
    expect(fs.existsSync(path.join(webDir, 'tests', 'hub-settings.spec.tsx'))).toBe(true)

    // 6. Verify vss-extension.json has unified static/ and ALL files/contributions with POSIX paths
    const manifest = JSON.parse(
      fs.readFileSync(path.join(extDir, 'vss-extension.json'), 'utf8'),
    ) as {
      id: string
      publisher: string
      icons: { default: string }
      screenshots: Array<{ path: string }>
      files: Array<{ path: string }>
      contributions: Array<{ id: string }>
    }

    expect(manifest.id).toBe('demo-ext')
    expect(manifest.publisher).toBe('acme')
    expect(manifest.icons.default).toBe('static/images/logo.png')
    expect(manifest.screenshots[0]?.path).toBe('static/images/screen1.png')
    expect(manifest.files.map((f) => f.path)).toEqual([
      'static',
      'tasks/hello-task/dist',
      'gates/approval-gate',
      'decorators/audit-decorator.yml',
      'websites/dist',
    ])
    expect(manifest.contributions.map((c) => c.id)).toEqual([
      'hello-task',
      'approval-gate',
      'audit-decorator',
      'hub-main',
      'hub-settings',
    ])
  })
})
