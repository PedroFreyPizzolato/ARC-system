import { describe, expect, it } from 'vitest'
import { DEFAULT_SHEET } from '../sheet/defaults'
import type { Sheet } from '../sheet/types'
import { attrBonus, bonus, caTotal, computeAttrCost, fmtBonus, getAttrPoints, getSubCount, periciaBonus } from './attrs'

const sheet = (o: Partial<Sheet>): Sheet => ({ ...DEFAULT_SHEET, ...o })

describe('atributos', () => {
  it('custo: 1 ponto até o 7, 2 pontos do 8 ao 10', () => {
    expect(computeAttrCost(7)).toBe(7)
    expect(computeAttrCost(10)).toBe(13)
    expect(computeAttrCost(0)).toBe(0)
  })

  it('pontos disponíveis: nível + 1 menos o gasto', () => {
    expect(getAttrPoints(sheet({ nivel: 3, corpo: 2 }))).toBe(2)
    expect(getAttrPoints(sheet({ nivel: 0 }))).toBe(1)
  })

  it('bônus do atributo: metade + picks do 8º em diante (corpo e mente)', () => {
    const picks: (string | null)[] = ['forca', 'forca', 'vigor', 'vigor', 'agilidade', 'agilidade', 'forca', 'vigor']
    expect(attrBonus(sheet({ corpo: 8, corpoPicks: picks }), 'corpo')).toBe(5)
    expect(attrBonus(sheet({ corpo: 8, corpoPicks: picks.slice(0, 7).concat(null) }), 'corpo')).toBe(4)
    expect(attrBonus(sheet({ alma: 9, almaPicks: Array(9).fill('conexao') }), 'alma')).toBe(4)
  })

  it('formatação de bônus', () => {
    expect(fmtBonus(3)).toBe('+3')
    expect(fmtBonus(0)).toBe('+0')
    expect(fmtBonus(-2)).toBe('-2')
    expect(bonus(7)).toBe('+3')
    expect(bonus(0)).toBe('+0')
  })

  it('getSubCount conta as escolhas do subatributo no atributo pai', () => {
    const s = sheet({ corpo: 3, corpoPicks: ['forca', 'vigor', 'forca'] })
    expect(getSubCount(s, 'forca')).toBe(2)
    expect(getSubCount(s, 'vigor')).toBe(1)
    expect(getSubCount(s, 'conexao')).toBe(0)
    expect(getSubCount(s, 'inexistente')).toBe(0)
  })

  it('CA: Brutamontes sem nada dá 8; demais naturezas 10', () => {
    expect(caTotal(sheet({ natureza: 'Brutamontes' }))).toBe(8)
    expect(caTotal(sheet({ natureza: 'Humano' }))).toBe(10)
  })

  it('CA soma bônus de corpo e mente, implantes e outros, e subtrai a armadura', () => {
    const s = sheet({ natureza: 'Humano', corpo: 4, mente: 2, caImplantes: 1, caOutros: 2, caArmadura: 3 })
    expect(caTotal(s)).toBe(10 + 2 + 1 + 1 - 3 + 2)
  })

  it('CA pode zerar', () => {
    expect(caTotal(sheet({ natureza: 'Humano', caArmadura: 10 }))).toBe(0)
  })

  it('perícia: 3 por escolha; treinada multiplica a base por 1,5 (arredonda para baixo) e soma o extra', () => {
    const s = sheet({ corpo: 3, corpoPicks: ['forca', 'forca', 'forca'], periciaExtra: { Luta: 2 } })
    expect(periciaBonus(s, { name: 'Luta', sub: 'forca' })).toBe(9 + 2)
    expect(periciaBonus({ ...s, periciaTrained: { Luta: true } }, { name: 'Luta', sub: 'forca' })).toBe(13 + 2)
    expect(periciaBonus(s, { name: 'Atletismo', sub: 'vigor' })).toBe(0)
  })
})
