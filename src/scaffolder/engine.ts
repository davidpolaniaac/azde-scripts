import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ejs from 'ejs'
import { CliError } from '../core/errors.js'

const BINARY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.ico',
  '.webp',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
  '.zip',
  '.vsix',
])

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export function getTemplatesRoot(): string {
  // Works from both src/scaffolder/engine.ts (vitest) and lib/scaffolder/engine.js (compiled)
  const candidate = path.resolve(__dirname, '..', '..', 'templates')
  if (!fs.existsSync(candidate)) {
    throw new CliError(`Templates directory not found at ${candidate}`)
  }
  return candidate
}

function isBinaryFile(filePath: string): boolean {
  return BINARY_EXTENSIONS.has(path.extname(filePath).toLowerCase())
}

export interface CopyOptions {
  force?: boolean
  render?: boolean
  rename?: (relativePath: string) => string
}

export interface CopyStats {
  createdFiles: string[]
  skippedFiles: string[]
}

export function copyTemplateFile(
  templateRelativePath: string,
  destinationPath: string,
  data: Record<string, unknown> = {},
  options: CopyOptions = {},
): { created: boolean } {
  const sourcePath = path.join(getTemplatesRoot(), templateRelativePath)
  if (!fs.existsSync(sourcePath)) {
    throw new CliError(`Template file not found: ${sourcePath}`)
  }

  if (fs.existsSync(destinationPath) && !options.force) {
    return { created: false }
  }

  fs.mkdirSync(path.dirname(destinationPath), { recursive: true })

  const shouldRender = options.render !== false && !isBinaryFile(sourcePath)
  if (shouldRender) {
    const templateContent = fs.readFileSync(sourcePath, 'utf8')
    const rendered = ejs.render(templateContent, data)
    fs.writeFileSync(destinationPath, rendered, 'utf8')
  } else {
    fs.copyFileSync(sourcePath, destinationPath)
  }

  return { created: true }
}

function walkFiles(baseDir: string, currentDir = baseDir): string[] {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true })
  const results: string[] = []

  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name)
    if (entry.isDirectory()) {
      results.push(...walkFiles(baseDir, fullPath))
    } else if (entry.isFile()) {
      results.push(path.relative(baseDir, fullPath))
    }
  }

  return results.sort((a, b) => a.localeCompare(b))
}

export function copyTemplateDir(
  templateSubdir: string,
  destinationDir: string,
  data: Record<string, unknown> = {},
  options: CopyOptions = {},
): CopyStats {
  const templateDir = path.join(getTemplatesRoot(), templateSubdir)
  if (!fs.existsSync(templateDir)) {
    throw new CliError(`Template directory not found: ${templateDir}`)
  }

  const files = walkFiles(templateDir)
  const createdFiles: string[] = []
  const skippedFiles: string[] = []

  for (const relativePath of files) {
    const mappedRelative = options.rename ? options.rename(relativePath) : relativePath
    const destPath = path.join(destinationDir, mappedRelative)
    const { created } = copyTemplateFile(
      path.join(templateSubdir, relativePath),
      destPath,
      data,
      options,
    )

    if (created) {
      createdFiles.push(destPath)
    } else {
      skippedFiles.push(destPath)
    }
  }

  return { createdFiles, skippedFiles }
}
