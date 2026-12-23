// Rank Up dos Títulos e evolução do Título de Rank S: lógica pura, sem tela. Única definição:
// a V3 mantinha uma cópia espelhada destas funções, o app novo não.
import type { Quest, Rank, Sheet, Title, TitleSkill } from '../sheet/types'

const RANK_TITLE_LIMITS: Record<Rank, number> = { C: 4, B: 3, A: 2, S: 1, Z: 1 }
export const RANK_SKILL_COUNTS: Record<Rank, number> = { C: 1, B: 2, A: 3, S: 5, Z: 5 }
const RANK_LEVEL_REQ: Partial<Record<Rank, number>> = { B: 4, A: 9, S: 16 }

export const NEXT_RANK: Partial<Record<Rank, Rank>> = { C: 'B', B: 'A', A: 'S' } // S e Z não sobem

// Skills por forma do Título de Rank S: Base, Evolução e Super Evolução.
export const EVO_SKILLS = [5, 4, 2]

// V3 :5078. `evo` vem de JSON importado: sempre 0, 1 ou 2.
export const titleEvo = (t: unknown): number =>
  Math.min(2, Math.max(0, parseInt(String((t as { evo?: unknown } | null | undefined)?.evo), 10) || 0))

// O visual do ARC segue o Título mais evoluído, só em Rank S.
export const currentEvo = (s: Sheet): number => (s.rank === 'S' ? Math.max(0, ...(s.titles || []).map(titleEvo)) : 0)

export function isTitleComplete(t: { quests?: Quest[] } | null | undefined): boolean {
  const qs = (t && t.quests) || []
  return qs.length > 0 && qs.every((q) => q.total > 0 && (q.cur || 0) >= q.total)
}

export interface RankUpStatus {
  next: Rank | null
  have: number
  limit: number
  haveAll: boolean
  done: number
  needed: number
  reqLevel: number | null
  levelOk: boolean
  ready: boolean
  mustDiscard: number
}

// Libera com o conjunto completo de títulos do Rank (C: 4), (limite − 1) deles
// concluídos e o nível do próximo Rank.
// mustDiscard > 0 quando sobram concluídos além do limite do novo Rank.
export function rankUpStatus(rank: Rank, nivel: number, titles: Title[]): RankUpStatus {
  const next = NEXT_RANK[rank] ?? null
  const have = (titles || []).length
  const done = (titles || []).filter(isTitleComplete).length
  const limit = RANK_TITLE_LIMITS[rank]
  if (!next) return { next, have, limit, haveAll: false, done, needed: 0, reqLevel: null, levelOk: false, ready: false, mustDiscard: 0 }
  const needed = limit - 1
  const reqLevel = RANK_LEVEL_REQ[next] ?? 0
  const levelOk = (nivel || 0) >= reqLevel
  const haveAll = have >= limit
  return { next, have, limit, haveAll, done, needed, reqLevel, levelOk, ready: haveAll && levelOk && done >= needed, mustDiscard: Math.max(0, done - RANK_TITLE_LIMITS[next]) }
}

// Devolve os novos títulos: incompletos somem, os de índice em discardIdx somem,
// os demais sobem de Rank com as skills completadas e as missões zeradas.
export function applyRankUp(titles: Title[], rank: Rank, discardIdx: number[]): Title[] {
  const next = NEXT_RANK[rank]
  const s = rankUpStatus(rank, Infinity, titles)
  if (!next || !s.ready) throw new Error('Rank Up não liberado')
  const discard = new Set(discardIdx || [])
  if (discard.size !== s.mustDiscard || [...discard].some((i) => !isTitleComplete(titles[i])))
    throw new Error(`Escolha ${s.mustDiscard} título(s) concluído(s) para descartar`)
  const nSkills = RANK_SKILL_COUNTS[next]
  return titles
    .map((t, i) => ({ t, i }))
    .filter(({ t, i }) => isTitleComplete(t) && !discard.has(i))
    .map(({ t }) => {
      const skills: TitleSkill[] = t.skills.map((sk) => ({ ...sk }))
      for (let k = skills.length; k < nSkills; k++) skills.push({ name: `Skill ${k + 1}`, action: 'Passiva', cost: '', desc: '' })
      return { ...t, rank: next, skills, quests: [{ desc: '', total: 0, cur: 0 }] }
    })
}
