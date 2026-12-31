export class CliError extends Error {
  public readonly exitCode: number

  constructor(message: string, exitCode = 1, options?: ErrorOptions) {
    super(message, options)
    this.name = 'CliError'
    this.exitCode = exitCode
  }
}

export class UserCancelledError extends CliError {
  constructor(message = 'Operation cancelled by user.') {
    super(message, 130)
    this.name = 'UserCancelledError'
  }
}
