import fs from 'node:fs'
import path from 'node:path'

export type ValidationSeverity = 'error' | 'warning'

export interface ValidationIssue {
  severity: ValidationSeverity
  file: string
  message: string
}

export interface ValidationReport {
  ok: boolean
  issues: ValidationIssue[]
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const DEPRECATED_NODE_HANDLERS = new Set(['Node', 'Node6', 'Node10', 'Node16', 'Node20'])

interface VssManifest {
  manifestVersion?: unknown
  id?: unknown
  name?: unknown
  publisher?: unknown
  version?: unknown
  icons?: { default?: string }
  screenshots?: Array<{ path?: string }>
  content?: {
    details?: { path?: string }
    license?: { path?: string }
  }
  files?: Array<{ path?: string }>
}

interface TaskManifest {
  id?: unknown
  name?: unknown
  execution?: Record<string, unknown>
}

function findTaskJsonFiles(rootDir: string, folderName: string): string[] {
  const baseDir = path.join(rootDir, folderName)
  if (!fs.existsSync(baseDir) || !fs.statSync(baseDir).isDirectory()) {
    return []
  }

  const found: string[] = []
  const stack: Array<{ dir: string; depth: number }> = [{ dir: baseDir, depth: 0 }]

  while (stack.length > 0) {
    const current = stack.pop()!
    const entries = fs.readdirSync(current.dir, { withFileTypes: true })
    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'coverage') {
        continue
      }
      const fullPath = path.join(current.dir, entry.name)
      if (entry.isFile() && entry.name === 'task.json') {
        found.push(fullPath)
      } else if (entry.isDirectory() && current.depth < 2) {
        stack.push({ dir: fullPath, depth: current.depth + 1 })
      }
    }
  }

  return found.sort((a, b) => a.localeCompare(b))
}

function checkReferencedPath(
  rootDir: string,
  refPath: string | undefined,
  label: string,
  issues: ValidationIssue[],
  warnIfDist = false,
): void {
  if (!refPath) {
    return
  }
  if (refPath.includes('\\')) {
    issues.push({
      severity: 'warning',
      file: 'vss-extension.json',
      message: `${label} "${refPath}" uses backslashes; prefer POSIX forward slashes (/).`,
    })
  }
  const resolved = path.resolve(rootDir, refPath)
  if (!fs.existsSync(resolved)) {
    const isBuildOutput = warnIfDist && (refPath === 'dist' || refPath.endsWith('/dist'))
    issues.push({
      severity: isBuildOutput ? 'warning' : 'error',
      file: 'vss-extension.json',
      message: isBuildOutput
        ? `Build output path "${refPath}" does not exist yet (run build before packaging).`
        : `Referenced ${label} "${refPath}" does not exist.`,
    })
  }
}

export function validateExtension(rootDir: string): ValidationReport {
  const issues: ValidationIssue[] = []
  const manifestPath = path.join(rootDir, 'vss-extension.json')

  if (!fs.existsSync(manifestPath)) {
    issues.push({
      severity: 'error',
      file: 'vss-extension.json',
      message: 'Manifest file vss-extension.json was not found.',
    })
    return { ok: false, issues }
  }

  let manifest: VssManifest
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as VssManifest
  } catch (error) {
    issues.push({
      severity: 'error',
      file: 'vss-extension.json',
      message: `Invalid JSON: ${error instanceof Error ? error.message : String(error)}`,
    })
    return { ok: false, issues }
  }

  if (typeof manifest.manifestVersion !== 'number') {
    issues.push({
      severity: 'error',
      file: 'vss-extension.json',
      message: 'Missing or invalid numeric "manifestVersion".',
    })
  }

  if (typeof manifest.id !== 'string' || !manifest.id.trim()) {
    issues.push({
      severity: 'warning',
      file: 'vss-extension.json',
      message: 'Missing top-level "id" field (recommended so tfx works without --overrides-file).',
    })
  }

  for (const field of ['name', 'publisher', 'version'] as const) {
    const val = manifest[field]
    if (typeof val !== 'string' || !val.trim()) {
      issues.push({
        severity: 'error',
        file: 'vss-extension.json',
        message: `Missing required string field "${field}".`,
      })
    }
  }

  checkReferencedPath(rootDir, manifest.icons?.default, 'icon', issues)
  checkReferencedPath(rootDir, manifest.content?.details?.path, 'content.details', issues)
  checkReferencedPath(rootDir, manifest.content?.license?.path, 'content.license', issues)

  for (const screenshot of manifest.screenshots ?? []) {
    checkReferencedPath(rootDir, screenshot.path, 'screenshot', issues)
  }

  for (const fileEntry of manifest.files ?? []) {
    checkReferencedPath(rootDir, fileEntry.path, 'file', issues, true)
  }

  // Validate task.json files under tasks/ and gates/
  const taskFiles = [...findTaskJsonFiles(rootDir, 'tasks'), ...findTaskJsonFiles(rootDir, 'gates')]
  const seenIds = new Map<string, string>()

  for (const taskFile of taskFiles) {
    const relFile = path.relative(rootDir, taskFile).split(path.sep).join('/')
    let taskManifest: TaskManifest
    try {
      taskManifest = JSON.parse(fs.readFileSync(taskFile, 'utf8')) as TaskManifest
    } catch (error) {
      issues.push({
        severity: 'error',
        file: relFile,
        message: `Invalid JSON: ${error instanceof Error ? error.message : String(error)}`,
      })
      continue
    }

    if (typeof taskManifest.id !== 'string' || !UUID_REGEX.test(taskManifest.id)) {
      issues.push({
        severity: 'error',
        file: relFile,
        message: `Task "id" must be a valid UUID (got "${String(taskManifest.id)}").`,
      })
    } else {
      const normalizedId = taskManifest.id.toLowerCase()
      const previousFile = seenIds.get(normalizedId)
      if (previousFile) {
        issues.push({
          severity: 'error',
          file: relFile,
          message: `Duplicate task/gate UUID "${taskManifest.id}" (already used in ${previousFile}).`,
        })
      } else {
        seenIds.set(normalizedId, relFile)
      }
    }

    const handlers = Object.keys(taskManifest.execution ?? {})
    for (const handler of handlers) {
      if (DEPRECATED_NODE_HANDLERS.has(handler)) {
        issues.push({
          severity: 'error',
          file: relFile,
          message: `Deprecated Azure Pipelines execution handler "${handler}". Migrate to "Node20_1" and/or "Node24".`,
        })
      }
    }

    if (handlers.includes('Node20_1') && !handlers.includes('Node24')) {
      issues.push({
        severity: 'warning',
        file: relFile,
        message: 'Task only declares "Node20_1"; consider adding "Node24" for modern agents.',
      })
    }
  }

  const hasErrors = issues.some((issue) => issue.severity === 'error')
  return { ok: !hasErrors, issues }
}
