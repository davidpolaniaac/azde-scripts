import fs from 'node:fs'
import path from 'node:path'

export interface VssFileEntry {
  path: string
  addressable?: boolean
  contentType?: string
}

export interface VssContribution {
  id: string
  type: string
  targets: string[]
  properties: Record<string, unknown>
}

export interface VssExtensionManifest {
  files?: VssFileEntry[]
  contributions?: VssContribution[]
  [key: string]: unknown
}

export function toPosixPath(filePath: string): string {
  return filePath.split(path.sep).join('/').replace(/\\/g, '/')
}

export function updateExtensionManifest(
  manifestPath: string,
  entry: { file?: VssFileEntry; contribution?: VssContribution },
  options: { force?: boolean; warn?: (message: string) => void } = {},
): VssExtensionManifest {
  let manifest: VssExtensionManifest = {}
  if (fs.existsSync(manifestPath)) {
    const raw = fs.readFileSync(manifestPath, 'utf8')
    manifest = JSON.parse(raw) as VssExtensionManifest
  } else {
    const warn = options.warn ?? console.warn
    warn(
      `Warning: ${manifestPath} was not found. Creating a minimal manifest (run this command from the extension root directory to update an existing extension).`,
    )
  }

  if (entry.file) {
    const normalizedFile: VssFileEntry = {
      ...entry.file,
      path: toPosixPath(entry.file.path),
    }

    const files = Array.isArray(manifest.files) ? [...manifest.files] : []
    const existingIndex = files.findIndex((item) => toPosixPath(item.path) === normalizedFile.path)
    if (existingIndex === -1) {
      files.push(normalizedFile)
    } else if (options.force) {
      files[existingIndex] = normalizedFile
    }
    manifest.files = files
  }

  if (entry.contribution) {
    const normalizedProperties: Record<string, unknown> = { ...entry.contribution.properties }
    for (const key of ['name', 'template', 'uri'] as const) {
      const value = normalizedProperties[key]
      if (
        typeof value === 'string' &&
        (key !== 'name' || value.includes('/') || value.includes('\\'))
      ) {
        normalizedProperties[key] = toPosixPath(value)
      }
    }

    const normalizedContribution: VssContribution = {
      ...entry.contribution,
      properties: normalizedProperties,
    }

    const contributions = Array.isArray(manifest.contributions) ? [...manifest.contributions] : []
    const existingIndex = contributions.findIndex((item) => item.id === normalizedContribution.id)
    if (existingIndex === -1) {
      contributions.push(normalizedContribution)
    } else if (options.force) {
      contributions[existingIndex] = normalizedContribution
    }
    manifest.contributions = contributions
  }

  fs.mkdirSync(path.dirname(manifestPath), { recursive: true })
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
  return manifest
}
