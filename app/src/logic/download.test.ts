import { downloadChar } from './download'

describe('downloadChar', () => {
  let anchor: HTMLAnchorElement | null
  let blobs: Blob[]

  beforeEach(() => {
    anchor = null
    blobs = []
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
      blobs.push(b as Blob)
      return 'blob:fake'
    })
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      anchor = this
    })
  })
  afterEach(() => vi.restoreAllMocks())

  it('baixa arc_{nome}.json com espaços como _ e minúsculas', async () => {
    const json = JSON.stringify({ name: 'Rafa Silva' })
    downloadChar(json)
    expect(anchor!.download).toBe('arc_rafa_silva.json')
    expect(anchor!.href).toBe('blob:fake')
    expect(blobs[0].type).toBe('application/json')
    expect(await blobs[0].text()).toBe(json)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:fake')
    expect(document.querySelector('a[download]')).toBeNull()
  })

  it('acrescenta o sufixo', () => {
    downloadChar(JSON.stringify({ name: 'Ana' }), 'bkp')
    expect(anchor!.download).toBe('arc_ana_bkp.json')
  })

  it('sem nome ou JSON inválido usa "personagem"', () => {
    downloadChar(JSON.stringify({ name: '' }))
    expect(anchor!.download).toBe('arc_personagem.json')
    downloadChar('não é json', 'x')
    expect(anchor!.download).toBe('arc_personagem_x.json')
  })
})
