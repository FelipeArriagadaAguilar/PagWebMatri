import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import '@fontsource/cinzel/400.css'
import '@fontsource/cinzel/500.css'
import '@fontsource/cinzel-decorative/400.css'
import '@fontsource/great-vibes/400.css'
import '@fontsource-variable/inter'
import './index.css'

import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
