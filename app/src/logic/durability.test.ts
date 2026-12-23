import { describe, expect, it } from 'vitest'
import { durPenaltyInfo } from './durability'

describe('durabilidade', () => {
  it('sem valores, sem penalidade', () => {
    expect(durPenaltyInfo('weapon', '', '5')).toEqual({ text: '', broken: false })
    expect(durPenaltyInfo('weapon', '3', '')).toEqual({ text: '', broken: false })
    expect(durPenaltyInfo('implant', null, undefined)).toEqual({ text: '', broken: false })
  })

  it('cheia, sem penalidade', () => {
    expect(durPenaltyInfo('weapon', '5', '5')).toEqual({ text: '', broken: false })
  })

  it('arma: 10% de dano e 1 de acerto por ponto faltando', () => {
    expect(durPenaltyInfo('weapon', '3', '5')).toEqual({ text: '-20% de dano total e -2 no acerto', broken: false })
  })

  it('implante: 10% de falha por ponto faltando', () => {
    expect(durPenaltyInfo('implant', '4', '5')).toEqual({ text: '10% de chance de falhar ao ativar', broken: false })
  })

  it('0 de durabilidade quebra o equipamento', () => {
    expect(durPenaltyInfo('weapon', '0', '5')).toEqual({ text: 'QUEBRADO — inutilizável até ser consertado', broken: true })
    expect(durPenaltyInfo('implant', 0, 5).broken).toBe(true)
  })

  it('máximo 0 não quebra', () => {
    expect(durPenaltyInfo('weapon', '0', '0')).toEqual({ text: '', broken: false })
  })
})
