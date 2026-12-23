import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FB_CFG } from '../cloud/firebase'
import { DEFAULT_SHEET } from '../sheet/defaults'
import type { Sheet } from '../sheet/types'
import { buildGMPayload } from '../logic/gmPayload'
import { createCampaign, fbLoadConfig, savedSync, type SyncView } from './campaign'

const PLAYER = { ...DEFAULT_SHEET, name: 'Heroi', nivel: 3 } as Sheet

function setup(sheet: Sheet = PLAYER) {
  const set = vi.fn<(path: string, value: unknown) => Promise<unknown>>(() => Promise.resolve())
  const views: SyncView[] = []
  let current = sheet
  const camp = createCampaign({
    getSender: () => set,
    getSheet: () => current,
    onChange: (v) => views.push(v),
  })
  return {
    camp,
    set,
    views,
    last: () => views[views.length - 1],
    setSheet: (s: Sheet) => {
      current = s
    },
  }
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('arc_fb_config', JSON.stringify(FB_CFG))
  vi.useFakeTimers()
  vi.setSystemTime(1_700_000_000_000)
})
afterEach(() => {
  vi.useRealTimers()
})

describe('conectar', () => {
  it('grava sala em maiúsculas, nome e pid, e envia já para arc_campaigns/ABC/players/{pid}', async () => {
    const { camp, set, last } = setup()
    expect(camp.connect('abc', 'Pedro')).toBeNull()
    expect(localStorage.getItem('arc_sync_room')).toBe('ABC')
    expect(localStorage.getItem('arc_sync_name')).toBe('Pedro')
    const pid = localStorage.getItem('arc_pid_ABC')!
    expect(pid).toBe('player_1700000000000')
    expect(set).toHaveBeenCalledTimes(1)
    expect(set.mock.calls[0][0]).toBe(`arc_campaigns/ABC/players/${pid}`)
    expect(set.mock.calls[0][1]).toEqual(buildGMPayload(PLAYER, 'Pedro', 1_700_000_000_000))
    expect(last().connected).toBe(true)
    expect(last().pid).toBe('ID: ' + pid.slice(-8))
    await vi.advanceTimersByTimeAsync(0)
    expect(last().state).toBe('on')
    expect(last().msg).toMatch(new RegExp(`^SINCRONIZADO ✓ → ABC \\| `))
  })

  it('apara a sala e reaproveita o pid já guardado', () => {
    localStorage.setItem('arc_pid_ABC', 'player_42')
    const { camp, set } = setup()
    camp.connect('  abc ', 'Pedro')
    expect(set.mock.calls[0][0]).toBe('arc_campaigns/ABC/players/player_42')
    expect(localStorage.getItem('arc_pid_ABC')).toBe('player_42')
  })

  it('mostra o texto de conectado antes da resposta do envio', () => {
    const { camp, last } = setup()
    camp.connect('abc', 'Pedro')
    const pid = localStorage.getItem('arc_pid_ABC')!
    expect(last().state).toBe('on')
    expect(last().msg).toBe(`CONECTADO → campanha: ABC | id: ${pid.slice(-6)}`)
  })

  it('envia de novo a cada 30 s, com a ficha do momento do envio', () => {
    const { camp, set, setSheet } = setup()
    camp.connect('abc', 'Pedro')
    expect(set).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(29_999)
    expect(set).toHaveBeenCalledTimes(1)
    setSheet({ ...PLAYER, nivel: 9 })
    vi.advanceTimersByTime(1)
    expect(set).toHaveBeenCalledTimes(2)
    expect((set.mock.calls[1][1] as { nivel: number }).nivel).toBe(9)
    vi.advanceTimersByTime(30_000)
    expect(set).toHaveBeenCalledTimes(3)
  })

  it('conectar de novo não deixa dois intervalos', () => {
    const { camp, set } = setup()
    camp.connect('abc', 'Pedro')
    camp.connect('abc', 'Pedro')
    set.mockClear()
    vi.advanceTimersByTime(30_000)
    expect(set).toHaveBeenCalledTimes(1)
  })

  it('erro do envio mostra ERRO AO SINCRONIZAR', async () => {
    const { camp, set, last } = setup()
    set.mockRejectedValueOnce(new Error('sem permissão'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    camp.connect('abc', 'Pedro')
    await vi.advanceTimersByTimeAsync(0)
    expect(last().state).toBe('err')
    expect(last().msg).toBe('ERRO AO SINCRONIZAR: sem permissão')
  })
})

describe('ficha completa para o Mestre', () => {
  const fichas = (set: ReturnType<typeof setup>['set']) => set.mock.calls.filter(([p]) => p.startsWith('arc_campaign_sheets/'))

  it('vai inteira depois do resumo e só de novo quando muda', async () => {
    const { camp, set, setSheet } = setup()
    camp.connect('abc', 'Pedro')
    await vi.advanceTimersByTimeAsync(0)
    const pid = localStorage.getItem('arc_pid_ABC')!
    expect(fichas(set)).toEqual([[`arc_campaign_sheets/ABC/${pid}`, { json: JSON.stringify(PLAYER), at: 1_700_000_000_000 }]])
    await vi.advanceTimersByTimeAsync(60_000)
    expect(fichas(set)).toHaveLength(1)
    setSheet({ ...PLAYER, notes: 'segredo' })
    await vi.advanceTimersByTimeAsync(30_000)
    expect(fichas(set)).toHaveLength(2)
  })

  it('falhar não muda o estado da campanha, e tenta de novo no próximo envio', async () => {
    const { camp, set, last } = setup()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    set.mockImplementation((p) => (p.startsWith('arc_campaign_sheets/') ? Promise.reject(new Error('negado')) : Promise.resolve()))
    camp.connect('abc', 'Pedro')
    await vi.advanceTimersByTimeAsync(30_000)
    expect(last().state).toBe('on')
    expect(fichas(set)).toHaveLength(2)
  })
})

describe('validação (mesmos textos da V3)', () => {
  it('sem configuração do Firebase pede a configuração', () => {
    localStorage.removeItem('arc_fb_config')
    const { camp, last, set } = setup()
    expect(camp.connect('abc', 'Pedro')).toBe('config')
    expect(last().state).toBe('err')
    expect(last().msg).toBe('Configure o Firebase primeiro → clique em [ CONFIGURAR ]')
    expect(set).not.toHaveBeenCalled()
  })

  it('sem sala', () => {
    const { camp, last } = setup()
    expect(camp.connect('   ', 'Pedro')).toBe('room')
    expect(last().state).toBe('err')
    expect(last().msg).toBe('Preencha o CÓDIGO DA CAMPANHA (combinado com o Mestre)')
  })

  it('sem nome', () => {
    const { camp, last } = setup()
    expect(camp.connect('abc', '  ')).toBe('name')
    expect(last().state).toBe('err')
    expect(last().msg).toBe('Preencha SEU NOME/APELIDO para o Mestre identificar você')
    expect(localStorage.getItem('arc_sync_room')).toBeNull()
  })

  it('falha ao iniciar o Firebase vira ERRO AO CARREGAR FIREBASE', () => {
    const views: SyncView[] = []
    const camp = createCampaign({
      getSender: () => {
        throw new Error('boom')
      },
      getSheet: () => PLAYER,
      onChange: (v) => views.push(v),
    })
    camp.connect('abc', 'Pedro')
    expect(views[views.length - 1].state).toBe('err')
    expect(views[views.length - 1].msg).toBe('ERRO AO CARREGAR FIREBASE: boom')
  })
})

describe('desconectar', () => {
  it('para o envio e apaga arc_sync_room', () => {
    const { camp, set, last } = setup()
    camp.connect('abc', 'Pedro')
    set.mockClear()
    camp.disconnect()
    vi.advanceTimersByTime(120_000)
    expect(set).not.toHaveBeenCalled()
    expect(localStorage.getItem('arc_sync_room')).toBeNull()
    expect(localStorage.getItem('arc_sync_name')).toBe('Pedro')
    expect(last()).toEqual({ state: 'off', msg: 'SINCRONIZAÇÃO OFFLINE', connected: false, pid: '' })
  })

  it('resposta atrasada de um envio não reabre o estado conectado', async () => {
    const { camp, set, last } = setup()
    let resolve!: () => void
    set.mockReturnValueOnce(new Promise<void>((r) => (resolve = r)))
    camp.connect('abc', 'Pedro')
    camp.disconnect()
    resolve()
    await vi.advanceTimersByTimeAsync(0)
    expect(last().state).toBe('off')
  })

  it('dispose para o envio sem tocar na sala guardada', () => {
    const { camp, set } = setup()
    camp.connect('abc', 'Pedro')
    set.mockClear()
    camp.dispose()
    vi.advanceTimersByTime(60_000)
    expect(set).not.toHaveBeenCalled()
    expect(localStorage.getItem('arc_sync_room')).toBe('ABC')
  })
})

describe('SALVAR', () => {
  it('conectado, envia com o nome guardado', () => {
    const { camp, set } = setup()
    camp.connect('abc', 'Pedro')
    set.mockClear()
    camp.pushOnSave()
    expect(set).toHaveBeenCalledTimes(1)
    expect((set.mock.calls[0][1] as { name: string }).name).toBe('Pedro')
  })

  it('sem nome guardado usa o nome da ficha e depois Player', () => {
    const { camp, set } = setup()
    camp.connect('abc', 'Pedro')
    localStorage.removeItem('arc_sync_name')
    set.mockClear()
    camp.pushOnSave()
    expect((set.mock.calls[0][1] as { name: string }).name).toBe('Heroi')
  })

  it('desconectado, não envia', () => {
    const { camp, set } = setup()
    camp.pushOnSave()
    expect(set).not.toHaveBeenCalled()
  })
})

describe('abertura', () => {
  it('reconecta sozinha com sala e nome guardados', () => {
    localStorage.setItem('arc_sync_room', 'MESA')
    localStorage.setItem('arc_sync_name', 'Ana')
    const { camp, set, last } = setup()
    camp.autoConnect()
    expect(set).toHaveBeenCalledTimes(1)
    expect(set.mock.calls[0][0]).toMatch(/^arc_campaigns\/MESA\/players\/player_/)
    expect(last().connected).toBe(true)
  })

  it('sem nome guardado, ou sem configuração, não reconecta', () => {
    localStorage.setItem('arc_sync_room', 'MESA')
    const a = setup()
    a.camp.autoConnect()
    expect(a.set).not.toHaveBeenCalled()
    localStorage.setItem('arc_sync_name', 'Ana')
    localStorage.removeItem('arc_fb_config')
    const b = setup()
    b.camp.autoConnect()
    expect(b.set).not.toHaveBeenCalled()
  })

  it('savedSync devolve os padrões da V3 ou o que foi guardado', () => {
    expect(savedSync()).toEqual({ room: 'INTITULATIONS', name: '' })
    localStorage.setItem('arc_sync_room', 'MESA')
    expect(savedSync()).toEqual({ room: 'INTITULATIONS', name: '' }) // V3 só preenche com os dois
    localStorage.setItem('arc_sync_name', 'Ana')
    expect(savedSync()).toEqual({ room: 'MESA', name: 'Ana' })
  })
})

describe('configuração do Firebase', () => {
  it('saveConfig grava sempre o FB_CFG embutido e avisa que está pronto', () => {
    localStorage.removeItem('arc_fb_config')
    const { camp, last } = setup()
    camp.saveConfig()
    expect(JSON.parse(localStorage.getItem('arc_fb_config')!)).toEqual(FB_CFG)
    expect(fbLoadConfig()).toEqual(FB_CFG)
    expect(last().state).toBe('on')
    expect(last().msg).toBe('FIREBASE PRONTO — insira o código da campanha')
  })

  it('fbLoadConfig ignora JSON quebrado', () => {
    localStorage.setItem('arc_fb_config', '{x')
    expect(fbLoadConfig()).toBeNull()
  })
})
