// Contas dos atributos, da CA e das perícias. Cópia tipada de ARC_System_V3.html (:4060-4210), lendo da ficha.
import type { Sheet } from '../sheet/types'

export type Attr = 'corpo' | 'mente' | 'alma'

// V3 :3274. A Task 4 pode mover esta tabela para as regras.
const SUB_PARENT: Record<string, Attr> = {
  forca: 'corpo', vigor: 'corpo', agilidade: 'corpo',
  habilidade: 'mente', sincronia: 'mente', intelecto: 'mente',
  conexao: 'alma', entendimento: 'alma',
}

const picksOf = (s: Sheet, attr: Attr): (string | null)[] => s[`${attr}Picks`] ?? []

// níveis 1-7 custam 1 ponto cada; 8-10 custam 2 pontos cada (LB)
export function computeAttrCost(v: number): number {
  v = v || 0
  return Math.min(v, 7) + Math.max(0, v - 7) * 2
}

export function getAttrPoints(s: Sheet): number {
  const earned = (s.nivel || 0) + 1
  const spent = computeAttrCost(s.corpo) + computeAttrCost(s.mente) + computeAttrCost(s.alma)
  return earned - spent
}

export function getSubCount(s: Sheet, sub: string): number {
  const parent = SUB_PARENT[sub]
  if (!parent) return 0
  return picksOf(s, parent).filter((p) => p === sub).length
}

export function bonus(val: number): string {
  const b = Math.floor((val || 0) / 2)
  return (b >= 0 ? '+' : '') + b
}

export function fmtBonus(n: number): string {
  return (n >= 0 ? '+' : '') + n
}

// Corpo e Mente ganham +1 por escolha do 8º nível em diante (LB).
export function attrBonus(s: Sheet, attr: Attr): number {
  const base = Math.floor((s[attr] || 0) / 2)
  if (attr !== 'corpo' && attr !== 'mente') return base
  const lb = picksOf(s, attr).slice(7).filter((p) => p !== null).length
  return base + lb
}

// V3 updateCA (:4060), que lê da ficha. A V3 mostra e manda ao Mestre este mesmo número.
export function caTotal(s: Sheet): number {
  const baseCA = s.natureza === 'Brutamontes' ? 8 : 10
  const cm = attrBonus(s, 'corpo') + attrBonus(s, 'mente')
  return baseCA + cm + (+s.caImplantes || 0) - (+s.caArmadura || 0) + (+s.caOutros || 0)
}

// V3 updatePericiaBonuses (:4203): 3 por escolha no subatributo; treinada leva a base a 1,5×.
export function periciaBonus(s: Sheet, p: { name: string; sub: string }): number {
  const base = getSubCount(s, p.sub) * 3
  const trained = s.periciaTrained?.[p.name] || false
  const extra = s.periciaExtra?.[p.name] || 0
  return trained ? Math.floor(base * 1.5) + extra : base + extra
}
