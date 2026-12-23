import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCampaign } from '../campaign/useCampaign'
import { FB_CFG } from '../cloud/firebase'
import { SheetProvider } from '../sheet/store'
import CampaignBar from './CampaignBar'

const set = vi.fn<(path: string, value: unknown) => Promise<unknown>>(() => Promise.resolve())

function Harness() {
  const campaign = useCampaign(() => set)
  return (
    <>
      <button onClick={campaign.pushOnSave}>SAVE</button>
      <CampaignBar campaign={campaign} />
    </>
  )
}
const mount = (strict = false) => {
  const ui = (
    <SheetProvider>
      <Harness />
    </SheetProvider>
  )
  return render(strict ? <StrictMode>{ui}</StrictMode> : ui)
}
const $ = (c: HTMLElement, sel: string) => c.querySelector(sel) as HTMLElement
const input = (c: HTMLElement, id: string) => $(c, '#' + id) as HTMLInputElement

beforeEach(() => {
  localStorage.clear()
  set.mockClear()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('CampaignBar', () => {
  it('mostra o markup da V3: sala padrão, limites de tamanho, offline e sem botão de desconectar', () => {
    const { container } = mount()
    expect(input(container, 'syncRoomInp').value).toBe('INTITULATIONS')
    expect(input(container, 'syncRoomInp').maxLength).toBe(20)
    expect(input(container, 'syncRoomInp').placeholder).toBe('CÓDIGO DA CAMPANHA')
    expect(input(container, 'syncPlayerNameInp').maxLength).toBe(24)
    expect(input(container, 'syncPlayerNameInp').placeholder).toBe('SEU NOME (apelido)')
    expect($(container, '#syncLbl').textContent).toBe('SYNC OFFLINE — configure o Firebase e insira o código da campanha')
    expect($(container, '#syncDot').className).toBe('sync-dot off')
    expect($(container, '#syncDisconnectBtn').style.display).toBe('none')
    expect(container.querySelector('#fbSetupModal')).toBeNull()
  })

  it('conectar grava, envia e mostra id e botão de desconectar; desconectar volta ao offline', async () => {
    localStorage.setItem('arc_fb_config', JSON.stringify(FB_CFG))
    const { container } = mount()
    await userEvent.clear(input(container, 'syncRoomInp'))
    await userEvent.type(input(container, 'syncRoomInp'), 'abc')
    await userEvent.type(input(container, 'syncPlayerNameInp'), 'Pedro')
    await userEvent.click(screen.getByRole('button', { name: '[ CONECTAR ]' }))
    const pid = localStorage.getItem('arc_pid_ABC')!
    expect(set.mock.calls.filter(([p]) => p.startsWith('arc_campaigns/'))).toHaveLength(1)
    expect(set.mock.calls[0][0]).toBe(`arc_campaigns/ABC/players/${pid}`)
    expect($(container, '#syncPidDisp').textContent).toBe('ID: ' + pid.slice(-8))
    expect($(container, '#syncDot').className).toBe('sync-dot on')
    expect($(container, '#syncDisconnectBtn').style.display).toBe('')
    await userEvent.click(screen.getByRole('button', { name: '[ DESCONECTAR ]' }))
    expect($(container, '#syncLbl').textContent).toBe('SINCRONIZAÇÃO OFFLINE')
    expect($(container, '#syncPidDisp').textContent).toBe('')
    expect($(container, '#syncDisconnectBtn').style.display).toBe('none')
    expect(localStorage.getItem('arc_sync_room')).toBeNull()
  })

  it('sem nome: mostra o aviso e foca o campo do nome', async () => {
    localStorage.setItem('arc_fb_config', JSON.stringify(FB_CFG))
    const { container } = mount()
    await userEvent.click(screen.getByRole('button', { name: '[ CONECTAR ]' }))
    expect($(container, '#syncLbl').textContent).toBe('Preencha SEU NOME/APELIDO para o Mestre identificar você')
    expect($(container, '#syncDot').className).toBe('sync-dot err')
    expect(document.activeElement).toBe(input(container, 'syncPlayerNameInp'))
  })

  it('sem configuração abre o modal; salvar grava arc_fb_config e fecha', async () => {
    const { container } = mount()
    await userEvent.type(input(container, 'syncPlayerNameInp'), 'Pedro')
    await userEvent.click(screen.getByRole('button', { name: '[ CONECTAR ]' }))
    expect($(container, '#syncLbl').textContent).toBe('Configure o Firebase primeiro → clique em [ CONFIGURAR ]')
    expect(input(container, 'fb_apiKey').value).toBe(FB_CFG.apiKey)
    expect(input(container, 'fb_projectId').value).toBe('intitulations')
    expect(set).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: '[ SALVAR & CONECTAR ]' }))
    expect(JSON.parse(localStorage.getItem('arc_fb_config')!)).toEqual(FB_CFG)
    expect(container.querySelector('#fbSetupModal')).toBeNull()
    expect($(container, '#syncLbl').textContent).toBe('FIREBASE PRONTO — insira o código da campanha')
    expect($(container, '#syncDot').className).toBe('sync-dot on')
  })

  it('CANCELAR fecha o modal sem gravar', async () => {
    const { container } = mount()
    await userEvent.click(screen.getByRole('button', { name: '[ CONECTAR ]' }))
    await userEvent.click(screen.getByRole('button', { name: 'CANCELAR' }))
    expect(container.querySelector('#fbSetupModal')).toBeNull()
    expect(localStorage.getItem('arc_fb_config')).toBeNull()
  })

  it('ao abrir reconecta com sala e nome guardados e preenche os campos', () => {
    localStorage.setItem('arc_fb_config', JSON.stringify(FB_CFG))
    localStorage.setItem('arc_sync_room', 'MESA')
    localStorage.setItem('arc_sync_name', 'Ana')
    const { container } = mount()
    expect(input(container, 'syncRoomInp').value).toBe('MESA')
    expect(input(container, 'syncPlayerNameInp').value).toBe('Ana')
    expect(set).toHaveBeenCalledTimes(1)
    expect($(container, '#syncDisconnectBtn').style.display).toBe('')
  })

  it('SALVAR conectado envia de novo', async () => {
    localStorage.setItem('arc_fb_config', JSON.stringify(FB_CFG))
    localStorage.setItem('arc_sync_room', 'MESA')
    localStorage.setItem('arc_sync_name', 'Ana')
    mount()
    set.mockClear()
    await userEvent.click(screen.getByRole('button', { name: 'SAVE' }))
    expect(set.mock.calls.filter(([p]) => p.startsWith('arc_campaigns/'))).toHaveLength(1)
  })

  it('StrictMode: nunca há dois intervalos, e desmontar para o envio', () => {
    vi.useFakeTimers()
    localStorage.setItem('arc_fb_config', JSON.stringify(FB_CFG))
    localStorage.setItem('arc_sync_room', 'MESA')
    localStorage.setItem('arc_sync_name', 'Ana')
    const { unmount } = mount(true)
    set.mockClear()
    act(() => vi.advanceTimersByTime(30_000))
    expect(set).toHaveBeenCalledTimes(1)
    unmount()
    set.mockClear()
    vi.advanceTimersByTime(120_000)
    expect(set).not.toHaveBeenCalled()
  })
})
