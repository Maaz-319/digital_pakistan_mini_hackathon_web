import './sturdy.ts'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './styles/app.css'
import './styles/screens.css'
import { App } from './App.tsx'
import { readEarly } from './early.ts'
import { registerWorker } from './offline.ts'
import { getState, start } from './store/app.ts'
import { currentNav } from './store/nav.ts'

const { lang } = getState().prefs
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr'

// The site always opens on the page with the Quaid's portrait. An open basket is offered there as one tap.
void start()
const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)
const begin = () => {
  readEarly(root)
  // On the opening, in English, the ready-made page is exactly what the app would draw, so it is taken over in place.
  const same = 'drawn' in document.documentElement.dataset && currentNav().at === 'home' && !currentNav().layers.length && getState().prefs.lang === 'en'
  if (same) {
    // The words keep arriving, because the page itself stays in place.
    document.documentElement.dataset.drawn = 'live'
    hydrateRoot(root, app)
  }
  else createRoot(root).render(app)
}
// The ready-made opening is shown first. The app starts right after that paint.
if (root.childElementCount && !document.hidden) requestAnimationFrame(() => setTimeout(begin))
else begin()
registerWorker()
