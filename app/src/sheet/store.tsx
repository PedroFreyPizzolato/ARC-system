import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { shrinkPhoto } from '../logic/photo'
import { loadSheet } from './defaults'
import { persist, SAVE_KEY, startPersist, stopPersist } from './persist'
import type { Sheet } from './types'

export interface SheetApi {
  s: Sheet
  // `fn` recebe a ficha atual e devolve a nova (sem mutar a que recebeu)
  update(fn: (draft: Sheet) => Sheet): void
  replace(s: Sheet): void
}

export const SheetContext = createContext<SheetApi | null>(null)

// onLoaded: chamado uma vez com a ficha carregada (JSON), quando o persist já está ligado e antes de qualquer edição
// pendente ser gravada; é por onde a nuvem começa (ver cloud.ts startCloud).
export function SheetProvider({ children, onLoaded }: { children: ReactNode; onLoaded?: (json: string) => void }) {
  const [initial] = useState(() => {
    const s = loadSheet(localStorage.getItem(SAVE_KEY))
    return { s, json: JSON.stringify(s) }
  })
  const [s, setS] = useState(initial.s)
  // a ficha mais recente, para vários update() no mesmo ciclo acumularem e para gravar sem esperar o render
  const cur = useRef(initial.s)

  const update = useCallback((fn: (draft: Sheet) => Sheet) => {
    const next = fn(cur.current)
    if (next === cur.current) return
    cur.current = next
    setS(next)
    persist(JSON.stringify(next))
  }, [])
  const replace = useCallback((next: Sheet) => update(() => next), [update])

  useEffect(() => {
    startPersist(initial.json)
    onLoaded?.(initial.json)
    persist(JSON.stringify(cur.current)) // edição de um filho antes do provider montar
    return stopPersist
    // onLoaded só vale na abertura: o efeito não religa se a função mudar
  }, [initial])

  // V3 shrinkSavedPhoto (:5431): na abertura e depois de importar, reduz foto grande demais para o localStorage
  useEffect(() => {
    const src = s.photo
    let off = false
    void shrinkPhoto(src).then((out) => {
      if (!off && out !== src) update((d) => (d.photo === src ? { ...d, photo: out } : d))
    })
    return () => {
      off = true
    }
  }, [s.photo, update])

  return <SheetContext.Provider value={{ s, update, replace }}>{children}</SheetContext.Provider>
}

export function useSheet(): SheetApi {
  const ctx = useContext(SheetContext)
  if (!ctx) throw new Error('useSheet precisa estar dentro de <SheetProvider>')
  return ctx
}
