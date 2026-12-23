// Sincronização da campanha com o painel do Mestre (V3 :5666-5870).
// O painel lê arc_campaigns/{SALA}/players/{pid}; o formato do envio vem de buildGMPayload e não muda.
import { FB_CFG } from '../cloud/firebase'
import { buildGMPayload } from '../logic/gmPayload'
import type { Sheet } from '../sheet/types'

export type SyncState = 'off' | 'connecting' | 'on' | 'err'
export interface SyncView {
  state: SyncState
  msg: string
  connected: boolean
  pid: string // texto do #syncPidDisp: 'ID: ' + final do pid, vazio desconectado
}
export type Sender = (path: string, value: unknown) => Promise<unknown>

export interface CampaignDeps {
  getSender(): Sender // pode lançar (o SDK não iniciou)
  getSheet(): Sheet // a ficha de agora, não a de quando o intervalo começou
  onChange(v: SyncView): void
}

export interface Campaign {
  // devolve o que faltou, para a tela abrir o modal ou focar o campo (V3 syncConnect)
  connect(room: string, name: string): 'config' | 'room' | 'name' | null
  disconnect(): void
  pushOnSave(): void
  autoConnect(): void
  saveConfig(): void
  dispose(): void
}

export const OFFLINE_VIEW: SyncView = {
  state: 'off',
  msg: 'SYNC OFFLINE — configure o Firebase e insira o código da campanha',
  connected: false,
  pid: '',
}

const PUSH_EVERY = 30000

export function fbLoadConfig(): typeof FB_CFG | null {
  const raw = localStorage.getItem('arc_fb_config')
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

// valores iniciais dos campos: a V3 só preenche quando há sala e nome guardados (:5857)
export function savedSync(): { room: string; name: string } {
  const room = localStorage.getItem('arc_sync_room')
  const name = localStorage.getItem('arc_sync_name')
  return room && name ? { room, name } : { room: 'INTITULATIONS', name: '' }
}

const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e))

export function createCampaign(deps: CampaignDeps): Campaign {
  let view = OFFLINE_VIEW
  let sender: Sender | null = null
  let timer: ReturnType<typeof setInterval> | undefined
  let conn: { room: string; pid: string; token: number; sheetSent?: string } | null = null
  let token = 0
  let disposed = false

  const show = (patch: Partial<SyncView>) => {
    if (disposed) return
    view = { ...view, ...patch }
    deps.onChange(view)
  }

  // Ficha inteira, para o Mestre abrir em ?ver=SALA/pid (só ele lê, ver database.rules.json). Vai como texto pelo
  // mesmo motivo da nuvem (cloud.ts) e só quando muda, porque leva a foto. Falhar aqui não derruba o resumo.
  const pushSheet = (s: Sheet) => {
    const c = conn!
    const json = JSON.stringify(s)
    if (json === c.sheetSent) return
    sender!(`arc_campaign_sheets/${c.room}/${c.pid}`, { json, at: Date.now() }).then(
      () => {
        c.sheetSent = json
      },
      (err: unknown) => console.error('Ficha completa não enviada:', err),
    )
  }

  // V3 pushToFirebase (:5784). `name` vazio cai no nome guardado, depois no da ficha.
  const push = (name?: string) => {
    if (!conn) return
    const { room, pid, token: mine } = conn
    // uma resposta atrasada de uma conexão que já acabou não pode mudar o rótulo
    const stale = () => !conn || conn.token !== mine
    try {
      const s = deps.getSheet()
      const payload = buildGMPayload(s, name || localStorage.getItem('arc_sync_name') || s.name || 'Player', Date.now())
      Promise.resolve(sender!(`arc_campaigns/${room}/players/${pid}`, payload)).then(
        () => {
          if (stale()) return
          show({ state: 'on', msg: `SINCRONIZADO ✓ → ${room} | ${new Date().toLocaleTimeString('pt-BR')}` })
          pushSheet(s)
        },
        (err: unknown) => {
          console.error('Push error:', err)
          if (!stale()) show({ state: 'err', msg: 'ERRO AO SINCRONIZAR: ' + errMsg(err) })
        },
      )
    } catch (err) {
      console.error('Push error:', err)
      show({ state: 'err', msg: 'ERRO AO SINCRONIZAR: ' + errMsg(err) })
    }
  }

  // V3 doConnect (:5755)
  const doConnect = (room: string, name: string) => {
    const pidKey = 'arc_pid_' + room
    const pid = localStorage.getItem(pidKey) || 'player_' + Date.now()
    localStorage.setItem(pidKey, pid)
    localStorage.setItem('arc_sync_room', room)
    localStorage.setItem('arc_sync_name', name)
    clearInterval(timer)
    conn = { room, pid, token: ++token }
    show({ state: 'on', msg: `CONECTADO → campanha: ${room} | id: ${pid.slice(-6)}`, connected: true, pid: 'ID: ' + pid.slice(-8) })
    push(name)
    timer = setInterval(() => push(name), PUSH_EVERY)
  }

  // V3 fbInit: o app já tem um único Firebase; "iniciar" é só pegar o banco
  const init = (): boolean => {
    try {
      sender ??= deps.getSender()
      return true
    } catch (err) {
      console.error('Firebase init error:', err)
      show({ state: 'err', msg: 'ERRO AO CARREGAR FIREBASE: ' + errMsg(err) })
      return false
    }
  }

  const stop = () => {
    clearInterval(timer)
    timer = undefined
    conn = null
    token++
  }

  return {
    connect(roomRaw, nameRaw) {
      const room = (roomRaw || '').trim().toUpperCase()
      const name = (nameRaw || '').trim()
      if (!fbLoadConfig()) {
        show({ state: 'err', msg: 'Configure o Firebase primeiro → clique em [ CONFIGURAR ]' })
        return 'config'
      }
      if (!room) {
        show({ state: 'err', msg: 'Preencha o CÓDIGO DA CAMPANHA (combinado com o Mestre)' })
        return 'room'
      }
      if (!name) {
        show({ state: 'err', msg: 'Preencha SEU NOME/APELIDO para o Mestre identificar você' })
        return 'name'
      }
      if (init()) doConnect(room, name)
      return null
    },

    disconnect() {
      stop()
      localStorage.removeItem('arc_sync_room')
      show({ state: 'off', msg: 'SINCRONIZAÇÃO OFFLINE', connected: false, pid: '' })
    },

    // V3 saveData envolvido (:5850)
    pushOnSave() {
      if (conn) push()
    },

    // V3 :5856. Só reconecta com sala, nome e configuração guardados.
    autoConnect() {
      const room = localStorage.getItem('arc_sync_room')
      const name = localStorage.getItem('arc_sync_name')
      if (room && name && fbLoadConfig() && init()) doConnect(room, name)
    },

    // V3 fbSaveConfig (:5688): grava sempre o FB_CFG embutido, não o que foi digitado
    saveConfig() {
      localStorage.setItem('arc_fb_config', JSON.stringify(FB_CFG))
      show({ state: 'connecting', msg: 'CARREGANDO FIREBASE...' })
      if (init()) show({ state: 'on', msg: 'FIREBASE PRONTO — insira o código da campanha' })
    },

    dispose() {
      stop()
      disposed = true
    },
  }
}
