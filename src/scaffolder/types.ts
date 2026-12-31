import type { ProcessRunner } from '../core/runner.js'

export const GENERATOR_TYPES = ['extension', 'task', 'gate', 'decorator', 'website'] as const

export type GeneratorType = (typeof GENERATOR_TYPES)[number]

export interface ScaffoldCommonOptions {
  cwd?: string
  force?: boolean
  yes?: boolean
  skipInstall?: boolean
  runner?: ProcessRunner
  id?: string
  name?: string
  description?: string
  publisher?: string
  author?: string
}

export interface ScaffoldResult {
  type: GeneratorType
  targetDir: string
  createdFiles: string[]
  skippedFiles: string[]
}
