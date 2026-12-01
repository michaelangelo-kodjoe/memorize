import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
// Fonts are bundled (Latin subset only) so they are precached and work offline, with no request to a font CDN.
import '@fontsource/nunito/latin-400.css'
import '@fontsource/nunito/latin-600.css'
import '@fontsource/nunito/latin-700.css'
import '@fontsource/nunito/latin-800.css'
import '@fontsource/fredoka/latin-500.css'
import '@fontsource/fredoka/latin-600.css'
import '@fontsource/fredoka/latin-700.css'
import './styles.css'
import { App } from './app/App'
import { ErrorBoundary } from './app/ErrorBoundary'

// Silent background update: the new version is picked up on the next launch.
registerSW({ immediate: true })

// Older iOS home-screen apps report navigator.standalone but not the display-mode media query.
if ((navigator as Navigator & { standalone?: boolean }).standalone) document.documentElement.classList.add('ios-standalone')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)

// Ask the browser to keep this site's storage (scores, decks) instead of clearing it under storage pressure
// or after a period without visits. Browsers may say no; installed home-screen apps are usually kept anyway.
navigator.storage?.persist?.().catch(() => {})
