import { CliError } from '../core/errors.js'

const ID_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/
const NAME_PATTERN = /^[a-zA-Z0-9_]+( [a-zA-Z0-9_]+)*$/

export type ValidatorFn = (input: string | undefined) => string | undefined

export function validateNotEmpty(input: string | undefined): string | undefined {
  if (!input || !input.trim()) {
    return 'Cannot be left empty'
  }
  return undefined
}

export function validateName(input: string | undefined): string | undefined {
  const emptyError = validateNotEmpty(input)
  if (emptyError) {
    return emptyError
  }

  if (!NAME_PATTERN.test(input!.trim())) {
    return 'Only letters, numbers, underscores, and single spaces are allowed (^[a-zA-Z0-9_]+( [a-zA-Z0-9_]+)*$)'
  }

  return undefined
}

export function validateId(input: string | undefined): string | undefined {
  const emptyError = validateNotEmpty(input)
  if (emptyError) {
    return emptyError
  }

  if (input!.includes(' ') || !ID_PATTERN.test(input!)) {
    return 'No spaces allowed; use lowercase kebab-case (^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$)'
  }

  return undefined
}

export function assertValid(
  value: string | undefined,
  validator: ValidatorFn,
  fieldLabel: string,
): string {
  const error = validator(value)
  if (error) {
    throw new CliError(`Invalid ${fieldLabel}: ${error}`)
  }
  return value!.trim()
}
