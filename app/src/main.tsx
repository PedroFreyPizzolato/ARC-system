import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/arc.css'
import App from './App'
import { startCloud } from './cloud/cloud'
import { RulesProvider } from './rules/RulesContext'
import { SheetProvider } from './sheet/store'

startCloud()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RulesProvider>
      <SheetProvider>
        <App />
      </SheetProvider>
    </RulesProvider>
  </StrictMode>,
)
