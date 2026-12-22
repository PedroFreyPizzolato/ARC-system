// Penalidades por durabilidade faltando (V3 :4608, seção "Durabilidade de Equipamentos" do Doc).
export type DurKind = 'weapon' | 'implant'

const DUR_PENALTY: Record<DurKind, (m: number) => string> = {
  weapon: (m) => `-${m * 10}% de dano total e -${m} no acerto`,
  implant: (m) => `${m * 10}% de chance de falhar ao ativar`,
}
export const DUR_BROKEN = 'QUEBRADO — inutilizável até ser consertado'

type DurValue = string | number | null | undefined

// 0 de durabilidade quebra o equipamento (Doc): a penalidade numérica some,
// vira só o aviso de que está inutilizável.
export function durPenaltyInfo(kind: DurKind, cur: DurValue, max: DurValue): { text: string; broken: boolean } {
  if (cur === '' || cur == null || max === '' || max == null) return { text: '', broken: false }
  const c = +cur || 0
  const mx = +max || 0
  if (mx > 0 && c <= 0) return { text: DUR_BROKEN, broken: true }
  const miss = Math.max(0, mx - c)
  return { text: miss > 0 ? DUR_PENALTY[kind](miss) : '', broken: false }
}
