import { Command } from 'commander'
import { runNpmForComponent } from '../core/workspace.js'
import type { CliDeps } from './types.js'

interface BuildOptions {
  clean?: string | boolean
  force?: boolean
}

export function createBuildCommand(deps: CliDeps): Command {
  return new Command('build')
    .description('Invoke the build script from package.json for each component of the extension.')
    .argument('[component]', 'component directory (e.g. tasks, websites)')
    .option(
      '-c, --clean <value>',
      'name of the folder that will be deleted before the process',
      'outDirConfig',
    )
    .option('--no-clean', 'skip deleting the output folder before build')
    .option('-f, --force', 'force build execution')
    .addHelpText(
      'after',
      '\nExamples:\n  $ azde-scripts build\n  $ azde-scripts build tasks\n  $ azde-scripts build tasks -c dist\n',
    )
    .action((component: string | undefined, opts: BuildOptions) => {
      const log = deps.logger ?? console.log
      const cleanFolder = typeof opts.clean === 'string' ? opts.clean : undefined

      if (cleanFolder) {
        log(`The ${cleanFolder} directory will be removed before build`)
      }

      const runOptions = {
        cwd: deps.cwd,
        cleanFolder,
        runner: deps.runner,
        logger: log,
      }

      if (component) {
        log(`Building component: ${component}`)
        runNpmForComponent(component, ['run', 'build'], runOptions)
      } else {
        log('Build tasks and websites')
        runNpmForComponent('tasks', ['run', 'build'], runOptions)
        runNpmForComponent('websites', ['run', 'build'], runOptions)
      }
    })
}
