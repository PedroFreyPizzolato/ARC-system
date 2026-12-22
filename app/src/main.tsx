import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/arc.css'
import App from './App'
import { RulesProvider } from './rules/RulesContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RulesProvider>
      <App />
    </RulesProvider>
  </StrictMode>,
)
