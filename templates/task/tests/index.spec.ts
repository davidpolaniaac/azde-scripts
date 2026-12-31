import * as tl from 'azure-pipelines-task-lib/task'
import { run } from '../src/index'

jest.mock('azure-pipelines-task-lib/task')

describe('run method validation', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('when a string is entered then it is displayed in console', async () => {
    const getInputMock = jest.spyOn(tl, 'getInput').mockReturnValue('world')

    await run()

    expect(getInputMock).toHaveBeenCalledWith('samplestring', true)
  })

  test('when the method fails then the task fails', async () => {
    const getInputMock = jest.spyOn(tl, 'getInput').mockImplementation(() => {
      throw new Error('exception')
    })
    const setResultMock = jest.spyOn(tl, 'setResult').mockImplementation()

    await run()

    expect(getInputMock).toHaveBeenCalled()
    expect(setResultMock).toHaveBeenCalledWith(tl.TaskResult.Failed, 'exception')
  })
})
