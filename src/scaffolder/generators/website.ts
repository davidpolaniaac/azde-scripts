import path from 'node:path'
import { defaultProcessRunner } from '../../core/runner.js'
import { copyTemplateFile } from '../engine.js'
import { updateExtensionManifest } from '../manifest.js'
import { resolveField, showIntro, showOutro } from '../prompts.js'
import type { ScaffoldCommonOptions, ScaffoldResult } from '../types.js'
import { validateId } from '../validators.js'

const SHARED_WEBSITE_FILES = [
  'src/Common.scss',
  'src/Common.tsx',
  'src/__mocks__/fileMock.js',
  'src/__mocks__/styleMock.js',
  'package.json',
  'tsconfig.json',
  'webpack.config.js',
] as const

export async function scaffoldWebsite(
  options: ScaffoldCommonOptions = {},
): Promise<ScaffoldResult> {
  const cwd = options.cwd ?? process.cwd()
  const runner = options.runner ?? defaultProcessRunner
  const isSilent = Boolean(options.yes)

  showIntro('Azure DevOps Website Generator', isSilent)

  const websiteid = await resolveField({
    label: 'website ID',
    message: 'Website ID',
    provided: options.id,
    defaultValue: 'example-website-id',
    validator: validateId,
    yes: options.yes,
  })

  const webRootDir = path.join(cwd, 'websites')
  const createdFiles: string[] = []
  const skippedFiles: string[] = []

  // Shared website project files are only created if absent (unless --force)
  for (const relFile of SHARED_WEBSITE_FILES) {
    const dest = path.join(webRootDir, relFile)
    const { created } = copyTemplateFile(`website/${relFile}`, dest, {}, { force: options.force })
    if (created) {
      createdFiles.push(dest)
    } else {
      skippedFiles.push(dest)
    }
  }

  // Per-hub entry files in src/ and starter unit test in tests/
  const sampleEntries = [
    {
      src: 'website/src/Sample/Sample.html',
      dest: path.join('src', websiteid, `${websiteid}.html`),
    },
    {
      src: 'website/src/Sample/Sample.scss',
      dest: path.join('src', websiteid, `${websiteid}.scss`),
    },
    { src: 'website/src/Sample/Sample.tsx', dest: path.join('src', websiteid, `${websiteid}.tsx`) },
    { src: 'website/tests/Sample.spec.tsx', dest: path.join('tests', `${websiteid}.spec.tsx`) },
  ] as const

  for (const entry of sampleEntries) {
    const dest = path.join(webRootDir, entry.dest)
    const { created } = copyTemplateFile(entry.src, dest, { websiteid }, { force: options.force })
    if (created) {
      createdFiles.push(dest)
    } else {
      skippedFiles.push(dest)
    }
  }

  const distPosix = path.posix.join('websites', 'dist')
  const htmlUriPosix = path.posix.join(distPosix, websiteid, `${websiteid}.html`)

  updateExtensionManifest(
    path.join(cwd, 'vss-extension.json'),
    {
      file: {
        path: distPosix,
        addressable: true,
      },
      contribution: {
        id: websiteid,
        type: 'ms.vss-web.hub',
        targets: ['ms.vss-code-web.code-hub-group'],
        properties: {
          name: 'My Hub',
          uri: htmlUriPosix,
        },
      },
    },
    { force: options.force },
  )

  if (!options.skipInstall) {
    runner.execNpm(['install'], webRootDir)
  }

  showOutro(`Website hub "${websiteid}" created in websites/src/${websiteid}`, isSilent)

  return {
    type: 'website',
    targetDir: webRootDir,
    createdFiles,
    skippedFiles,
  }
}
