import fs from 'node:fs'
import path from 'node:path'
import { defaultProcessRunner, type ProcessRunner } from './runner.js'
import { resolveOutDir } from './workspace.js'

const TASK_PACKAGE_ASSETS = ['icon.png', 'task.json', 'package.json', 'files'] as const

function copyIfExists(baseDir: string, outDir: string, entryName: string): void {
  const source = path.join(baseDir, entryName)
  if (!fs.existsSync(source)) {
    return
  }

  const destination = path.join(baseDir, outDir, entryName)
  fs.mkdirSync(path.dirname(destination), { recursive: true })
  fs.cpSync(source, destination, { recursive: true, force: true })
}

export function packageTaskDir(
  baseDir: string,
  runner: ProcessRunner = defaultProcessRunner,
  npmArgs: string[] = ['install', '--omit=dev', '--no-package-lock', '--no-audit', '--no-fund'],
): void {
  const outDir = resolveOutDir(baseDir)
  const packageDir = path.resolve(baseDir, outDir)
  fs.mkdirSync(packageDir, { recursive: true })

  for (const asset of TASK_PACKAGE_ASSETS) {
    copyIfExists(baseDir, outDir, asset)
  }

  runner.execNpm(npmArgs, packageDir)
}
