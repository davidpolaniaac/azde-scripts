import { Command } from 'commander'
import type { CliDeps } from './types.js'

interface HelloOptions {
  force?: boolean
  name?: string
}

export function createHelloCommand(deps: CliDeps): Command {
  return new Command('hello')
    .description('Additional information about azde-scripts')
    .argument('[name]', 'name')
    .option('-f, --force', 'force flag')
    .option('-n, --name <value>', 'name to print')
    .addHelpText('after', '\nExamples:\n  $ azde-scripts hello David\n')
    .action((nameArg: string | undefined, opts: HelloOptions) => {
      const log = deps.logger ?? console.log
      const name = opts.name ?? nameArg ?? 'world'
      log(`Hello ${name} from here`)
      log(
        'This library was created with the purpose of helping to more easily create Azure DevOps extensions',
      )
    })
}
