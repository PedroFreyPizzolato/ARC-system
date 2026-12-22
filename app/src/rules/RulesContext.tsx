import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { EMBEDDED_RULES, type Rules } from './embedded'
import { mergeRules } from './merge'

// loadRules da V3 (:3717): Firebase (4 s) → arc_rules_cache → regras embutidas.
const FB_RULES_URL = 'https://intitulations-default-rtdb.firebaseio.com/arc_rules.json'
const CACHE_KEY = 'arc_rules_cache'

export async function loadRules(): Promise<Rules> {
  let data: unknown = null
  const ctrl = new AbortController()
  const tid = setTimeout(() => ctrl.abort(), 4000)
  try {
    const resp = await fetch(FB_RULES_URL + '?t=' + Date.now(), { signal: ctrl.signal })
    if (resp.ok) {
      const d: unknown = await resp.json()
      if (d) {
        data = d
        localStorage.setItem(CACHE_KEY, JSON.stringify(d))
      }
    }
  } catch {
    /* offline / timeout: usa cache/embutido */
  } finally {
    clearTimeout(tid)
  }
  if (!data) {
    try {
      data = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null')
    } catch {
      /* cache corrompido */
    }
  }
  return mergeRules(EMBEDDED_RULES, data || {})
}

export const RulesContext = createContext<Rules | null>(null)

// Carrega as regras uma vez e só monta a ficha depois; até lá fica o fundo vazio, como a V3 durante init().
export function RulesProvider({ load = loadRules, children }: { load?: () => Promise<Rules>; children: ReactNode }) {
  const [rules, setRules] = useState<Rules | null>(null)
  useEffect(() => {
    let cancelled = false
    // payload malformado do Firebase pode fazer mergeRules lançar: segue com as regras embutidas (a V3 ficaria em branco)
    load()
      .catch((e: unknown) => {
        console.error('Falha ao carregar as regras; usando as embutidas', e)
        return EMBEDDED_RULES
      })
      .then((r) => {
        if (!cancelled) setRules(r)
      })
    return () => {
      cancelled = true
    }
    // carrega uma vez: o carregador não muda entre renders
  }, [])
  return rules ? <RulesContext.Provider value={rules}>{children}</RulesContext.Provider> : null
}

export function useRules(): Rules {
  const r = useContext(RulesContext)
  if (!r) throw new Error('useRules fora do RulesProvider')
  return r
}
