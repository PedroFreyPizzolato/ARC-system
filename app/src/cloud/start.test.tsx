import { render } from '@testing-library/react'
import { useEffect } from 'react'
import { EMBEDDED_RULES } from '../rules/embedded'
import { RulesContext } from '../rules/RulesContext'
import { DEFAULT_SHEET } from '../sheet/defaults'
import { onPersist } from '../sheet/persist'
import { SheetProvider, useSheet } from '../sheet/store'

// O Firebase é trocado por um espião: o que importa aqui é QUANDO a nuvem inicia, não o que ela faz depois.
const initFirebase = vi.fn(() => {
  throw new Error('sem Firebase no teste')
})
vi.mock('./firebase', () => ({ initFirebase: () => initFirebase(), EMULATORS: false }))

const { startCloud } = await import('./cloud')

beforeEach(() => {
  localStorage.clear()
  initFirebase.mockClear()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

describe('início da nuvem', () => {
  it('só conecta depois de o SheetProvider carregar a ficha, e com a mesma ficha', () => {
    localStorage.setItem('arc_v1', JSON.stringify({ ...DEFAULT_SHEET, name: 'Salva' }))
    const calls: string[] = []
    const onLoaded = vi.fn((json: string) => {
      calls.push('loaded')
      expect(initFirebase).not.toHaveBeenCalled() // o provider chama onLoaded; quem conecta é startCloud, dentro dele
      expect(JSON.parse(json).name).toBe('Salva')
      startCloud(json)
      calls.push('conectou')
    })
    function Probe() {
      const { update } = useSheet()
      // edição de um filho antes de o provider montar: tem de chegar ao ouvinte da nuvem
      useEffect(() => update((d) => ({ ...d, name: 'Editada no mount' })), [update])
      return null
    }
    const seen: string[] = []
    // ouvinte inscrito pelo startCloud: aqui um espião, para ver a ordem
    onPersist((_ok, json) => seen.push(JSON.parse(json).name))
    expect(initFirebase).not.toHaveBeenCalled() // nada conecta só por importar ou registrar
    render(
      <RulesContext.Provider value={EMBEDDED_RULES}>
        <SheetProvider onLoaded={onLoaded}>
          <Probe />
        </SheetProvider>
      </RulesContext.Provider>,
    )
    expect(onLoaded).toHaveBeenCalledTimes(1)
    expect(calls).toEqual(['loaded', 'conectou'])
    expect(initFirebase).toHaveBeenCalledTimes(1)
    expect(seen).toEqual(['Editada no mount'])
    // e o ouvinte real da nuvem recebeu a mesma edição: a ficha ficou marcada como pendente de envio
    expect(JSON.parse(localStorage.getItem('arc_cloud_meta') || 'null')).toMatchObject({ dirty: true })
  })
})
