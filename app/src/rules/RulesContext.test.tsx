import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EMBEDDED_RULES as E } from './embedded'
import { loadRules, RulesProvider, useRules } from './RulesContext'

const CACHE = 'arc_rules_cache'
const URL_RE = /^https:\/\/intitulations-default-rtdb\.firebaseio\.com\/arc_rules\.json\?t=\d+$/
const remote = { classes: { Remota: { type: 'geral', skills: [], ultimate: { name: 'U', action: 'Passiva', cost: null, desc: 'd' } } } }

const okJson = (body: unknown) => ({ ok: true, json: async () => body }) as Response

beforeEach(() => localStorage.clear())
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('loadRules', () => {
  it('busca arc_rules com ?t=, guarda arc_rules_cache e mescla', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okJson(remote))
    vi.stubGlobal('fetch', fetchMock)
    const r = await loadRules()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toMatch(URL_RE)
    expect(Object.keys(r.CLASS_DATA)).toEqual(['Remota'])
    expect(JSON.parse(localStorage.getItem(CACHE)!)).toEqual(remote)
  })

  it('sem rede usa o cache', async () => {
    localStorage.setItem(CACHE, JSON.stringify(remote))
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const r = await loadRules()
    expect(Object.keys(r.CLASS_DATA)).toEqual(['Remota'])
  })

  it('resposta não ok ou vazia (null) cai no cache, sem sobrescrevê-lo', async () => {
    localStorage.setItem(CACHE, JSON.stringify(remote))
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) } as Response))
    expect(Object.keys((await loadRules()).CLASS_DATA)).toEqual(['Remota'])
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okJson(null)))
    expect(Object.keys((await loadRules()).CLASS_DATA)).toEqual(['Remota'])
    expect(JSON.parse(localStorage.getItem(CACHE)!)).toEqual(remote)
  })

  it('sem rede e sem cache (ou cache corrompido) usa as regras embutidas', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    expect(await loadRules()).toEqual(E)
    localStorage.setItem(CACHE, '{não é json')
    expect(await loadRules()).toEqual(E)
  })

  it('aborta o fetch depois de 4 s e segue para o cache', async () => {
    vi.useFakeTimers()
    localStorage.setItem(CACHE, JSON.stringify(remote))
    vi.stubGlobal(
      'fetch',
      vi.fn((_u: string, init: RequestInit) =>
        new Promise((_res, rej) => init.signal!.addEventListener('abort', () => rej(new Error('aborted')))),
      ),
    )
    const p = loadRules()
    await vi.advanceTimersByTimeAsync(3999)
    let done = false
    void p.then(() => (done = true))
    await vi.advanceTimersByTimeAsync(0)
    expect(done).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(Object.keys((await p).CLASS_DATA)).toEqual(['Remota'])
  })
})

function Probe() {
  return <p>classes: {Object.keys(useRules().CLASS_DATA).length}</p>
}

describe('RulesProvider', () => {
  it('não monta os filhos até as regras carregarem, depois entrega as regras', async () => {
    let resolve!: (r: typeof E) => void
    const load = () => new Promise<typeof E>((res) => (resolve = res))
    const { container } = render(
      <RulesProvider load={load}>
        <Probe />
      </RulesProvider>,
    )
    expect(container.innerHTML).toBe('')
    resolve(E)
    expect(await screen.findByText(`classes: ${Object.keys(E.CLASS_DATA).length}`)).toBeTruthy()
  })

  it('payload que faz mergeRules lançar: monta os filhos com as regras embutidas e registra o erro', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okJson({ systems: { efeitosNegativos: { items: [null] } } })))
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(loadRules()).rejects.toThrow()
    render(
      <RulesProvider>
        <Probe />
      </RulesProvider>,
    )
    expect(await screen.findByText(`classes: ${Object.keys(E.CLASS_DATA).length}`)).toBeTruthy()
    expect(erro).toHaveBeenCalled()
    erro.mockRestore()
  })

  it('chama o carregador uma vez só', async () => {
    const load = vi.fn().mockResolvedValue(E)
    const { rerender } = render(<RulesProvider load={load}><Probe /></RulesProvider>)
    await screen.findByText(/classes:/)
    rerender(<RulesProvider load={load}><Probe /></RulesProvider>)
    expect(load).toHaveBeenCalledTimes(1)
  })
})
