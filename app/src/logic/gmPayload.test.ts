import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadSheet } from '../sheet/defaults'
import { buildGMPayload } from './gmPayload'

interface Fixture {
  name: string
  raw: string
  payload: Record<string, unknown>
}

function readFixtures(dir: string): Fixture[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json') && !f.endsWith('.v3.json'))
    .filter((f) => existsSync(join(dir, f.replace(/\.json$/, '.v3.json'))))
    .map((f) => {
      const name = f.replace(/\.json$/, '')
      const v3 = JSON.parse(readFileSync(join(dir, `${name}.v3.json`), 'utf8')) as { payload: Record<string, unknown> }
      return { name, raw: readFileSync(join(dir, f), 'utf8'), payload: v3.payload }
    })
}

// Diferença aceita nº 1: com CA total 0 a V3 manda 10 (`|| 10`); o app novo manda 0.
const EXCEPTIONS: Record<string, Record<string, unknown>> = {
  zeros: { ca: 0 },
}

const root = import.meta.dirname
// fixtures-local/ guarda fichas reais e fica fora do git: sem a pasta (CI, outra máquina), só as sintéticas rodam
const fixtures = [
  ...readFixtures(join(root, '../test/fixtures')),
  ...readFixtures(join(root, '../../../fixtures-local')),
]

describe('resumo do Mestre', () => {
  it('há fixtures com captura da V3', () => {
    expect(fixtures.map((f) => f.name)).toEqual(expect.arrayContaining(['vazia', 'completa', 'zeros']))
  })

  describe.each(fixtures.map((f) => [f.name, f] as const))('%s', (_name, f) => {
    it('é igual ao resumo que a V3 monta', () => {
      const { _lastSync, ...payload } = buildGMPayload(loadSheet(f.raw), 'Teste', 0)
      expect(_lastSync).toBe(0)
      expect(payload).toEqual({ ...f.payload, ...(EXCEPTIONS[f.name] ?? {}) })
    })
  })

  it('zeros: hpCur, staCur e san em 0 continuam 0', () => {
    const z = fixtures.find((f) => f.name === 'zeros')!
    const p = buildGMPayload(loadSheet(z.raw), 'Teste', 0)
    expect([p.hpCur, p.staCur, p.san, p.ca]).toEqual([0, 0, 0, 0])
  })

  it('_lastSync é o instante recebido', () => {
    expect(buildGMPayload(loadSheet(null), 'Ana', 1234)._lastSync).toBe(1234)
  })
})
