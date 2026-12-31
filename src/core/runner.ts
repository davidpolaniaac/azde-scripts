import { spawnSync } from 'node:child_process'
import { CliError } from './errors.js'

export interface ProcessRunner {
  execNpm(args: string[], cwd: string): void
}

export class NodeProcessRunner implements ProcessRunner {
  public execNpm(args: string[], cwd: string): void {
    const finalArgs = args.includes('--quiet') || args.includes('-q') ? args : [...args, '--quiet']
    const result = spawnSync('npm', finalArgs, {
      cwd,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    })

    if (result.error) {
      throw new CliError(
        `Failed to execute "npm ${finalArgs.join(' ')}" in ${cwd}: ${result.error.message}`,
        1,
        { cause: result.error },
      )
    }

    if (result.status !== 0) {
      throw new CliError(
        `Command "npm ${finalArgs.join(' ')}" failed in ${cwd} with exit code ${result.status ?? 1}.`,
        result.status ?? 1,
      )
    }
  }
}

export const defaultProcessRunner: ProcessRunner = new NodeProcessRunner()

export function parseCommandArgs(command: string): string[] {
  return command
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0)
}
