import { act, renderHook } from '@testing-library/react'

// Troca de conta enquanto um envio da conta anterior ainda está no ar: o Firebase é todo trocado por espiões
// para controlar a ordem dos eventos (login novo, ficha da nova conta, fim do envio).
const h = vi.hoisted(() => ({
  authCb: null as null | ((u: unknown) => void),
  listeners: {} as Record<string, (s: { val(): unknown }) => void>,
  finishPush: null as null | ((r: unknown) => void),
}))

vi.mock('./firebase', () => ({ initFirebase: () => ({ auth: {}, db: {} }), EMULATORS: false }))
vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: class {},
  onAuthStateChanged: (_a: unknown, cb: (u: unknown) => void) => {
    h.authCb = cb
    return () => {}
  },
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
}))
vi.mock('firebase/database', () => ({
  ref: (_db: unknown, path: string) => ({ path }),
  onValue: (r: { path: string }, cb: (s: { val(): unknown }) => void) => {
    h.listeners[r.path] = cb
    return () => {}
  },
  runTransaction: () => new Promise((res) => (h.finishPush = res)),
  serverTimestamp: () => 0,
}))
const arcDialog = vi.fn(() => new Promise<boolean | null>(() => {}))
vi.mock('../ui/Dialog', () => ({ arcDialog: () => arcDialog() }))

const { startCloud, useCloud } = await import('./cloud')

const flush = () => new Promise((r) => setTimeout(r, 0))
const user = (uid: string) => ({ uid, email: uid + '@x.com' })

describe('troca de conta durante um envio', () => {
  it('a ficha da nova conta é conciliada quando o envio da antiga termina', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    localStorage.clear()
    localStorage.setItem('arc_v1', '{"name":"Ficha"}')
    startCloud('{"name":"Ficha"}')
    const { result } = renderHook(() => useCloud())

    act(() => {
      h.authCb!(user('A'))
      h.listeners['arc_sheets/A']({ val: () => null }) // conta A sem ficha na nuvem: envia
    })
    expect(h.finishPush).not.toBeNull()

    act(() => {
      h.authCb!(user('B')) // troca de conta com o envio de A ainda no ar
      h.listeners['arc_sheets/B']({ val: () => null }) // reconcile da conta B � ignorado: `pushing`
    })
    expect(arcDialog).not.toHaveBeenCalled()
    expect(result.current.label).toBe('ABRINDO FICHA DA NUVEM...')

    await act(async () => {
      h.finishPush!({ committed: true, snapshot: { val: () => ({ rev: 1, json: '{"name":"Ficha"}', at: 0 }) } })
      await flush()
    })

    // a ficha local é da conta A: a conta B pergunta o que fazer, em vez de ficar presa em "ABRINDO..."
    expect(arcDialog).toHaveBeenCalledTimes(1)
    expect(result.current.label).toBe('ESCOLHA QUAL FICHA USAR')
  })
})
