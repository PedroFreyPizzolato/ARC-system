import type { ActionsData, ClassData, Nature, Rules, SanTier, SubSkills, Systems } from './embedded'

// Mesma mesclagem de loadRules (V3 :3728-3755), mas pura: devolve novas regras e não toca em `base`.
// O que muda é copiado (a V3 mutava NATURE_DATA e STATUS_DESC no lugar).
type Obj = Record<string, unknown>
type RawNature = Partial<Nature>
type RawItem = { name: string; desc: string }
type RawSection = { items?: RawItem[] }
type RawRules = {
  classes?: ClassData
  subattrs?: SubSkills
  status?: { natures?: Record<string, RawNature | null>; sanity?: SanTier[] }
  systems?: Systems & { efeitosNegativos?: RawSection; efeitosPositivos?: RawSection }
  actions?: Partial<ActionsData>
  items?: Obj
}

const SUB_CM = ['forca', 'vigor', 'agilidade', 'habilidade', 'sincronia', 'intelecto']
const SUB_ALMA = ['conexao', 'entendimento']
const NATURE_FIELDS = ['hp', 'sta', 'buff', 'debuff', 'habUnica'] as const

const isNonEmptyObj = (o: unknown): o is Obj =>
  !!o && typeof o === 'object' && Object.keys(o).length > 0

function pick(obj: Obj, keys: string[]): SubSkills {
  const o: SubSkills = {}
  for (const k of keys) if (obj[k]) o[k] = obj[k] as SubSkills[string]
  return o
}

export function mergeRules(base: Rules, data: unknown): Rules {
  const d = (data && typeof data === 'object' ? data : {}) as RawRules
  const r: Rules = { ...base }

  if (isNonEmptyObj(d.classes)) r.CLASS_DATA = d.classes
  if (isNonEmptyObj(d.subattrs)) {
    const cm = pick(d.subattrs, SUB_CM)
    const al = pick(d.subattrs, SUB_ALMA)
    if (isNonEmptyObj(cm)) r.SUBATTR_SKILLS = cm
    if (isNonEmptyObj(al)) r.SUBATTR_SKILLS_ALMA = al
  }

  const natures = d.status?.natures
  if (isNonEmptyObj(natures)) {
    r.NATURE_DATA = structuredClone(base.NATURE_DATA)
    for (const nat of Object.keys(natures)) {
      const s = natures[nat]
      if (!r.NATURE_DATA[nat] || !s) continue // só atualiza naturezas que já existem
      for (const f of NATURE_FIELDS) if (s[f]) Object.assign(r.NATURE_DATA[nat], { [f]: s[f] })
    }
  }
  if (Array.isArray(d.status?.sanity) && d.status.sanity.length) r.SAN_TIERS = d.status.sanity

  if (isNonEmptyObj(d.systems)) {
    r.SYSTEMS = { ...base.SYSTEMS, ...d.systems }
    r.STATUS_DESC = { ...base.STATUS_DESC }
    // Efeitos neg/pos: nomes viram as listas dos dropdowns; descrições alimentam STATUS_DESC.
    const en = d.systems.efeitosNegativos
    const ep = d.systems.efeitosPositivos
    if (en?.items?.length) {
      r.STATUS_NEG = en.items.map((i) => i.name)
      for (const i of en.items) r.STATUS_DESC[i.name] = i.desc
    }
    if (ep?.items?.length) {
      r.STATUS_POS = ep.items.map((i) => i.name)
      for (const i of ep.items) r.STATUS_DESC[i.name] = i.desc
    }
  }

  const a = d.actions
  if (a && (a.desc || isNonEmptyObj(a.columns))) r.ACTIONS = a as ActionsData
  if (isNonEmptyObj(d.items)) r.ARSENAL = d.items
  return r
}
