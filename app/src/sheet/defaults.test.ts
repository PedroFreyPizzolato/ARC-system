import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEFAULT_SHEET, loadSheet, normalizeLikeV3, validRank } from './defaults'
import type { Sheet } from './types'

interface Capture {
  saved: Sheet
  payload: object
}

interface Fixture {
  name: string
  raw: string
  v3: Capture
  /** campos em que o app novo, de propósito, não repete a V3 (ver o arquivo de diferenças) */
  exceptions: Partial<Sheet>
}

// V3 troca 0 por 1 em `actPadrao`, `actBonus`, `actMov`, `actReacao` e `falaMax` (diferença aceita
// nº 4): o app novo mantém o 0 digitado.
const EXCEPTIONS: Record<string, Partial<Sheet>> = {
  normaliza: { actPadrao: 0, actReacao: 0, falaMax: 0 },
}

function readFixtures(dir: string): Fixture[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json') && !f.endsWith('.v3.json'))
    .filter((f) => existsSync(join(dir, f.replace(/\.json$/, '.v3.json'))))
    .map((f) => {
      const name = f.replace(/\.json$/, '')
      return {
        name,
        raw: readFileSync(join(dir, f), 'utf8'),
        v3: JSON.parse(readFileSync(join(dir, `${name}.v3.json`), 'utf8')) as Capture,
        exceptions: EXCEPTIONS[name] ?? {},
      }
    })
}

const root = import.meta.dirname
// fixtures-local/ guarda fichas reais e fica fora do git: sem a pasta (CI, outra máquina), só as sintéticas rodam
const fixtures = [
  ...readFixtures(join(root, '../test/fixtures')),
  ...readFixtures(join(root, '../../../fixtures-local')),
]

describe('referência da V3', () => {
  it('há fixtures com captura da V3', () => {
    expect(fixtures.map((f) => f.name)).toEqual(expect.arrayContaining(['vazia', 'completa', 'zeros', 'aspas', 'legado']))
  })

  describe.each(fixtures.map((f) => [f.name, f] as const))('%s', (_name, f) => {
    it('salvo sem editar é igual ao que a V3 salva', () => {
      expect(normalizeLikeV3(loadSheet(f.raw))).toEqual({ ...f.v3.saved, ...f.exceptions })
    })

    it('ida e volta é estável', () => {
      const once = loadSheet(f.raw)
      expect(loadSheet(JSON.stringify(once))).toEqual(once)
    })
  })
})

describe('loadSheet', () => {
  it('sem nada salvo, é a ficha padrão', () => {
    expect(loadSheet(null)).toEqual(DEFAULT_SHEET)
  })

  it('JSON inválido começa uma ficha nova', () => {
    expect(loadSheet('lixo')).toEqual(DEFAULT_SHEET)
    expect(loadSheet('[1,2]')).toEqual(DEFAULT_SHEET)
    expect(loadSheet('"texto"')).toEqual(DEFAULT_SHEET)
  })

  it('não devolve o objeto padrão: mexer na ficha não estraga o padrão', () => {
    const a = loadSheet(null)
    a.weapons.push({} as never)
    a.dotSang.dmg = 'x'
    expect(loadSheet(null)).toEqual(DEFAULT_SHEET)
    expect(DEFAULT_SHEET.weapons).toEqual([])
  })

  it('a ficha padrão já é o que a V3 salva ao abrir uma ficha vazia', () => {
    const vazia = fixtures.find((f) => f.name === 'vazia')!
    expect(vazia.v3.saved).toEqual(DEFAULT_SHEET)
  })

  it('Rank desconhecido vira C', () => {
    expect(validRank('X')).toBe('C')
    expect(validRank(undefined)).toBe('C')
    expect(validRank(null)).toBe('C')
    expect(validRank('S')).toBe('S')
    expect(loadSheet(JSON.stringify({ rank: 'X' })).rank).toBe('C')
  })

  it('lista ou objeto com o tipo errado não derruba a abertura', () => {
    const s = loadSheet(JSON.stringify({ weapons: null, dotSang: 'x', periciaTrained: [], multiclass: 5, titles: {} }))
    expect(s.weapons).toEqual([])
    expect(s.dotSang).toEqual(DEFAULT_SHEET.dotSang)
    expect(s.multiclass).toEqual(DEFAULT_SHEET.multiclass)
    expect(s.titles).toEqual([])
  })

  it('texto onde a V3 esperava texto: nome em número não derruba a abertura', () => {
    expect(loadSheet(JSON.stringify({ name: 123 })).name).toBe('123')
  })

  it('valores fora da lista que a V3 apagava ficam', () => {
    const s = loadSheet(JSON.stringify({
      natureza: 'Outra', classe: 'Antiga',
      implSup: [{ name: 'B', qual: 'Lendária', membro: 'Pés' }],
      artifacts: [{ name: 'a', cat: 'Raro' }],
      inventory: [{ name: 'x', type: 'Poção', action: 'Rara' }],
      relations: [{ name: 'r', rel: 'Amigo' }],
      dotExtras: [{ effect: 'Inexistente', type: 'pos' }],
      multiclass: [{ cls: 'Classe X', sk: 2 }, { cls: '', sk: 3 }],
    }))
    expect(s.natureza).toBe('Outra')
    expect(s.classe).toBe('Antiga')
    expect(s.implSup[0]).toMatchObject({ qual: 'Lendária', membro: 'Pés' })
    expect(s.artifacts[0].cat).toBe('Raro')
    expect(s.inventory[0]).toMatchObject({ type: 'Poção', action: 'Rara' })
    expect(s.relations[0].rel).toBe('Amigo')
    expect(s.dotExtras[0]).toMatchObject({ effect: 'Inexistente', type: 'pos' })
    expect(s.multiclass[0]).toEqual({ cls: 'Classe X', sk: 2 })
    expect(s.multiclass[1]).toEqual({ cls: '', sk: -1 })
  })
})

describe('detalhe do implante', () => {
  it('linha sem `detail` não ganha a chave; com `detail` (texto) ele fica', () => {
    const s = loadSheet(JSON.stringify({
      implBli: [{ name: 'A', eff: 'e' }, { name: 'B', detail: 'meu texto' }, { name: 'C', detail: 5 }],
    }))
    expect('detail' in s.implBli[0]).toBe(false)
    expect(s.implBli[1].detail).toBe('meu texto')
    expect('detail' in s.implBli[2]).toBe(false)
    expect(loadSheet(JSON.stringify(s))).toEqual(s)
  })
})

describe('ficha antiga (legado)', () => {
  const legado = JSON.parse(readFileSync(join(root, '../test/fixtures/legado.json'), 'utf8')) as Record<string, unknown>
  const s = loadSheet(JSON.stringify(legado))

  it('abre e salva sem perder nenhuma chave', () => {
    for (const k of Object.keys(legado)) expect(s).toHaveProperty(k)
    expect(Object.keys(JSON.parse(JSON.stringify(s)))).toEqual(expect.arrayContaining(Object.keys(legado)))
  })

  it('mantém as chaves antigas e o null em mentePicks', () => {
    expect(s.armors).toEqual([])
    expect(s.implSUP).toEqual([])
    expect(s.implINF).toEqual([])
    expect(s.implINT).toEqual([])
    expect(s.mentePicks).toEqual(['habilidade', 'habilidade', 'sincronia', 'sincronia', 'intelecto', null, 'habilidade'])
  })

  it('mantém as 4 multiclasses e a evolução do título', () => {
    expect(s.multiclass).toHaveLength(4)
    expect(s.multiclass.map((m) => m.cls)).toEqual(['Predador', 'Batedor Cinético', 'Explorador', 'Combatente'])
    expect(s.titles[0].evo).toBe(0)
    expect(s.titles[0].evoNames).toEqual({ 0: 'Título Gama', 1: 'Título Delta' })
    expect(s.rank).toBe('S')
  })
})

describe('zeros válidos', () => {
  const s = loadSheet(readFixtures(join(root, '../test/fixtures')).find((f) => f.name === 'zeros')!.raw)

  it('hpCur, staCur e sanCur em 0 continuam 0', () => {
    expect(s.hpCur).toBe(0)
    expect(s.staCur).toBe(0)
    expect(s.sanCur).toBe(0)
  })

  it('só o campo vazio de sanCur volta a 100', () => {
    expect(loadSheet(JSON.stringify({ sanCur: '' })).sanCur).toBe(100)
    expect(loadSheet(JSON.stringify({ sanCur: null })).sanCur).toBe(100)
    expect(loadSheet(JSON.stringify({ sanCur: '0' })).sanCur).toBe(0)
  })

  it('ações e falas em 0 continuam 0 (a V3 trocava por 1)', () => {
    const z = loadSheet(JSON.stringify({ actPadrao: 0, actBonus: 0, actMov: 0, actReacao: 0, falaMax: 0 }))
    expect([z.actPadrao, z.actBonus, z.actMov, z.actReacao, z.falaMax]).toEqual([0, 0, 0, 0, 0])
    const vazio = loadSheet(JSON.stringify({ actPadrao: '', actMov: 'x', falaMax: null }))
    expect([vazio.actPadrao, vazio.actMov, vazio.falaMax]).toEqual([1, 1, 1])
  })
})

describe('texto com aspas e HTML', () => {
  it('fica literal, sem escape nem alteração', () => {
    const s = loadSheet(readFixtures(join(root, '../test/fixtures')).find((f) => f.name === 'aspas')!.raw)
    expect(s.name).toBe('Espada "Rubra"')
    expect(s.fullName).toBe('<img src=x onerror=alert(1)>')
    expect(s.inventory[1].desc).toBe('<img src=x onerror=alert(1)>')
    expect(s.relations[0].desc).toBe('Sempre diz "não" & <b>sai</b>')
    expect(s.notes).toContain('<u>tags</u>, & e <img src=x onerror=alert(1)>')
  })
})
