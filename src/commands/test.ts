import path from 'node:path'
import { Command } from 'commander'
import { defaultProcessRunner } from '../core/runner.js'
import { discoverComponentDirs, hasNpmScript } from '../core/workspace.js'
import type { CliDeps } from './types.js'

export function createTestCommand(deps: CliDeps): Command {
  return new Command('test')
    .description(
      'Run unit tests for the extension (delegates to root Jest when components do not define local test scripts).',
    )
    .argument('[component]', 'component directory (e.g. tasks, websites)')
    .option('-f, --force', 'force test execution')
    .addHelpText('after', '\nExamples:\n  $ azde-scripts test\n  $ azde-scripts test tasks\n')
    .action((component: string | undefined) => {
      const log = deps.logger ?? console.log
      const baseCwd = deps.cwd ?? process.cwd()
      const runner = deps.runner ?? defaultProcessRunner

      const sources = component ? [component] : ['tasks', 'websites']
      const componentDirs = sources.flatMap((src) =>
        discoverComponentDirs(path.resolve(baseCwd, src)),
      )
      const dirsWithLocalTests = componentDirs.filter((dir) => hasNpmScript(dir, 'test'))

      if (dirsWithLocalTests.length > 0) {
        log(component ? `Testing component: ${component}` : 'Test tasks and websites')
        for (const dir of dirsWithLocalTests) {
          log(`The base folder is ${dir}`)
          runner.execNpm(['test'], dir)
        }
        return
      }

      if (hasNpmScript(baseCwd, 'test')) {
        log(
          component
            ? `Running root test suite filtered by: ${component}`
            : 'Running root extension test suite',
        )
        const args = component ? ['test', '--', component] : ['test']
        runner.execNpm(args, baseCwd)
        return
      }

      log('No test scripts found in components or root package.json.')
    })
}
