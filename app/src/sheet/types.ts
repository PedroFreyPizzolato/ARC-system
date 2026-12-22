// Formato da ficha: as mesmas chaves, tipos e padrões do `S` da V3 (ARC_System_V3.html :3674).
// O index signature guarda chaves que o app não conhece (ficha antiga, campos do Mestre): elas
// nunca são apagadas ao carregar nem ao salvar.

export type Rank = 'C' | 'B' | 'A' | 'S' | 'Z'

export interface TitleSkill {
  name: string
  action: string
  cost: string
  desc: string
}

export interface Quest {
  desc: string
  total: number
  cur: number
}

export interface Title {
  name: string
  rank: Rank
  skills: TitleSkill[]
  quests: Quest[]
  evo?: number
  evoNames?: Record<string, string>
}

// Título de Artefato Mítico: segue o Rank do personagem, por isso não tem `rank` nem missões.
export interface ArtifactTitle {
  name: string
  skills: TitleSkill[]
}

export interface Weapon {
  name: string
  dmg: string
  crit: string
  kind: string
  arquetipo: string
  identidade: string
  perfil: string
  category: string
  type: string
  durCur: string
  durMax: string
}

export interface Implant {
  name: string
  qual: string
  membro: string
  eff: string
  // texto da caixa de IMPLANTES DETALHADOS (aba Personagem); só existe depois que a pessoa digita
  detail?: string
  durCur: string
  durMax: string
}

export interface Artifact {
  name: string
  cat: string
  decifrado: boolean
  desc: string
}

export interface Dot {
  on: boolean
  stacks: number
  dmg: string
  dur: string
}

export interface DotEnv {
  on: boolean
  dmg: string
  efeito: string
}

export interface DotExtra {
  effect: string
  type: string // 'neg' | 'pos'
  dur: string
  on: boolean
}

export interface MultiClass {
  cls: string
  sk: number // índice da skill na classe; -1 = nenhuma
}

export interface InventoryItem {
  name: string
  type: string
  dmg: string
  action: string
  qty: string
  desc: string
}

export interface Relation {
  name: string
  rel: string
  desc: string
}

export interface Sheet {
  name: string
  nivel: number
  natureza: string
  classe: string
  classeEsp: string
  rank: Rank
  hpCur: number
  hpMax: number
  hpTemp: number
  staCur: number
  staMax: number
  staTemp: number
  sanCur: number
  sanMax: number
  movimento: number
  stamRed: number
  pi: number
  comboSolo: number
  comboEquipe: number
  cobertura: number
  caArmadura: number
  caImplantes: number
  caOutros: number
  critMult: string
  critMargin: number
  danoFisico: string
  reducao: number
  actPadrao: number
  actBonus: number
  actMov: number
  actReacao: number
  falaMax: number
  falaCur: number
  coringaMax: number
  coringaCur: number
  deathSuc: number
  deathMort: number
  degradacao: boolean[]
  corpo: number
  mente: number
  alma: number
  corpoPicks: (string | null)[]
  mentePicks: (string | null)[]
  almaPicks: (string | null)[]
  periciaTrained: Record<string, boolean>
  periciaExtra: Record<string, number>
  weapons: Weapon[]
  implBli: Implant[]
  implSup: Implant[]
  implInf: Implant[]
  implInt: Implant[]
  artifacts: Artifact[]
  dotSang: Dot
  dotQueim: Dot
  dotEnv: DotEnv
  dotExtras: DotExtra[]
  statusNeg: Record<string, unknown>
  statusPos: Record<string, unknown>
  titles: Title[]
  artifactTitles: ArtifactTitle[]
  fullName: string
  age: string
  gender: string
  height: string
  weight: string
  hair: string
  eyes: string
  skin: string
  marks: string
  photo: string
  personality: string
  dream: string
  bonds: string
  qualities: string
  flaws: string
  classeGeralSel: string
  classeEspSel: string
  multiclass: MultiClass[]
  classSkillAcquired: Record<string, boolean>
  inventory: InventoryItem[]
  relations: Relation[]
  notes: string
  [k: string]: unknown
}
