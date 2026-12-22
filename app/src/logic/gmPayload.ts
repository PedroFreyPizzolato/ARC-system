// Resumo da campanha que o jogador envia ao Mestre (V3 buildGMPayload, :5793).
import type { Sheet } from '../sheet/types'
import { caTotal } from './attrs'

// posições (a partir de 1) em que o subatributo foi escolhido
const picksOf = (picks: (string | null)[] | undefined, sub: string): number[] =>
  (picks || []).map((p, i) => (p === sub ? i + 1 : null)).filter((v): v is number => v !== null)

export function buildGMPayload(s: Sheet, playerName: string, now: number) {
  const titleNames = [...(s.titles || []).map((t) => t.name), ...(s.artifactTitles || []).map((t) => t.name + ' (Artefato)')].join(', ')

  return {
    _playerName: playerName,
    _lastSync: now,
    name: playerName,
    charName: s.fullName || s.name || '',
    nivel: s.nivel || 0,
    rank: s.rank || 'C',
    natureza: s.natureza || '',
    hpCur: s.hpCur || 0,
    hpMax: s.hpMax || 10,
    staCur: s.staCur || 0,
    staMax: s.staMax || 5,
    san: s.sanCur ?? 100,
    pi: s.pi || 0,
    ca: caTotal(s), // a V3 mandava `|| 10`: CA 0 chegava como 10 (diferença aceita nº 1)
    statusNeg: s.statusNeg || {},
    statusPos: s.statusPos || {},
    grace: s.grace || {},
    sin: s.sin || {},
    titles: titleNames,
    attrs: {
      corpo: { forca: picksOf(s.corpoPicks, 'forca'), vigor: picksOf(s.corpoPicks, 'vigor'), agilidade: picksOf(s.corpoPicks, 'agilidade') },
      mente: { habilidade: picksOf(s.mentePicks, 'habilidade'), sincronia: picksOf(s.mentePicks, 'sincronia'), intelecto: picksOf(s.mentePicks, 'intelecto') },
      alma: { conexao: picksOf(s.almaPicks, 'conexao'), entendimento: picksOf(s.almaPicks, 'entendimento') },
    },
    notes: '',
  }
}
