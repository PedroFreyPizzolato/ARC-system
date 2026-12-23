import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'
import { EMBEDDED_RULES as E, type Rules } from './embedded'
import { mergeRules } from './merge'

function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object') {
    Object.values(o).forEach(deepFreeze)
    Object.freeze(o)
  }
  return o
}
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))

const skill = { name: 'X', action: 'Passiva', cost: null, desc: 'x' }

describe('mergeRules', () => {
  it('dados vazios, nulos ou inválidos devolvem as regras embutidas', () => {
    expect(mergeRules(E, {})).toEqual(E)
    expect(mergeRules(E, null)).toEqual(E)
    expect(mergeRules(E, 'lixo')).toEqual(E)
  })

  it('classes vazio mantém CLASS_DATA; classes preenchido troca', () => {
    expect(mergeRules(E, { classes: {} }).CLASS_DATA).toEqual(E.CLASS_DATA)
    const classes = { Nova: { type: 'geral', skills: [skill], ultimate: skill } }
    expect(mergeRules(E, { classes }).CLASS_DATA).toEqual(classes)
  })

  it('subattrs só com forca troca SUBATTR_SKILLS e mantém o de alma', () => {
    const r = mergeRules(E, { subattrs: { forca: [skill] } })
    expect(r.SUBATTR_SKILLS).toEqual({ forca: [skill] })
    expect(r.SUBATTR_SKILLS_ALMA).toEqual(E.SUBATTR_SKILLS_ALMA)
  })

  it('subattrs só com alma troca só o de alma; chaves desconhecidas e vazias são ignoradas', () => {
    const r = mergeRules(E, { subattrs: { conexao: [skill], lixo: [skill], vigor: null } })
    expect(r.SUBATTR_SKILLS_ALMA).toEqual({ conexao: [skill] })
    expect(r.SUBATTR_SKILLS).toEqual(E.SUBATTR_SKILLS)
  })

  it('status.natures.Humano.hp só troca hp (só atualiza naturezas que já existem)', () => {
    const r = mergeRules(E, { status: { natures: { Humano: { hp: 'x' } } } })
    expect(r.NATURE_DATA).toEqual(E.NATURE_DATA)
    expect(Object.keys(r.NATURE_DATA)).not.toContain('Humano')

    const nat = Object.keys(E.NATURE_DATA)[0]
    const r2 = mergeRules(E, { status: { natures: { [nat]: { hp: 'novo hp', extra: 'ignorado' } } } })
    expect(r2.NATURE_DATA[nat]).toEqual({ ...E.NATURE_DATA[nat], hp: 'novo hp' })
    expect('extra' in r2.NATURE_DATA[nat]).toBe(false)
    expect(r2.NATURE_DATA[nat].sta).toBe(E.NATURE_DATA[nat].sta)
  })

  it('natures aplica os 5 campos (hp, sta, buff, debuff, habUnica)', () => {
    const nat = Object.keys(E.NATURE_DATA)[1]
    const habUnica = { ...skill, name: 'Nova' }
    const novo = { hp: 'h', sta: 's', buff: 'b', debuff: 'd', habUnica }
    const r = mergeRules(E, { status: { natures: { [nat]: novo } } })
    expect(r.NATURE_DATA[nat]).toEqual(novo)
  })

  it('status.sanity vazio mantém SAN_TIERS; preenchido troca', () => {
    expect(mergeRules(E, { status: { sanity: [] } }).SAN_TIERS).toEqual(E.SAN_TIERS)
    const sanity = [{ label: '0', min: 0, max: 0, desc: 'd' }]
    expect(mergeRules(E, { status: { sanity } }).SAN_TIERS).toEqual(sanity)
  })

  it('systems faz mesclagem rasa: troca as seções enviadas e mantém as outras', () => {
    const critico = { intro: 'novo', items: [] }
    const r = mergeRules(E, { systems: { critico } })
    expect(r.SYSTEMS.critico).toEqual(critico)
    expect(r.SYSTEMS.durabilidade).toEqual(E.SYSTEMS.durabilidade)
    expect(r.STATUS_NEG).toEqual(E.STATUS_NEG)
    expect(r.STATUS_POS).toEqual(E.STATUS_POS)
  })

  it('efeitosNegativos.items vira STATUS_NEG e preenche STATUS_DESC (positivos idem)', () => {
    const r = mergeRules(E, {
      systems: {
        efeitosNegativos: { items: [{ name: 'Lento', desc: 'devagar' }, { name: 'Morrendo', desc: 'novo texto' }] },
        efeitosPositivos: { items: [{ name: 'Forte', desc: 'forte' }] },
      },
    })
    expect(r.STATUS_NEG).toEqual(['Lento', 'Morrendo'])
    expect(r.STATUS_POS).toEqual(['Forte'])
    expect(r.STATUS_DESC.Lento).toBe('devagar')
    expect(r.STATUS_DESC.Morrendo).toBe('novo texto')
    expect(r.STATUS_DESC.Forte).toBe('forte')
    expect(r.STATUS_DESC.Quebrado).toBe(E.STATUS_DESC.Quebrado) // os antigos continuam
  })

  it('efeitos com items vazio ou ausente não mexem em STATUS_*', () => {
    const r = mergeRules(E, { systems: { efeitosNegativos: { items: [] }, efeitosPositivos: {} } })
    expect(r.STATUS_NEG).toEqual(E.STATUS_NEG)
    expect(r.STATUS_POS).toEqual(E.STATUS_POS)
    expect(r.STATUS_DESC).toEqual(E.STATUS_DESC)
  })

  it('actions precisa de desc ou columns não vazias', () => {
    expect(mergeRules(E, { actions: {} }).ACTIONS).toEqual(E.ACTIONS)
    expect(mergeRules(E, { actions: { columns: {} } }).ACTIONS).toEqual(E.ACTIONS)
    const a = { desc: 'novo', columns: {} }
    expect(mergeRules(E, { actions: a }).ACTIONS).toEqual(a)
    const b = { desc: '', columns: { ofensivas: { intro: null, items: [] } } }
    expect(mergeRules(E, { actions: b }).ACTIONS).toEqual(b)
  })

  it('items define ARSENAL (vazio não)', () => {
    expect(E.ARSENAL).toBeNull()
    expect(mergeRules(E, { items: {} }).ARSENAL).toBeNull()
    const items = { armas: [{ name: 'Faca' }] }
    expect(mergeRules(E, { items }).ARSENAL).toEqual(items)
  })

  it('não muta a base (congelada em profundidade) nem a deixa compartilhar o que mudou', () => {
    const frozen = deepFreeze(clone(E))
    const nat = Object.keys(frozen.NATURE_DATA)[0]
    const r: Rules = mergeRules(frozen, {
      classes: { Nova: { type: 'geral', skills: [skill], ultimate: skill } },
      subattrs: { forca: [skill], conexao: [skill] },
      status: { natures: { [nat]: { hp: 'h' } }, sanity: [{ label: '0', min: 0, max: 0, desc: 'd' }] },
      systems: { efeitosNegativos: { items: [{ name: 'Lento', desc: 'devagar' }] }, critico: { intro: 'n', items: [] } },
      actions: { desc: 'novo', columns: {} },
      items: { armas: [] },
    })
    expect(frozen).toEqual(E)
    expect(r.NATURE_DATA[nat].hp).toBe('h')
    expect(r.NATURE_DATA).not.toBe(frozen.NATURE_DATA)
    expect(r.STATUS_DESC).not.toBe(frozen.STATUS_DESC)
    expect(frozen.STATUS_DESC.Lento).toBeUndefined()
  })

  it('aceita os formatos reais que o parser do Doc grava no Firebase (fixtures.js)', () => {
    const require = createRequire(import.meta.url)
    const parser = require('../../../tools/rules-parser/parser.js')
    const fx = require('../../../tools/rules-parser/fixtures.js')
    // mesmo formato que Ponte.gs grava em arc_rules
    const st = parser.parseStatus(fx.SAMPLE_STATUS)
    const data = clone({
      classes: parser.parseClasses(fx.SAMPLE).classes,
      subattrs: parser.parseSubattrs(fx.SAMPLE_SUBATTR).subattrs,
      status: { natures: st.natures, sanity: st.sanity },
      systems: parser.parseSystems(fx.SAMPLE_SYSTEMS).systems,
      actions: parser.parseActions(fx.SAMPLE_ACTIONS).actions,
      items: parser.parseItems(fx.SAMPLE_ITEMS).items,
    })
    const r = mergeRules(deepFreeze(clone(E)), data)
    expect(Object.keys(r.CLASS_DATA)).toEqual(Object.keys(data.classes))
    expect(r.SUBATTR_SKILLS.forca).toEqual(data.subattrs.forca)
    expect(r.ARSENAL).toEqual(data.items)
    expect(r.ACTIONS).toEqual(data.actions)
    for (const k of Object.keys(data.systems)) expect(r.SYSTEMS[k]).toEqual(data.systems[k])
  })
})
