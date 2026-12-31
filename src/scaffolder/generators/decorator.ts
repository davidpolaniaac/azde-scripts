import path from 'node:path'
import { copyTemplateFile } from '../engine.js'
import { updateExtensionManifest } from '../manifest.js'
import { resolveField, showIntro, showOutro } from '../prompts.js'
import type { ScaffoldCommonOptions, ScaffoldResult } from '../types.js'
import { validateId } from '../validators.js'

export async function scaffoldDecorator(
  options: ScaffoldCommonOptions = {},
): Promise<ScaffoldResult> {
  const cwd = options.cwd ?? process.cwd()
  const isSilent = Boolean(options.yes)

  showIntro('Azure DevOps Decorator Generator', isSilent)

  const decoratorid = await resolveField({
    label: 'decorator ID',
    message: 'Decorator ID',
    provided: options.id,
    defaultValue: 'example-decorator',
    validator: validateId,
    yes: options.yes,
  })

  const decoratorRelPosix = path.posix.join('decorators', `${decoratorid}.yml`)
  const targetDir = path.join(cwd, 'decorators')
  const destPath = path.join(targetDir, `${decoratorid}.yml`)

  const { created } = copyTemplateFile(
    'decorator/decorator.yml',
    destPath,
    {},
    {
      force: options.force,
      render: false,
    },
  )

  updateExtensionManifest(
    path.join(cwd, 'vss-extension.json'),
    {
      file: {
        path: decoratorRelPosix,
        addressable: true,
        contentType: 'text/plain',
      },
      contribution: {
        id: decoratorid,
        type: 'ms.azure-pipelines.pipeline-decorator',
        targets: ['ms.azure-pipelines-agent-job.post-job-tasks'],
        properties: { template: decoratorRelPosix },
      },
    },
    { force: options.force },
  )

  showOutro(`Decorator "${decoratorid}" created at ${decoratorRelPosix}`, isSilent)

  return {
    type: 'decorator',
    targetDir,
    createdFiles: created ? [destPath] : [],
    skippedFiles: created ? [] : [destPath],
  }
}
