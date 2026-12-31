import '@testing-library/jest-dom'
import * as React from 'react'
import { render, screen } from '@testing-library/react'
import * as SDK from 'azure-devops-extension-sdk'
import { PanelContent } from '../src/<%= websiteid %>/<%= websiteid %>'

jest.mock('azure-devops-extension-sdk', () => ({
  init: jest.fn(),
  ready: jest.fn(() => Promise.resolve()),
  getConfiguration: jest.fn(() => ({ message: 'Hello hub', initialValue: false })),
  resize: jest.fn(),
}))

describe('<%= websiteid %> hub', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('initializes Azure DevOps SDK and renders action buttons', async () => {
    render(<PanelContent />)

    expect(SDK.init).toHaveBeenCalledTimes(1)
    expect(await screen.findByText('Hello hub')).toBeInTheDocument()
    expect(screen.getByText('OK')).toBeInTheDocument()
    expect(screen.getByText('Cancel')).toBeInTheDocument()
  })
})
