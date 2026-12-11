import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
import { startTracking } from './lib/tracker.js'
import { rememberPromoFromUrl } from './lib/promo-codes.js'

startTracking()
rememberPromoFromUrl()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
