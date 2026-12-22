import { describe, expect, it } from 'vitest'
import type { Quest, Rank, Title } from '../sheet/types'
import { applyRankUp, isTitleComplete, rankUpStatus } from './rankup'

const Q = (cur: number, total: number): Quest => ({ desc: 'm', cur, total })
const T = (name: string, rank: Rank, quests: Quest[], nSkills = 1): Title => ({
  name, rank, quests,
  skills: Array.from({ length: nSkills }, (_, i) => ({ name: `${name}-sk${i}`, action: 'Passiva', cost: '', desc: '' })),
})
const done = (name: string, rank: Rank = 'C') => T(name, rank, [Q(3, 3)])
const open = (name: string, rank: Rank = 'C') => T(name, rank, [Q(1, 3)])

describe('rank up dos títulos', () => {
  it('título concluído = tem missão e todas com atual >= total > 0', () => {
    expect(isTitleComplete(T('a', 'C', [Q(3, 3), Q(5, 2)]))).toBe(true)
    expect(isTitleComplete(T('b', 'C', [Q(3, 3), Q(1, 2)]))).toBe(false)
    expect(isTitleComplete(T('c', 'C', []))).toBe(false) // sem missão não conta
    expect(isTitleComplete(T('d', 'C', [Q(0, 0)]))).toBe(false) // missão com total 0 não conta
  })

  it('C→B libera com 3 de 4 concluídos e nível 4', () => {
    const titles = [done('a'), done('b'), done('c'), open('d')]
    const s = rankUpStatus('C', 4, titles)
    expect([s.next, s.needed, s.done, s.reqLevel, s.ready, s.mustDiscard]).toEqual(['B', 3, 3, 4, true, 0])
  })

  it('bloqueia por nível mesmo com missões concluídas', () => {
    const s = rankUpStatus('C', 3, [done('a'), done('b'), done('c'), open('d')])
    expect(s.levelOk).toBe(false)
    expect(s.ready).toBe(false)
  })

  it('bloqueia com concluídos insuficientes (B→A precisa 2 de 3)', () => {
    const s = rankUpStatus('B', 20, [done('a', 'B'), open('b', 'B'), open('c', 'B')])
    expect([s.needed, s.done, s.ready]).toEqual([2, 1, false])
  })

  it('todos concluídos → precisa descartar 1', () => {
    const s = rankUpStatus('A', 20, [done('a', 'A'), done('b', 'A')])
    expect([s.next, s.ready, s.mustDiscard]).toEqual(['S', true, 1])
  })

  it('S e Z não sobem de Rank', () => {
    expect(rankUpStatus('S', 99, [done('a', 'S')]).next).toBe(null)
    expect(rankUpStatus('S', 99, [done('a', 'S')]).ready).toBe(false)
    expect(rankUpStatus('Z', 99, [done('a', 'Z')]).ready).toBe(false)
  })

  it('aplicar: incompleto some, concluídos sobem, skills completam, missões zeram', () => {
    const titles = [done('a'), open('b'), done('c'), done('d')]
    const out = applyRankUp(titles, 'C', [])
    expect(out.map((t) => t.name)).toEqual(['a', 'c', 'd'])
    expect(out.every((t) => t.rank === 'B')).toBe(true)
    expect(out[0].skills.map((s) => s.name)).toEqual(['a-sk0', 'Skill 2']) // mantém skill antiga e completa até 2
    expect(out[0].quests).toEqual([{ desc: '', total: 0, cur: 0 }])
    expect(titles[0].rank).toBe('C') // não muta a entrada (Desfazer depende disso)
  })

  it('aplicar com todos concluídos descarta o escolhido', () => {
    const out = applyRankUp([done('a', 'A'), done('b', 'A')], 'A', [0])
    expect(out.map((t) => [t.name, t.rank, t.skills.length])).toEqual([['b', 'S', 5]])
  })

  it('aplicar recusa descarte em quantidade errada', () => {
    expect(() => applyRankUp([done('a', 'A'), done('b', 'A')], 'A', [])).toThrow()
    expect(() => applyRankUp([done('a'), done('b'), done('c'), open('d')], 'C', [0])).toThrow()
  })

  it('precisa ter o conjunto completo de títulos: 3 concluídos de 3 não sobe de C', () => {
    const s = rankUpStatus('C', 20, [done('a'), done('b'), done('c')])
    expect([s.have, s.limit, s.haveAll, s.ready]).toEqual([3, 4, false, false])
    expect(() => applyRankUp([done('a'), done('b'), done('c')], 'C', [])).toThrow()
  })

  it('conjunto completo vale para B→A (3) e A→S (2)', () => {
    expect(rankUpStatus('B', 20, [done('a', 'B'), done('b', 'B')]).ready).toBe(false)
    expect(rankUpStatus('A', 20, [done('a', 'A')]).ready).toBe(false)
    expect(rankUpStatus('A', 20, [done('a', 'A'), open('b', 'A')]).ready).toBe(true)
  })
})
