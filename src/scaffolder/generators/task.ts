import crypto from 'node:crypto'
import path from 'node:path'
import { defaultProcessRunner } from '../../core/runner.js'
import { copyTemplateDir } from '../engine.js'
import { updateExtensionManifest } from '../manifest.js'
import { resolveField, showIntro, showOutro } from '../prompts.js'
import type { ScaffoldCommonOptions, ScaffoldResult } from '../types.js'
import { validateId, validateName } from '../validators.js'

export async function scaffoldTask(options: ScaffoldCommonOptions = {}): Promise<ScaffoldResult> {
  const cwd = options.cwd ?? process.cwd()
  const runner = options.runner ?? defaultProcessRunner
  const isSilent = Boolean(options.yes)

  showIntro('Azure DevOps Task Generator', isSilent)

  const taskid = await resolveField({
    label: 'task ID',
    message: 'Task ID',
    provided: options.id,
    defaultValue: 'example-task-id',
    validator: validateId,
    yes: options.yes,
  })

  const taskfriendlyname = await resolveField({
    label: 'task friendly name',
    message: 'Friendly name',
    provided: options.name,
    defaultValue: 'Example task',
    validator: validateName,
    yes: options.yes,
  })

  const taskdescription = await resolveField({
    label: 'task description',
    message: 'Task description',
    provided: options.description,
    defaultValue: 'Example task for greetings',
    validator: validateName,
    yes: options.yes,
  })

  const taskauthor = await resolveField({
    label: 'task author',
    message: 'Task author',
    provided: options.author,
    defaultValue: 'unknown author',
    yes: options.yes,
  })

  const taskRelPosix = path.posix.join('tasks', taskid)
  const taskDistPosix = path.posix.join(taskRelPosix, 'dist')
  const targetDir = path.join(cwd, 'tasks', taskid)

  const stats = copyTemplateDir(
    'task',
    targetDir,
    {
      taskid,
      taskfriendlyname,
      taskdescription,
      taskauthor,
      uuid: crypto.randomUUID(),
    },
    { force: options.force },
  )

  updateExtensionManifest(
    path.join(cwd, 'vss-extension.json'),
    {
      file: { path: taskDistPosix },
      contribution: {
        id: taskid,
        type: 'ms.vss-distributed-task.task',
        targets: ['ms.vss-distributed-task.tasks'],
        properties: { name: taskDistPosix },
      },
    },
    { force: options.force },
  )

  if (!options.skipInstall) {
    runner.execNpm(['install'], targetDir)
  }

  showOutro(`Task "${taskid}" created in ${taskRelPosix}`, isSilent)

  return {
    type: 'task',
    targetDir,
    ...stats,
  }
}
