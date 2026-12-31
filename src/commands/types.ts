import type { ProcessRunner } from '../core/runner.js'

export interface CliDeps {
  cwd?: string
  runner?: ProcessRunner
  logger?: (message: string) => void
  errorLogger?: (message: string) => void
}
