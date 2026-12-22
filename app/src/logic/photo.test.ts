import { shrinkPhoto } from './photo'

describe('shrinkPhoto', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('devolve o mesmo texto quando é vazio ou menor que 400k', async () => {
    expect(await shrinkPhoto('')).toBe('')
    const small = 'data:image/png;base64,' + 'A'.repeat(1000)
    expect(await shrinkPhoto(small)).toBe(small)
    const edge = 'x'.repeat(399999)
    expect(await shrinkPhoto(edge)).toBe(edge)
  })

  function stubBrowser(width: number, height: number, out: string) {
    const draw = vi.fn()
    const canvas = { width: 0, height: 0, getContext: () => ({ drawImage: draw }), toDataURL: vi.fn(() => out) }
    const realCreate = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) =>
      tag === 'canvas' ? (canvas as unknown as HTMLCanvasElement) : realCreate(tag),
    )
    class FakeImage {
      width = width
      height = height
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_v: string) {
        queueMicrotask(() => this.onload?.())
      }
    }
    vi.stubGlobal('Image', FakeImage)
    return { canvas, draw }
  }

  it('reduz a 600 px em webp .85 quando passa de 400k e o resultado é menor', async () => {
    const big = 'a'.repeat(400000)
    const { canvas } = stubBrowser(3000, 1500, 'data:image/webp;base64,small')
    expect(await shrinkPhoto(big)).toBe('data:image/webp;base64,small')
    expect(canvas.width).toBe(600)
    expect(canvas.height).toBe(300)
    expect(canvas.toDataURL).toHaveBeenCalledWith('image/webp', 0.85)
  })

  it('não amplia imagem pequena (escala máxima 1)', async () => {
    const { canvas } = stubBrowser(200, 100, 'data:image/webp;base64,s')
    await shrinkPhoto('a'.repeat(400000))
    expect(canvas.width).toBe(200)
    expect(canvas.height).toBe(100)
  })

  it('mantém o original se o resultado não for menor', async () => {
    const big = 'a'.repeat(400000)
    stubBrowser(3000, 1500, 'b'.repeat(400001))
    expect(await shrinkPhoto(big)).toBe(big)
  })

  it('mantém o original se a imagem não carrega', async () => {
    const big = 'a'.repeat(400000)
    class BadImage {
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_v: string) {
        queueMicrotask(() => this.onerror?.())
      }
    }
    vi.stubGlobal('Image', BadImage)
    expect(await shrinkPhoto(big)).toBe(big)
  })
})
