import './<%= websiteid %>.scss'

import * as React from 'react'
import * as SDK from 'azure-devops-extension-sdk'

import { Button } from 'azure-devops-ui/Button'
import { ButtonGroup } from 'azure-devops-ui/ButtonGroup'
import { Toggle } from 'azure-devops-ui/Toggle'
import { showRootComponent } from '../Common'

interface IPanelContentState {
  message?: string
  toggleValue?: boolean
  ready?: boolean
}

export class PanelContent extends React.Component<Record<string, never>, IPanelContentState> {
  constructor(props: Record<string, never>) {
    super(props)
    this.state = {}
  }

  public componentDidMount(): void {
    SDK.init()

    void SDK.ready().then(() => {
      const config = SDK.getConfiguration()
      const message = config.message || 'Custom dialog message'
      const toggleValue = Boolean(config.initialValue)
      this.setState({ message, toggleValue, ready: true })

      if (config.dialog) {
        SDK.resize(400, 400)
      }
    })
  }

  public render(): React.ReactElement {
    const { message, ready, toggleValue } = this.state

    return (
      <div className="sample-panel flex-column flex-grow">
        <Toggle
          checked={toggleValue}
          text={message}
          disabled={!ready}
          onChange={(_e, val) => this.setState({ toggleValue: val })}
        />
        <div
          className="flex-grow flex-column flex-center justify-center"
          style={{ border: '1px solid #eee', margin: '10px 0' }}
        >
          Additional content placeholder
        </div>
        <ButtonGroup className="sample-panel-button-bar">
          <Button primary={true} text="OK" onClick={() => this.dismiss(true)} />
          <Button text="Cancel" onClick={() => this.dismiss(false)} />
        </ButtonGroup>
      </div>
    )
  }

  private dismiss(useValue: boolean): void {
    const result = useValue ? this.state.toggleValue : undefined
    const config = SDK.getConfiguration()
    if (config.dialog) {
      config.dialog.close(result)
    } else if (config.panel) {
      config.panel.close(result)
    }
  }
}

if (document.getElementById('root')) {
  showRootComponent(<PanelContent />)
}
