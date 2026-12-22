import { onPersist, persist, startPersist, stopPersist } from './persist'

describe('persist', () => {
  beforeEach(() => {
    localStorage.clear()
    startPersist('{}')
  })
  afterEach(() => {
    stopPersist()
    vi.restoreAllMocks()
  })

  it('um ouvinte que lança não impede os outros nem quebra persist', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    const calls: string[] = []
    const off1 = onPersist(() => {
      throw new Error('falhou')
    })
    const off2 = onPersist((ok, json) => calls.push(`${ok}:${json}`))
    expect(() => persist('{"a":1}')).not.toThrow()
    expect(calls).toEqual(['true:{"a":1}'])
    expect(localStorage.getItem('arc_v1')).toBe('{"a":1}')
    expect(err).toHaveBeenCalledTimes(1)
    off1()
    off2()
  })
})
