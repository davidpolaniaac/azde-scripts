import { CliError } from '../core/errors.js'
import { scaffoldDecorator } from './generators/decorator.js'
import { scaffoldExtension } from './generators/extension.js'
import { scaffoldGate } from './generators/gate.js'
import { scaffoldTask } from './generators/task.js'
import { scaffoldWebsite } from './generators/website.js'
import {
  GENERATOR_TYPES,
  type GeneratorType,
  type ScaffoldCommonOptions,
  type ScaffoldResult,
} from './types.js'

export async function runGenerator(
  type: GeneratorType,
  options: ScaffoldCommonOptions = {},
): Promise<ScaffoldResult> {
  switch (type) {
    case 'extension':
      return scaffoldExtension(options)
    case 'task':
      return scaffoldTask(options)
    case 'gate':
      return scaffoldGate(options)
    case 'decorator':
      return scaffoldDecorator(options)
    case 'website':
      return scaffoldWebsite(options)
    default: {
      throw new CliError(
        `Unsupported generator type "${String(type)}". Expected one of: ${GENERATOR_TYPES.join(', ')}`,
      )
    }
  }
}

export * from './engine.js'
export * from './manifest.js'
export * from './types.js'
export * from './validators.js'
export { scaffoldDecorator, scaffoldExtension, scaffoldGate, scaffoldTask, scaffoldWebsite }
