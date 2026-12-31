export { createProgram, runCli } from './cli.js'
export type { CliDeps } from './commands/types.js'
export { CliError, UserCancelledError } from './core/errors.js'
export { packageTaskDir } from './core/packager.js'
export {
  defaultProcessRunner,
  NodeProcessRunner,
  parseCommandArgs,
  type ProcessRunner,
} from './core/runner.js'
export {
  cleanTargetDir,
  discoverComponentDirs,
  hasNpmScript,
  resolveOutDir,
  runForComponent,
  runNpmForComponent,
  type RunComponentOptions,
} from './core/workspace.js'
export {
  validateExtension,
  type ValidationIssue,
  type ValidationReport,
  type ValidationSeverity,
} from './core/validator.js'
export * from './scaffolder/index.js'
