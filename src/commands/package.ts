import { Command } from 'commander'
import { packageTaskDir } from '../core/packager.js'
import { runForComponent } from '../core/workspace.js'
import type { CliDeps } from './types.js'

export function createPackageCommand(deps: CliDeps): Command {
  return new Command('package')
    .description(
      'Copy task assets into outDir and install production dependencies (--omit=dev) for packaging.',
    )
    .argument('[component]', 'component directory (default: tasks)')
    .option('-f, --force', 'force package execution')
    .addHelpText('after', '\nExamples:\n  $ azde-scripts package\n  $ azde-scripts package tasks\n')
    .action((component: string | undefined) => {
      const log = deps.logger ?? console.log
      const runOptions = {
        cwd: deps.cwd,
        logger: log,
      }
      const pack = (dir: string) => packageTaskDir(dir, deps.runner)

      if (component) {
        log(`Packaging component: ${component}`)
        runForComponent(component, pack, runOptions)
      } else {
        log('Package tasks')
        runForComponent('tasks', pack, runOptions)
      }
    })
}
