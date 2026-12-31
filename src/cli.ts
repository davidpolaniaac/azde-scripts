import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Command, CommanderError } from 'commander'
import { createBuildCommand } from './commands/build.js'
import { createCreateCommand } from './commands/create.js'
import { createHelloCommand } from './commands/hello.js'
import { createInstallCommand } from './commands/install.js'
import { createPackageCommand } from './commands/package.js'
import { createTestCommand } from './commands/test.js'
import { createValidateCommand } from './commands/validate.js'
import type { CliDeps } from './commands/types.js'
import { CliError } from './core/errors.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

function readPackageVersion(): string {
  const pkgPath = path.resolve(__dirname, '..', 'package.json')
  if (!fs.existsSync(pkgPath)) {
    return '0.0.0'
  }
  const raw = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version?: string }
  return raw.version ?? '0.0.0'
}

export function createProgram(deps: CliDeps = {}): Command {
  const program = new Command()
    .name('azde-scripts')
    .description('CLI and scaffolder to create, compile, test, and package Azure DevOps extensions')
    .version(readPackageVersion(), '-v, --version', 'output the current version')
    .showHelpAfterError('(add --help for additional information)')
    .showSuggestionAfterError(true)

  program.addCommand(createCreateCommand(deps))
  program.addCommand(createInstallCommand(deps))
  program.addCommand(createBuildCommand(deps))
  program.addCommand(createTestCommand(deps))
  program.addCommand(createPackageCommand(deps))
  program.addCommand(createValidateCommand(deps))
  program.addCommand(createHelloCommand(deps))

  return program
}

function applyExitOverride(command: Command): void {
  command.exitOverride()
  for (const sub of command.commands) {
    applyExitOverride(sub)
  }
}

export async function runCli(argv: string[], deps: CliDeps = {}): Promise<number> {
  const errorLog = deps.errorLogger ?? console.error
  const program = createProgram(deps)
  applyExitOverride(program)

  try {
    await program.parseAsync(argv)
    return 0
  } catch (error: unknown) {
    if (error instanceof CommanderError) {
      return error.exitCode
    }
    if (error instanceof CliError) {
      errorLog(`Error: ${error.message}`)
      return error.exitCode
    }
    errorLog(`Unexpected error: ${error instanceof Error ? error.message : String(error)}`)
    return 1
  }
}
