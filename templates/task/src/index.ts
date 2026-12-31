import * as tl from 'azure-pipelines-task-lib/task'

export async function run(): Promise<void> {
  try {
    const inputString: string | undefined = tl.getInput('samplestring', true)
    console.log(`Hello ${inputString}`)
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error)
    tl.setResult(tl.TaskResult.Failed, message)
  }
}

if (require.main === module) {
  void run()
}
