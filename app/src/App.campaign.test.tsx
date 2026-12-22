import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { FB_CFG } from './cloud/firebase'
import { SheetProvider } from './sheet/store'

const { setMock } = vi.hoisted(() => ({ setMock: vi.fn((_ref: unknown, _v: unknown) => Promise.resolve()) }))
vi.mock('firebase/database', async (orig) => ({
  ...(await orig<typeof import('firebase/database')>()),
  ref: (_db: unknown, path: string) => path,
  set: setMock,
}))
vi.mock('./cloud/firebase', async (orig) => ({
  ...(await orig<typeof import('./cloud/firebase')>()),
  initFirebase: () => ({ auth: {}, db: {} }),
}))

beforeEach(() => {
  localStorage.clear()
  setMock.mockClear()
})

describe('SALVAR com a campanha', () => {
  it('conectado, o botão SALVAR também envia ao Mestre', async () => {
    localStorage.setItem('arc_fb_config', JSON.stringify(FB_CFG))
    localStorage.setItem('arc_sync_room', 'MESA')
    localStorage.setItem('arc_sync_name', 'Ana')
    render(
      <SheetProvider>
        <App />
      </SheetProvider>,
    )
    expect(setMock).toHaveBeenCalledTimes(1) // envio imediato da reconexão
    await userEvent.click(screen.getByRole('button', { name: /^\[ SALVAR \]$/ }))
    expect(setMock).toHaveBeenCalledTimes(2)
    expect(setMock.mock.calls[1][0]).toMatch(/^arc_campaigns\/MESA\/players\/player_/)
    expect((setMock.mock.calls[1][1] as { name: string }).name).toBe('Ana')
  })

  it('desconectado, SALVAR não envia', async () => {
    render(
      <SheetProvider>
        <App />
      </SheetProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: /^\[ SALVAR \]$/ }))
    expect(setMock).not.toHaveBeenCalled()
  })
})
