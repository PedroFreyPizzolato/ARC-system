import type { Rank, Sheet, TitleSkill } from './types'

// Perícias da ficha (V3 :3276-3286). A V3 grava uma entrada para cada uma ao abrir a ficha.
// A Task 4 move a lista completa (com o subatributo de cada uma) para rules/embedded.ts.
const PERICIA_NAMES = [
  'Atletismo', 'Luta', 'Agarrar', 'Intimidação', 'Resistência', 'Tolerância', 'Fôlego', 'Postura',
  'Acrobacia', 'Furtividade', 'Reflexo', 'Desarme', 'Pontaria', 'Pilotagem', 'Artesanato', 'Operação',
  'Conhecimento', 'Investigação', 'Decifração', 'Tática', 'Alinhamento', 'Manipulação', 'Presença',
  'Canalização',
]

const RANKS: readonly string[] = ['C', 'B', 'A', 'S', 'Z']
const RANK_SKILL_COUNTS: Record<Rank, number> = { C: 1, B: 2, A: 3, S: 5, Z: 5 }
const EVO_SKILLS = [5, 4, 2] // skills por forma de um Título de Rank S: Base, Evolução, Super Evolução

// V3 :3669. S.rank pode vir de JSON importado: só aceita um Rank conhecido.
export function validRank(r: unknown): Rank {
  return typeof r === 'string' && RANKS.includes(r) ? (r as Rank) : 'C'
}

// V3 :3674 (`let S`) e :3962 (`defaults` do importChar), mais uma entrada por perícia: a V3 também
// as cria ao abrir, então a ficha nova já é um ponto fixo de normalizeLikeV3.
export const DEFAULT_SHEET: Sheet = {
  name: '', nivel: 0, natureza: '', classe: '', classeEsp: '', rank: 'C',
  hpCur: 0, hpMax: 10, hpTemp: 0, staCur: 0, staMax: 5, staTemp: 0, sanCur: 100, sanMax: 100,
  movimento: 8, stamRed: 0, pi: 0, comboSolo: 0, comboEquipe: 0, cobertura: 0,
  caArmadura: 0, caImplantes: 0, caOutros: 0,
  critMult: '2×', critMargin: 20, danoFisico: '1d6+Corpo', reducao: 0,
  actPadrao: 1, actBonus: 1, actMov: 1, actReacao: 1,
  falaMax: 1, falaCur: 1, coringaMax: 0, coringaCur: 0,
  deathSuc: 0, deathMort: 0,
  degradacao: [false, false, false, false],
  corpo: 0, mente: 0, alma: 0, corpoPicks: [], mentePicks: [], almaPicks: [],
  periciaTrained: Object.fromEntries(PERICIA_NAMES.map((n) => [n, false])),
  periciaExtra: Object.fromEntries(PERICIA_NAMES.map((n) => [n, 0])),
  weapons: [],
  implBli: [], implSup: [], implInf: [], implInt: [], artifacts: [],
  dotSang: { on: false, stacks: 0, dmg: '', dur: '' },
  dotQueim: { on: false, stacks: 0, dmg: '', dur: '' },
  dotEnv: { on: false, dmg: '', efeito: '' },
  dotExtras: [],
  statusNeg: {}, statusPos: {},
  titles: [], artifactTitles: [],
  fullName: '', age: '', gender: '', height: '', weight: '', hair: '', eyes: '', skin: '', marks: '', photo: '',
  personality: '', dream: '', bonds: '', qualities: '', flaws: '',
  classeGeralSel: '', classeEspSel: '',
  multiclass: [{ cls: '', sk: -1 }, { cls: '', sk: -1 }],
  classSkillAcquired: {},
  inventory: [], relations: [], notes: '',
}

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const rec = (v: unknown): Obj => (isObj(v) ? v : {})
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

// ── O que a V3 faz ao abrir a ficha ────────────────────────────────────────────────────────
// init() (V3 :3781) joga a ficha nos campos da tela (loadDOM) e lê tudo de volta (collectState,
// :3845). Os campos da tela filtram os valores: um <input type=number> descarta texto que não é
// número, um <input type=text> descarta quebras de linha, e um campo vazio vira o padrão (`||`).
// normalizeLikeV3 reproduz esse filtro sem tela. Os desvios conscientes estão em
// docs/superpowers/specs/2026-12-21-ficha-react-diferencas.md.

const NUMBER_RE = /^-?(\d+|\d*\.\d+)([eE][+-]?\d+)?$/

// valor de um <input type=number> depois de receber `v`: '' quando não é um número válido
function numInput(v: unknown): string {
  if (v == null) return ''
  const t = String(v)
  return NUMBER_RE.test(t) ? t : ''
}
// `+gv(id)`: campo vazio ou inválido dá 0
const num = (v: unknown): number => +numInput(v)
// `<input type=text>`: sem quebras de linha. null deixa o valor que a tela já tinha (`dflt`)
const txt = (v: unknown, dflt = ''): string => (v == null ? dflt : String(v).replace(/[\r\n]/g, ''))
// `<textarea>`: o navegador troca \r\n e \r por \n
const area = (v: unknown): string => (v == null ? '' : String(v).replace(/\r\n?/g, '\n'))

// `+gv(id) || padrão`: a V3 troca 0 pelo padrão em todos estes campos
const NUM_OR_DEFAULT: [string, number][] = [
  ['hpCur', 0], ['hpMax', 10], ['hpTemp', 0], ['staCur', 0], ['staMax', 5], ['staTemp', 0], ['sanMax', 100],
  ['movimento', 8], ['stamRed', 0], ['caArmadura', 0], ['caImplantes', 0], ['caOutros', 0],
  ['critMargin', 20], ['reducao', 0], ['coringaMax', 0],
]
// Estes campos têm `min="0"` na tela, ou seja, 0 é um valor válido, mas a V3 também os trocava
// pelo padrão. Aqui o 0 fica (diferença aceita nº 4); só campo vazio ou inválido vira o padrão.
const NUM_KEEP_ZERO: [string, number][] = [
  ['actPadrao', 1], ['actBonus', 1], ['actMov', 1], ['actReacao', 1], ['falaMax', 1],
]

function record(v: unknown): Obj {
  return { ...rec(v) }
}

function fixPicks(picks: unknown, value: unknown): (string | null)[] {
  const val = Number(value) || 0
  let out = list(picks) as (string | null)[]
  while (out.length < val) out = [...out, null]
  if (out.length > val) out = out.slice(0, val)
  return out
}

function fillSkills(skills: unknown, count: number): TitleSkill[] {
  const out = [...list(skills)] as TitleSkill[]
  for (let k = out.length; k < count; k++) out.push({ name: `Skill ${k + 1}`, action: 'Passiva', cost: '', desc: '' })
  return out
}

const titleEvo = (t: unknown): number => Math.min(2, Math.max(0, parseInt(String(rec(t).evo), 10) || 0))

export function normalizeLikeV3(s: Sheet): Sheet {
  const o: Obj = { ...s }

  // texto, número e listas simples
  o.name = txt(s.name)
  o.natureza = s.natureza == null ? '' : String(s.natureza)
  o.classe = s.classe == null ? '' : String(s.classe)
  o.rank = validRank(s.rank)
  for (const [k, d] of NUM_OR_DEFAULT) o[k] = num(s[k]) || d
  for (const [k, d] of NUM_KEEP_ZERO) o[k] = numInput(s[k]) === '' ? d : num(s[k])
  o.sanCur = numInput(s.sanCur) === '' ? 100 : num(s.sanCur) // 0 é válido; só campo vazio vira 100
  o.critMult = txt(s.critMult, '2×')
  o.danoFisico = txt(s.danoFisico, '1d6+Corpo')
  for (const k of ['fullName', 'gender', 'hair', 'eyes', 'skin', 'marks']) o[k] = txt(s[k])
  for (const k of ['age', 'height', 'weight']) o[k] = numInput(s[k])
  for (const k of ['personality', 'dream', 'bonds', 'qualities', 'flaws', 'notes']) o[k] = area(s[k])

  // DoT: a tela só devolve dano e duração; o resto vem do que estava salvo
  o.dotSang = { ...clone(DEFAULT_SHEET.dotSang), ...record(s.dotSang), dmg: txt(rec(s.dotSang).dmg), dur: txt(rec(s.dotSang).dur) }
  o.dotQueim = { ...clone(DEFAULT_SHEET.dotQueim), ...record(s.dotQueim), dmg: txt(rec(s.dotQueim).dmg), dur: txt(rec(s.dotQueim).dur) }
  o.dotEnv = { ...clone(DEFAULT_SHEET.dotEnv), ...record(s.dotEnv), dmg: txt(rec(s.dotEnv).dmg), efeito: txt(rec(s.dotEnv).efeito) }

  // perícias: uma entrada para cada (as de nome desconhecido ficam)
  const trained: Obj = { ...rec(s.periciaTrained) }
  const extra: Obj = { ...rec(s.periciaExtra) }
  for (const p of PERICIA_NAMES) {
    trained[p] = !!trained[p]
    extra[p] = num(extra[p])
  }
  o.periciaTrained = trained
  o.periciaExtra = extra

  // listas: cada linha volta com todos os campos e sem os de fora
  o.weapons = list(s.weapons).map((x) => {
    const w = rec(x)
    return {
      name: txt(w.name), dmg: txt(w.dmg), crit: txt(w.crit || 20) || '20', kind: txt(w.kind || ''),
      arquetipo: txt(w.arquetipo || ''), identidade: txt(w.identidade || ''), perfil: txt(w.perfil || ''),
      category: txt(w.category || 'Normal'), type: txt(w.type || 'Balístico'),
      durCur: numInput(w.durCur), durMax: numInput(w.durMax),
    }
  })
  for (const k of ['implBli', 'implSup', 'implInf', 'implInt']) {
    o[k] = list(s[k]).map((x) => {
      const im = rec(x)
      return {
        name: txt(im.name || ''), qual: txt(im.qual || ''), membro: txt(im.membro || ''), eff: area(im.eff || ''),
        durCur: numInput(im.durCur), durMax: numInput(im.durMax),
      }
    })
  }
  o.artifacts = list(s.artifacts).map((x) => {
    const a = rec(x)
    return { name: txt(a.name || ''), cat: txt(a.cat || ''), decifrado: !!a.decifrado, desc: area(a.desc || '') }
  })
  // `on` não tem controle na tela da V3, que o devolvia sempre falso
  o.dotExtras = list(s.dotExtras).map((x) => {
    const e = rec(x)
    return { effect: txt(e.effect), type: txt(e.type) || 'neg', dur: txt(e.dur), on: false }
  })
  o.inventory = list(s.inventory).map((x) => {
    const i = rec(x)
    return {
      name: txt(i.name), type: txt(i.type) || 'Arma', dmg: txt(i.dmg), action: txt(i.action) || 'Passiva',
      qty: numInput(i.qty || 1), desc: area(i.desc),
    }
  })
  o.relations = list(s.relations).map((x) => {
    const r = rec(x)
    return { name: txt(r.name), rel: txt(r.rel) || 'Aliado', desc: txt(r.desc) }
  })

  // multiclasse: a tela mostra 2 espaços; os dois primeiros são reescritos e os demais ficam como estão.
  // Skill só existe com classe escolhida.
  const mc = list(s.multiclass).slice()
  for (let i = 0; i < 2; i++) {
    const e = rec(mc[i] ?? { cls: '', sk: -1 })
    const cls = txt(e.cls)
    const sk = e.sk
    mc[i] = { ...e, cls, sk: cls && typeof sk === 'number' && Number.isInteger(sk) && sk >= 0 ? sk : -1 }
  }
  o.multiclass = mc

  // updateAttrPicks (V3 :4096): a lista de escolhas acompanha o valor do atributo
  o.corpoPicks = fixPicks(s.corpoPicks, s.corpo)
  o.mentePicks = fixPicks(s.mentePicks, s.mente)
  o.almaPicks = fixPicks(s.almaPicks, s.alma)

  // renderTitles / renderArtifactTitles (V3 :5283, :5314): completam as skills que faltam
  const rank = validRank(s.rank)
  o.titles = list(s.titles).map((t) => {
    const title = record(t)
    return rank === 'S' ? { ...title, skills: fillSkills(title.skills, EVO_SKILLS[titleEvo(title)]) } : title
  })
  o.artifactTitles = list(s.artifactTitles).map((t) => {
    const title = record(t)
    return { ...title, skills: fillSkills(title.skills, RANK_SKILL_COUNTS[rank]) }
  })

  return o as Sheet
}

// Garante o tipo de cada chave que a V3 espera ser lista ou objeto (a V3 travava na abertura com `null` ali).
function shape(raw: Obj): Obj {
  const out: Obj = { ...raw }
  for (const [k, d] of Object.entries(DEFAULT_SHEET)) {
    if (Array.isArray(d) && !Array.isArray(out[k])) out[k] = clone(d)
    else if (isObj(d) && !isObj(out[k])) out[k] = clone(d)
  }
  return out
}

// V3 init() :3784 e importChar() :3981: `{ ...padrão, ...salvo }`, com o Rank validado.
export function loadSheet(json: string | null): Sheet {
  let saved: Obj = {}
  try {
    const parsed: unknown = json ? JSON.parse(json) : null
    if (isObj(parsed)) saved = parsed
  } catch {
    /* JSON inválido: começa uma ficha nova, como a V3 */
  }
  const merged = shape({ ...clone(DEFAULT_SHEET), ...saved })
  merged.rank = validRank(merged.rank)
  return normalizeLikeV3(merged as Sheet)
}
