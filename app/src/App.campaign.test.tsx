import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { FB_CFG } from './cloud/firebase'
import { Providers } from './test/providers'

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
      <Providers>
        <App />
      </Providers>,
    )
    expect(setMock).toHaveBeenCalledTimes(1) // envio imediato da reconexão
    await userEvent.click(screen.getByRole('button', { name: /^\[ SALVAR \]$/ }))
    // o outro envio é o da ficha completa (arc_campaign_sheets)
    const resumos = setMock.mock.calls.filter(([p]) => /^arc_campaigns\/MESA\/players\/player_/.test(p as string))
    expect(resumos).toHaveLength(2)
    expect((resumos[1][1] as { name: string }).name).toBe('Ana')
  })

  it('desconectado, SALVAR não envia', async () => {
    render(
      <Providers>
        <App />
      </Providers>,
    )
    await userEvent.click(screen.getByRole('button', { name: /^\[ SALVAR \]$/ }))
    expect(setMock).not.toHaveBeenCalled()
  })
})
