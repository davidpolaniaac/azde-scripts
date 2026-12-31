import { Argument, Command } from 'commander'
import { GENERATOR_TYPES, runGenerator, type GeneratorType } from '../scaffolder/index.js'
import type { CliDeps } from './types.js'

interface CreateOptions {
  force?: boolean
  yes?: boolean
  skipInstall?: boolean
  id?: string
  name?: string
  description?: string
  publisher?: string
  author?: string
}

export function createCreateCommand(deps: CliDeps): Command {
  return new Command('create')
    .description('Generate Azure DevOps extension or component scaffolding')
    .addArgument(
      new Argument('[type]', 'generator type').choices([...GENERATOR_TYPES]).default('extension'),
    )
    .option('-f, --force', 'overwrite existing files')
    .option('-y, --yes', 'run non-interactively using flags and default values')
    .option('--skip-install', 'skip running npm install after scaffolding')
    .option('--id <value>', 'component or extension ID (kebab-case)')
    .option('--name <value>', 'friendly name')
    .option('--description <value>', 'short description')
    .option('--publisher <value>', 'Azure DevOps publisher ID (for extension)')
    .option('--author <value>', 'author name (for task or gate)')
    .action(async (type: GeneratorType, opts: CreateOptions) => {
      await runGenerator(type, {
        cwd: deps.cwd,
        runner: deps.runner,
        force: opts.force,
        yes: opts.yes,
        skipInstall: opts.skipInstall,
        id: opts.id,
        name: opts.name,
        description: opts.description,
        publisher: opts.publisher,
        author: opts.author,
      })
    })
}
