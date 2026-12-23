import { act, render } from '@testing-library/react'
import { SheetProvider, useSheet } from './store'
import { onPersist, persist } from './persist'
import { loadSheet } from './defaults'
import legado from '../test/fixtures/legado.json'

let api: ReturnType<typeof useSheet>
function Probe() {
  api = useSheet()
  return <span data-testid="name">{api.s.name}</span>
}
const mount = () => render(<SheetProvider><Probe /></SheetProvider>)

describe('SheetProvider', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  it('carrega arc_v1 com loadSheet', () => {
    localStorage.setItem('arc_v1', JSON.stringify(legado))
    mount()
    expect(api.s).toEqual(loadSheet(JSON.stringify(legado)))
    expect(api.s.nivel).toBe(20)
  })

  it('sem arc_v1 começa com a ficha padrão', () => {
    mount()
    expect(api.s).toEqual(loadSheet(null))
  })

  it('abrir a ficha não grava nada', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem')
    localStorage.setItem('arc_v1', JSON.stringify(legado))
    spy.mockClear()
    mount()
    expect(spy).not.toHaveBeenCalled()
  })

  it('update grava arc_v1 uma vez por mudança real', () => {
    mount()
    const spy = vi.spyOn(Storage.prototype, 'setItem')
    act(() => api.update((d) => ({ ...d, name: 'Ana' })))
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenCalledWith('arc_v1', JSON.stringify(api.s))
    expect(JSON.parse(localStorage.getItem('arc_v1')!).name).toBe('Ana')
    // o mesmo JSON não grava de novo, mesmo com objeto novo
    act(() => api.update((d) => ({ ...d, name: 'Ana' })))
    act(() => api.update((d) => d))
    expect(spy).toHaveBeenCalledTimes(1)
    act(() => api.update((d) => ({ ...d, name: 'Bia' })))
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('grava de forma síncrona e mantém zeros', () => {
    mount()
    act(() => api.update((d) => ({ ...d, hpCur: 0, sanCur: 0, name: 'Z' })))
    const saved = JSON.parse(localStorage.getItem('arc_v1')!)
    expect(saved.hpCur).toBe(0)
    expect(saved.sanCur).toBe(0)
  })

  it('replace troca o estado inteiro e grava', () => {
    mount()
    const next = loadSheet(JSON.stringify(legado))
    act(() => api.replace(next))
    expect(api.s).toEqual(next)
    expect(localStorage.getItem('arc_v1')).toBe(JSON.stringify(next))
  })

  it('várias atualizações seguidas no mesmo ciclo acumulam', () => {
    mount()
    act(() => {
      api.update((d) => ({ ...d, name: 'A' }))
      api.update((d) => ({ ...d, nivel: d.nivel + 1 }))
      api.update((d) => ({ ...d, nivel: d.nivel + 1 }))
    })
    expect(api.s.name).toBe('A')
    expect(api.s.nivel).toBe(2)
  })

  it('setItem lançando chama o callback com ok=false', () => {
    mount()
    const cb = vi.fn()
    const off = onPersist(cb)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError')
    })
    act(() => api.update((d) => ({ ...d, name: 'X' })))
    expect(cb).toHaveBeenCalledTimes(1)
    expect(cb).toHaveBeenCalledWith(false, JSON.stringify(api.s))
    off()
  })

  it('callback recebe ok=true na gravação e deixa de receber após cancelar a inscrição', () => {
    mount()
    const cb = vi.fn()
    const off = onPersist(cb)
    act(() => api.update((d) => ({ ...d, name: 'X' })))
    expect(cb).toHaveBeenCalledWith(true, JSON.stringify(api.s))
    off()
    act(() => api.update((d) => ({ ...d, name: 'Y' })))
    expect(cb).toHaveBeenCalledTimes(1)
  })

  it('nada grava antes do provider montar nem depois de desmontar', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem')
    const cb = vi.fn()
    const off = onPersist(cb)
    persist('{"name":"antes"}')
    expect(spy).not.toHaveBeenCalled()
    expect(cb).not.toHaveBeenCalled()
    const { unmount } = mount()
    unmount()
    persist('{"name":"depois"}')
    expect(spy).not.toHaveBeenCalled()
    expect(cb).not.toHaveBeenCalled()
    off()
  })

  it('foto acima de 400k é reduzida ao abrir e a ficha é regravada', async () => {
    const big = 'data:image/png;base64,' + 'A'.repeat(400000)
    const small = 'data:image/webp;base64,pequena'
    localStorage.setItem('arc_v1', JSON.stringify({ ...legado, photo: big }))
    class FakeImage {
      width = 2000
      height = 1000
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_v: string) {
        queueMicrotask(() => this.onload?.())
      }
    }
    vi.stubGlobal('Image', FakeImage)
    const realCreate = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) =>
      tag === 'canvas'
        ? ({ getContext: () => ({ drawImage() {} }), toDataURL: () => small } as unknown as HTMLCanvasElement)
        : realCreate(tag),
    )
    await act(async () => {
      mount()
    })
    expect(api.s.photo).toBe(small)
    expect(JSON.parse(localStorage.getItem('arc_v1')!).photo).toBe(small)
    vi.unstubAllGlobals()
  })

  it('useSheet fora do provider falha com mensagem clara', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Probe />)).toThrow(/SheetProvider/)
    err.mockRestore()
  })
})
