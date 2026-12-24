// Used only while building: turns the opening page into plain HTML, so it shows before any script has loaded.
import { renderToString } from 'react-dom/server'
import { App } from './App.tsx'

export const render = () => renderToString(<App />)
