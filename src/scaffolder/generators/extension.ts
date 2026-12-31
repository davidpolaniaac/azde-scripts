import path from 'node:path'
import { defaultProcessRunner } from '../../core/runner.js'
import { copyTemplateDir } from '../engine.js'
import { resolveField, showIntro, showOutro } from '../prompts.js'
import type { ScaffoldCommonOptions, ScaffoldResult } from '../types.js'
import { validateId, validateNotEmpty } from '../validators.js'

export async function scaffoldExtension(
  options: ScaffoldCommonOptions = {},
): Promise<ScaffoldResult> {
  const cwd = options.cwd ?? process.cwd()
  const runner = options.runner ?? defaultProcessRunner
  const isSilent = Boolean(options.yes)

  showIntro('Azure DevOps Extension Generator', isSilent)

  const id = await resolveField({
    label: 'extension ID',
    message: 'Extension ID',
    provided: options.id,
    defaultValue: 'my-extension-id',
    validator: validateId,
    yes: options.yes,
  })

  const name = await resolveField({
    label: 'extension name',
    message: 'Extension name',
    provided: options.name,
    defaultValue: 'My Extension Name',
    validator: validateNotEmpty,
    yes: options.yes,
  })

  const description = await resolveField({
    label: 'extension description',
    message: 'Extension description',
    provided: options.description,
    defaultValue: 'A short description of my extension',
    validator: validateNotEmpty,
    yes: options.yes,
  })

  const publisher = await resolveField({
    label: 'publisher ID',
    message: 'Extension publisher ID',
    provided: options.publisher,
    placeholder: 'my-publisher',
    yesDefault: 'my-publisher',
    validator: validateNotEmpty,
    yes: options.yes,
  })

  const targetDir = path.join(cwd, id)
  const stats = copyTemplateDir(
    'extension',
    targetDir,
    { id, name, description, publisher },
    {
      force: options.force,
      rename: (relPath) => (relPath === '_gitignore' ? '.gitignore' : relPath),
    },
  )

  if (!options.skipInstall) {
    runner.execNpm(['install'], targetDir)
  }

  showOutro(`The extension has been created. Navigate to it with:\n  cd ${id}`, isSilent)

  return {
    type: 'extension',
    targetDir,
    ...stats,
  }
}
