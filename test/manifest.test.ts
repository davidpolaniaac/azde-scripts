import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { toPosixPath, updateExtensionManifest } from '../src/scaffolder/manifest.js'

describe('vss-extension.json manifest updater', () => {
  let tmpDir: string
  let manifestPath: string

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'azde-manifest-'))
    manifestPath = path.join(tmpDir, 'vss-extension.json')
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          manifestVersion: 1,
          files: [
            { path: 'images', addressable: true },
            { path: 'static', addressable: true },
          ],
          contributions: [],
        },
        null,
        2,
      ),
      'utf8',
    )
  })

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  })

  it('normalizes Windows backslashes to POSIX forward slashes', () => {
    expect(toPosixPath('tasks\\my-task\\dist')).toBe('tasks/my-task/dist')

    const updated = updateExtensionManifest(manifestPath, {
      file: { path: 'tasks\\my-task\\dist' },
      contribution: {
        id: 'my-task',
        type: 'ms.vss-distributed-task.task',
        targets: ['ms.vss-distributed-task.tasks'],
        properties: { name: 'tasks\\my-task\\dist' },
      },
    })

    expect(updated.files).toContainEqual({ path: 'tasks/my-task/dist' })
    expect(updated.contributions?.[0]?.properties.name).toBe('tasks/my-task/dist')
  })

  it('preserves existing files when adding multiple website hubs (regression fix)', () => {
    updateExtensionManifest(manifestPath, {
      file: { path: 'websites/dist', addressable: true },
      contribution: {
        id: 'hub-one',
        type: 'ms.vss-web.hub',
        targets: ['ms.vss-code-web.code-hub-group'],
        properties: { name: 'My Hub', uri: 'websites/dist/hub-one/hub-one.html' },
      },
    })

    const afterSecond = updateExtensionManifest(manifestPath, {
      file: { path: 'websites/dist', addressable: true },
      contribution: {
        id: 'hub-two',
        type: 'ms.vss-web.hub',
        targets: ['ms.vss-code-web.code-hub-group'],
        properties: { name: 'My Hub', uri: 'websites/dist/hub-two/hub-two.html' },
      },
    })

    // Must preserve images and static AND not duplicate websites/dist
    expect(afterSecond.files).toEqual([
      { path: 'images', addressable: true },
      { path: 'static', addressable: true },
      { path: 'websites/dist', addressable: true },
    ])
    expect(afterSecond.contributions?.map((c) => c.id)).toEqual(['hub-one', 'hub-two'])
  })

  it('warns when vss-extension.json does not exist yet and supports force overwrite', () => {
    const warnings: string[] = []
    const freshManifest = path.join(tmpDir, 'nested', 'vss-extension.json')
    updateExtensionManifest(
      freshManifest,
      {
        file: { path: 'tasks/a/dist' },
        contribution: {
          id: 'task-a',
          type: 'ms.vss-distributed-task.task',
          targets: ['ms.vss-distributed-task.tasks'],
          properties: { name: 'tasks/a/dist' },
        },
      },
      { warn: (msg) => warnings.push(msg) },
    )
    expect(warnings.length).toBe(1)
    expect(warnings[0]).toContain('was not found')

    const overwritten = updateExtensionManifest(
      freshManifest,
      {
        file: { path: 'tasks/a/dist', addressable: true },
        contribution: {
          id: 'task-a',
          type: 'ms.vss-distributed-task.task',
          targets: ['ms.vss-distributed-task.tasks'],
          properties: { name: 'tasks/a/v2/dist' },
        },
      },
      { force: true },
    )
    expect(overwritten.files?.[0]?.addressable).toBe(true)
    expect(overwritten.contributions?.[0]?.properties.name).toBe('tasks/a/v2/dist')
  })
})
