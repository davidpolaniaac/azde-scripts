import { cancel, intro, isCancel, outro, text } from '@clack/prompts'
import { UserCancelledError } from '../core/errors.js'
import { assertValid, type ValidatorFn } from './validators.js'

export interface PromptFieldConfig {
  label: string
  message: string
  provided?: string
  defaultValue?: string
  yesDefault?: string
  placeholder?: string
  validator?: ValidatorFn
  yes?: boolean
}

export function showIntro(title: string, silent = false): void {
  if (!silent) {
    intro(title)
  }
}

export function showOutro(message: string, silent = false): void {
  if (!silent) {
    outro(message)
  }
}

export async function resolveField(config: PromptFieldConfig): Promise<string> {
  const { label, message, provided, defaultValue, yesDefault, placeholder, validator, yes } = config

  if (provided !== undefined) {
    return validator ? assertValid(provided, validator, label) : provided.trim()
  }

  if (yes) {
    const fallback = defaultValue ?? yesDefault ?? ''
    return validator ? assertValid(fallback, validator, label) : fallback.trim()
  }

  const response = await text({
    message,
    defaultValue,
    placeholder: placeholder ?? defaultValue,
    validate: validator ? (val) => validator(val ?? '') : undefined,
  })

  if (isCancel(response)) {
    cancel('Operation cancelled.')
    throw new UserCancelledError()
  }

  const finalValue = String(response)
  return validator ? assertValid(finalValue, validator, label) : finalValue.trim()
}
