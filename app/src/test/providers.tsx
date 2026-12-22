import type { ReactNode } from 'react'
import { EMBEDDED_RULES } from '../rules/embedded'
import { RulesContext } from '../rules/RulesContext'
import { SheetProvider } from '../sheet/store'

// Regras embutidas já carregadas (sem esperar o Firebase) + a ficha lida do localStorage.
export function Providers({ children }: { children: ReactNode }) {
  return (
    <RulesContext.Provider value={EMBEDDED_RULES}>
      <SheetProvider>{children}</SheetProvider>
    </RulesContext.Provider>
  )
}
