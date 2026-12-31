import crypto from 'node:crypto'
import path from 'node:path'
import { copyTemplateDir } from '../engine.js'
import { updateExtensionManifest } from '../manifest.js'
import { resolveField, showIntro, showOutro } from '../prompts.js'
import type { ScaffoldCommonOptions, ScaffoldResult } from '../types.js'
import { validateId, validateName } from '../validators.js'

export async function scaffoldGate(options: ScaffoldCommonOptions = {}): Promise<ScaffoldResult> {
  const cwd = options.cwd ?? process.cwd()
  const isSilent = Boolean(options.yes)

  showIntro('Azure DevOps Gate Generator', isSilent)

  const gateid = await resolveField({
    label: 'gate ID',
    message: 'Gate ID',
    provided: options.id,
    defaultValue: 'example-gate-id',
    validator: validateId,
    yes: options.yes,
  })

  const gatefriendlyname = await resolveField({
    label: 'gate friendly name',
    message: 'Friendly name',
    provided: options.name,
    defaultValue: 'Example gate',
    validator: validateName,
    yes: options.yes,
  })

  const gatedescription = await resolveField({
    label: 'gate description',
    message: 'Gate description',
    provided: options.description,
    defaultValue: 'Example gate for greetings',
    validator: validateName,
    yes: options.yes,
  })

  const gateauthor = await resolveField({
    label: 'gate author',
    message: 'Gate author',
    provided: options.author,
    defaultValue: 'unknown author',
    yes: options.yes,
  })

  const gateRelPosix = path.posix.join('gates', gateid)
  const targetDir = path.join(cwd, 'gates', gateid)

  const stats = copyTemplateDir(
    'gate',
    targetDir,
    {
      gateid,
      gatefriendlyname,
      gatedescription,
      gateauthor,
      uuid: crypto.randomUUID(),
    },
    { force: options.force },
  )

  updateExtensionManifest(
    path.join(cwd, 'vss-extension.json'),
    {
      file: { path: gateRelPosix },
      contribution: {
        id: gateid,
        type: 'ms.vss-distributed-task.task',
        targets: ['ms.vss-distributed-task.tasks'],
        properties: { name: gateRelPosix },
      },
    },
    { force: options.force },
  )

  showOutro(`Gate "${gateid}" created in ${gateRelPosix}`, isSilent)

  return {
    type: 'gate',
    targetDir,
    ...stats,
  }
}
