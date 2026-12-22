// Tema do ARC pelo Rank e pela Evolução (V3 updateHeader :4045, releaseRankTheme :5073, applyEvoTheme :5081).
// `data-rank` e `data-evo` no <html> mandam nas cores de toda a ficha. Durante a animação de Rank Up a cor
// antiga fica segurada até o impacto: quem toca a animação segura o tema (hold*) e o impacto o libera.
import { currentEvo } from '../logic/rankup'
import type { Rank, Sheet } from '../sheet/types'

let latest: Sheet | null = null
let rankHold: Rank | null = null
let evoHold: number | null = null

export function applyTheme(s?: Sheet): void {
  if (s) latest = s
  if (!latest) return
  const root = document.documentElement
  root.dataset.rank = rankHold ?? (latest.rank || 'C')
  const e = evoHold ?? currentEvo(latest)
  if (e) root.dataset.evo = String(e)
  else delete root.dataset.evo
}

export const holdRankTheme = (r: Rank) => {
  rankHold = r
}
export function releaseRankTheme(): void {
  rankHold = null
  applyTheme()
}
export const holdEvoTheme = (e: number) => {
  evoHold = e
}
export function releaseEvoTheme(): void {
  evoHold = null
  applyTheme()
}

// V3 :5107: brasas da Super Evolução (só aparecem com data-evo="2"); o contêiner está no index.html.
export function fillEmbers(): void {
  const em = document.querySelector('.evo-embers')
  if (!em || em.childElementCount) return
  for (let i = 0; i < 12; i++) {
    const e = document.createElement('i')
    const left = i % 2 ? 2 + Math.random() * 8 : 90 + Math.random() * 8
    e.style.cssText = `left:${left}%;--d:${(6 + Math.random() * 5).toFixed(1)}s;--w:${(-Math.random() * 10).toFixed(1)}s;--x:${((Math.random() - 0.5) * 60).toFixed(0)}px`
    em.appendChild(e)
  }
}
