import path from 'node:path'
import { Command } from 'commander'
import { CliError } from '../core/errors.js'
import { validateExtension } from '../core/validator.js'
import type { CliDeps } from './types.js'

interface ValidateOptions {
  strict?: boolean
}

export function createValidateCommand(deps: CliDeps): Command {
  return new Command('validate')
    .description(
      'Validate vss-extension.json, referenced files, task/gate UUIDs, and Azure Pipelines Node handlers.',
    )
    .argument('[dir]', 'extension root directory (defaults to current working directory)')
    .option('--strict', 'treat warnings as errors')
    .addHelpText(
      'after',
      '\nExamples:\n  $ azde-scripts validate\n  $ azde-scripts validate ./my-extension --strict\n',
    )
    .action((dir: string | undefined, opts: ValidateOptions) => {
      const log = deps.logger ?? console.log
      const baseCwd = deps.cwd ?? process.cwd()
      const targetDir = dir ? path.resolve(baseCwd, dir) : baseCwd

      const report = validateExtension(targetDir)
      const errors = report.issues.filter((i) => i.severity === 'error')
      const warnings = report.issues.filter((i) => i.severity === 'warning')

      for (const issue of report.issues) {
        const prefix = issue.severity === 'error' ? '[ERROR]' : '[WARN]'
        log(`${prefix} ${issue.file}: ${issue.message}`)
      }

      if (errors.length === 0 && warnings.length === 0) {
        log('Validation passed: no errors or warnings found.')
        return
      }

      if (errors.length > 0) {
        throw new CliError(
          `Validation failed with ${errors.length} error(s) and ${warnings.length} warning(s).`,
        )
      }

      if (opts.strict) {
        throw new CliError(`Validation failed in strict mode with ${warnings.length} warning(s).`)
      }

      log(`Validation passed with ${warnings.length} warning(s).`)
    })
}
