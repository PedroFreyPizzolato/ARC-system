import { cloudDecide, type CloudMeta } from './decide'

const meta = (rev: number, dirty: boolean, uid: string | null = 'eu'): CloudMeta => ({ uid, rev, dirty })

// Mesmas asserções de tools/cloud/decide.test.js (que testa a função da V3).
describe('cloudDecide', () => {
  it('primeiro login: envia a ficha local, ou não faz nada se não houver ficha', () => {
    expect(cloudDecide('eu', null, true, 0)).toBe('push')
    expect(cloudDecide('eu', meta(0, true, null), true, 0)).toBe('push')
    expect(cloudDecide('eu', null, false, 0)).toBe('none')
  })
  it('aparelho novo sem ficha: carrega da nuvem', () => {
    expect(cloudDecide('eu', null, false, 3)).toBe('load')
  })
  it('ficha local nunca sincronizada + ficha na nuvem: pergunta', () => {
    expect(cloudDecide('eu', null, true, 3)).toBe('ask')
    expect(cloudDecide('eu', meta(0, true, null), true, 3)).toBe('ask')
  })
  it('mesma versão: envia só se houver mudança', () => {
    expect(cloudDecide('eu', meta(3, false), true, 3)).toBe('none')
    expect(cloudDecide('eu', meta(3, true), true, 3)).toBe('push')
  })
  it('outro aparelho salvou: carrega se não houver mudança local, senão pergunta', () => {
    expect(cloudDecide('eu', meta(3, false), true, 4)).toBe('load')
    expect(cloudDecide('eu', meta(3, true), true, 4)).toBe('ask')
  })
  it('ficha local de outra conta nunca é enviada sem perguntar', () => {
    expect(cloudDecide('eu', meta(9, false, 'outro'), true, 0)).toBe('askNew')
    expect(cloudDecide('eu', meta(9, true, 'outro'), true, 0)).toBe('askNew')
    expect(cloudDecide('eu', meta(9, false, 'outro'), true, 4)).toBe('load')
    expect(cloudDecide('eu', meta(9, true, 'outro'), true, 4)).toBe('ask')
  })
})
