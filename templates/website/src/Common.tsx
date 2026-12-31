import 'azure-devops-ui/Core/override.css'
import './Common.scss'

import * as React from 'react'
import * as ReactDOM from 'react-dom'

export function showRootComponent(component: React.ReactElement): void {
  ReactDOM.render(component, document.getElementById('root'))
}
