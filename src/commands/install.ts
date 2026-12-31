import { Command } from 'commander'
import { parseCommandArgs } from '../core/runner.js'
import { runNpmForComponent } from '../core/workspace.js'
import type { CliDeps } from './types.js'

interface InstallOptions {
  clean?: string
  force?: boolean
  npm: string
  script: string
}

export function createInstallCommand(deps: CliDeps): Command {
  return new Command('install')
    .description(
      'Invoke npm install (or a custom npm command) for each component of the extension.',
    )
    .argument('[component]', 'component directory (e.g. tasks, websites)')
    .option('-c, --clean <value>', 'name of the folder that will be deleted before the process')
    .option('-f, --force', 'force install execution')
    .option('-n, --npm <value>', 'override the npm command', 'i')
    .option(
      '-s, --script <value>',
      'add the npm run command script (for example `compile`)',
      'custom',
    )
    .addHelpText(
      'after',
      '\nExamples:\n  $ azde-scripts install\n  $ azde-scripts install tasks\n  $ azde-scripts install tasks -n run -s custom\n',
    )
    .action((component: string | undefined, opts: InstallOptions) => {
      const log = deps.logger ?? console.log
      const npmCommand = opts.npm === 'i' ? opts.npm : `${opts.npm} ${opts.script}`
      const npmArgs = parseCommandArgs(npmCommand)

      if (opts.clean) {
        log(`The ${opts.clean} directory will be removed before install`)
      }

      const runOptions = {
        cwd: deps.cwd,
        cleanFolder: opts.clean,
        runner: deps.runner,
        logger: log,
      }

      if (component) {
        log(`Installing component: ${component}`)
        runNpmForComponent(component, npmArgs, runOptions)
      } else {
        log('Install tasks and websites')
        runNpmForComponent('tasks', npmArgs, runOptions)
        runNpmForComponent('websites', npmArgs, runOptions)
      }
    })
}
