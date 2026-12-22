// Catálogo do Doc (ARSENAL): armas, implantes, itens e artefatos. Vem do Firebase/cache, então toda chave
// é opcional e todo valor pode ter outro tipo; o Firebase descarta listas vazias e null (daí os "|| []").
import type { Arsenal } from '../rules/embedded'

export type ArsenalItem = { name?: unknown; desc?: unknown }
export type ArsenalTrace = { titulo?: unknown; itens?: ArsenalItem[] }
export type ArsenalGroup = { nome?: unknown; tracos?: ArsenalTrace[] }
export type ArsenalCategory = { nome?: unknown; desc?: unknown; uso?: unknown; partes?: { nome?: unknown; desc?: unknown }[]; itens?: ArsenalItem[] }
export type ArsenalData = {
  armas?: { grupos?: ArsenalGroup[] }
  implantes?: { intro?: unknown[]; qualidades?: ArsenalItem[]; categorias?: ArsenalCategory[] }
  itens?: { intro?: unknown[]; categorias?: ArsenalCategory[] }
  artefatos?: { intro?: unknown[]; categorias?: ArsenalCategory[] }
}

// V3 _esc(s): null e undefined viram texto vazio
export const str = (v: unknown): string => (v == null ? '' : String(v))

const norm = (v: unknown) => str(v).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

// V3 _arsenalTraits (:4672): nomes de um traço do catálogo (ex.: Arquétipos do grupo "Corpo a corpo"),
// sem os "?" ainda não revelados.
export function arsenalTraits(arsenal: Arsenal | null, grupo: string, titulo: string): string[] {
  const g = ((arsenal as ArsenalData | null)?.armas?.grupos || []).find((x) => norm(x.nome).includes(grupo))
  const t = g && (g.tracos || []).find((x) => norm(x.titulo).startsWith(titulo))
  return t ? (t.itens || []).map((x) => str(x.name)).filter((x) => x && x !== '?') : []
}
