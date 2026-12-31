import fs from 'node:fs'
import path from 'node:path'
import { CliError } from './errors.js'
import { defaultProcessRunner, type ProcessRunner } from './runner.js'

const PACKAGE_FILE = 'package.json'

function stripJsonCommentsAndTrailingCommas(content: string): string {
  // Remove /* ... */ and // ... comments outside strings, then trailing commas
  let result = ''
  let inString = false
  let escaped = false

  for (let i = 0; i < content.length; i++) {
    const char = content[i]
    const next = content[i + 1]

    if (inString) {
      result += char
      if (escaped) {
        escaped = false
      } else if (char === '\\') {
        escaped = true
      } else if (char === '"') {
        inString = false
      }
      continue
    }

    if (char === '"') {
      inString = true
      result += char
      continue
    }

    if (char === '/' && next === '/') {
      i += 2
      while (i < content.length && content[i] !== '\n') {
        i++
      }
      if (i < content.length) {
        result += '\n'
      }
      continue
    }

    if (char === '/' && next === '*') {
      i += 2
      while (i < content.length && !(content[i] === '*' && content[i + 1] === '/')) {
        i++
      }
      i++
      continue
    }

    result += char
  }

  return result.replace(/,\s*([}\]])/g, '$1')
}

export function resolveOutDir(projectDir: string): string {
  const tsconfigPath = path.join(projectDir, 'tsconfig.json')
  if (!fs.existsSync(tsconfigPath)) {
    return 'dist'
  }

  const raw = fs.readFileSync(tsconfigPath, 'utf8')
  try {
    const parsed = JSON.parse(stripJsonCommentsAndTrailingCommas(raw)) as {
      compilerOptions?: { outDir?: string }
    }
    return parsed.compilerOptions?.outDir || 'dist'
  } catch (error) {
    throw new CliError(
      `Invalid tsconfig.json at ${tsconfigPath}: ${error instanceof Error ? error.message : String(error)}`,
      1,
      { cause: error },
    )
  }
}

export function cleanTargetDir(projectDir: string, cleanFolder?: string): void {
  if (!cleanFolder) {
    return
  }

  const folderToRemove = cleanFolder === 'outDirConfig' ? resolveOutDir(projectDir) : cleanFolder

  const targetPath = path.resolve(projectDir, folderToRemove)
  fs.rmSync(targetPath, { recursive: true, force: true })
}

function listSubdirectories(dir: string): string[] {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b))
    .map((name) => path.join(dir, name))
}

/**
 * Discovers component directories supporting all azde-scripts v2 layouts:
 * 1. <source>/package.json
 * 2. <source>/<name>/package.json
 * 3. <source>/<name>/<version>/package.json
 */
export function discoverComponentDirs(sourceDir: string): string[] {
  if (!fs.existsSync(sourceDir) || !fs.statSync(sourceDir).isDirectory()) {
    return []
  }

  if (fs.existsSync(path.join(sourceDir, PACKAGE_FILE))) {
    return [sourceDir]
  }

  const discovered: string[] = []
  for (const childDir of listSubdirectories(sourceDir)) {
    if (fs.existsSync(path.join(childDir, PACKAGE_FILE))) {
      discovered.push(childDir)
      continue
    }

    for (const versionDir of listSubdirectories(childDir)) {
      if (fs.existsSync(path.join(versionDir, PACKAGE_FILE))) {
        discovered.push(versionDir)
      }
    }
  }

  return discovered
}

export interface RunComponentOptions {
  cwd?: string
  cleanFolder?: string
  logger?: (message: string) => void
}

export function runForComponent(
  source: string,
  operation: (dir: string) => void,
  options: RunComponentOptions = {},
): string[] {
  const baseCwd = options.cwd ?? process.cwd()
  const resolvedSource = path.resolve(baseCwd, source)
  const componentDirs = discoverComponentDirs(resolvedSource)
  const log = options.logger ?? console.log

  for (const dir of componentDirs) {
    log(`The base folder is ${dir}`)
    cleanTargetDir(dir, options.cleanFolder)
    operation(dir)
  }

  return componentDirs
}

export function hasNpmScript(projectDir: string, scriptName: string): boolean {
  const pkgPath = path.join(projectDir, PACKAGE_FILE)
  if (!fs.existsSync(pkgPath)) {
    return false
  }
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {
      scripts?: Record<string, string>
    }
    return Boolean(pkg.scripts && typeof pkg.scripts[scriptName] === 'string')
  } catch {
    return false
  }
}

export function runNpmForComponent(
  source: string,
  npmArgs: string[],
  options: RunComponentOptions & { runner?: ProcessRunner } = {},
): string[] {
  const runner = options.runner ?? defaultProcessRunner
  return runForComponent(source, (dir) => runner.execNpm(npmArgs, dir), options)
}
