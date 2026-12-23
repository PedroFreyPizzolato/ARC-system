import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/arc.css'
import App from './App'
import { startCloud } from './cloud/cloud'
import { RulesProvider } from './rules/RulesContext'
import { SheetProvider } from './sheet/store'
import Viewer from './ui/Viewer'

const ver = new URLSearchParams(location.search).get('ver') // aberta pelo painel do Mestre

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RulesProvider>
      {ver !== null ? (
        <Viewer ver={ver} />
      ) : (
        <SheetProvider onLoaded={startCloud}>
          <App />
        </SheetProvider>
      )}
    </RulesProvider>
  </StrictMode>,
)
