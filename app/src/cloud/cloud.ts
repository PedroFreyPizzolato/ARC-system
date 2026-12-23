import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'
import { onValue, ref, runTransaction, serverTimestamp, type DatabaseReference } from 'firebase/database'
import { useSyncExternalStore } from 'react'
import { downloadChar } from '../logic/download'
import { onPersist, SAVE_KEY, stopPersist } from '../sheet/persist'
import { arcDialog } from '../ui/Dialog'
import { cloudDecide, type CloudMeta } from './decide'
import { initFirebase } from './firebase'

// FICHA NA NUVEM (V3 :5495-5670) — arc_sheets/{uid} = { rev, json, at }.
// A ficha vai como texto JSON: o Realtime Database descarta listas vazias e proíbe "." e "/" em chaves,
// o que corromperia o objeto da ficha.
const CLOUD_META = 'arc_cloud_meta' // { uid, rev, dirty }: de qual versão da nuvem saiu a ficha local

interface Remote {
  rev: number
  json: string
  at: number
}

export type CloudState = 'off' | 'connecting' | 'on' | 'err'
export interface CloudSnapshot {
  state: CloudState
  label: string
  button: string
  title: string
  ready: boolean // o SDK iniciou: só então o botão de login aparece
}

const C: {
  user: User | null
  ref: DatabaseReference | null
  unsubRef: (() => void) | null
  meta: CloudMeta | null
  remote: Remote | null
  known: boolean
  pushing: boolean
  asking: boolean
  paused: boolean
  online: boolean
  localFull: boolean
  timer: number | undefined
  lastJson: string
} = {
  user: null, ref: null, unsubRef: null, meta: null, remote: null, known: false, pushing: false,
  asking: false, paused: false, online: true, localFull: false, timer: undefined, lastJson: '',
}

// ── estado visível (cloudStatus) ──────────────────────────────────────────
let snap: CloudSnapshot = {
  state: 'off', label: 'SÓ NESTE APARELHO', button: '[ ENTRAR COM GOOGLE ]', title: 'Salvar a ficha na nuvem', ready: false,
}
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const subscribe = (f: () => void) => {
  subs.add(f)
  return () => {
    subs.delete(f)
  }
}

function status(state: CloudState, label: string): void {
  snap = {
    ...snap,
    state,
    label,
    button: C.paused ? '[ ESCOLHER VERSÃO ]' : C.user ? '[ SAIR ]' : '[ ENTRAR COM GOOGLE ]',
    title: C.user ? 'Conectado como ' + (C.user.email || '') : 'Salvar a ficha na nuvem',
  }
  emit()
}

function setReady(ready: boolean): void {
  snap = { ...snap, ready }
  emit()
}

export function useCloud(): CloudSnapshot & { click(): void } {
  const s = useSyncExternalStore(subscribe, () => snap)
  return { ...s, click: cloudClick }
}

// ── metadados locais ──────────────────────────────────────────────────────
function setMeta(meta: CloudMeta): void {
  C.meta = meta
  // Navegador cheio: arc_v1 ficou velha, então a próxima abertura deve buscar a da nuvem.
  const stored = C.localFull ? { uid: meta.uid, rev: 0, dirty: false } : meta
  try {
    localStorage.setItem(CLOUD_META, JSON.stringify(stored))
  } catch {
    /* sem espaço: a próxima abertura decide pela ficha local */
  }
}

function idleStatus(): void {
  if (!C.user || !C.known || C.paused || C.asking) return
  const pending = C.pushing || (C.meta && C.meta.dirty)
  if (!C.online) status('err', 'SEM INTERNET — SALVO NESTE APARELHO')
  else if (pending) status('connecting', 'SALVANDO...')
  else status('on', 'SALVO NA NUVEM ✓')
}

function fail(e: unknown): void {
  console.error('Nuvem:', e)
  status('err', 'ERRO NA NUVEM — SALVO SÓ NESTE APARELHO')
}

function schedule(ms: number): void {
  clearTimeout(C.timer)
  C.timer = window.setTimeout(reconcile, ms)
}

// Chamado pelo persist a cada mudança. ok=false: o navegador recusou gravar.
function changed(ok: boolean, json: string): void {
  C.lastJson = json
  C.localFull = !ok
  const m = C.meta || { uid: C.user ? C.user.uid : null, rev: 0, dirty: false }
  setMeta({ ...m, dirty: true })
  if (!ok) status('err', 'NAVEGADOR SEM ESPAÇO — USE [ EXPORTAR ]')
  if (C.user) schedule(1500)
}

// ── login ─────────────────────────────────────────────────────────────────
function onUser(user: User | null): void {
  C.unsubRef?.()
  clearTimeout(C.timer)
  Object.assign(C, { user, ref: null, unsubRef: null, remote: null, known: false, paused: false })
  if (!user) {
    status('off', 'SÓ NESTE APARELHO')
    return
  }
  status('connecting', 'ABRINDO FICHA DA NUVEM...')
  const r = ref(initFirebase().db, 'arc_sheets/' + user.uid)
  C.ref = r
  C.unsubRef = onValue(
    r,
    (s) => {
      C.remote = s.val() as Remote | null
      C.known = true
      void reconcile()
    },
    fail,
  )
}

export function cloudClick(): void {
  if (C.paused) {
    C.paused = false
    void reconcile()
    return
  }
  const { auth } = initFirebase()
  if (C.user) {
    void signOut(auth)
    return
  }
  signInWithPopup(auth, new GoogleAuthProvider()).catch((e: { code?: string }) => {
    if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return
    console.error('Login:', e)
    status('err', e.code === 'auth/popup-blocked' ? 'O NAVEGADOR BLOQUEOU A JANELA DE LOGIN' : 'FALHA NO LOGIN: ' + e.code)
  })
}

// ── conciliação ───────────────────────────────────────────────────────────
const charOf = (json: string): string => {
  try {
    const d = JSON.parse(json)
    return `${d.name || d.fullName || 'sem nome'}, nível ${d.nivel || 0}`
  } catch {
    return 'ilegível'
  }
}

async function reconcile(): Promise<void> {
  if (!C.user || !C.known || C.pushing || C.asking || C.paused) return
  const uid = C.user.uid
  const remote = C.remote
  const rev = remote ? remote.rev : 0
  const hasLocal = localStorage.getItem(SAVE_KEY) !== null || !!(C.meta && C.meta.dirty)
  // Mesmo conteúdo (ex.: a aba fechou logo depois de enviar): só adota a versão.
  if (remote && remote.json === C.lastJson) {
    setMeta({ uid, rev, dirty: false })
    idleStatus()
    return
  }
  const act = cloudDecide(uid, C.meta, hasLocal, rev)
  if (act === 'push') return push(rev)
  if (act === 'load') return load(remote!)
  if (act === 'none') {
    idleStatus()
    return
  }

  C.asking = true
  status('err', 'ESCOLHA QUAL FICHA USAR')
  const useOther =
    act === 'ask'
      ? await arcDialog({
          tag: '[ FICHA NA NUVEM ]',
          title: 'Existem duas versões da ficha',
          sub: `Nuvem: ${charOf(remote!.json)} (salva em ${new Date(remote!.at).toLocaleString('pt-BR')})\nEste aparelho: ${charOf(C.lastJson)}\n\nA versão não escolhida será baixada como arquivo, para você não perder nada.`,
          ok: 'USAR A DA NUVEM',
          cancel: 'USAR A DESTE APARELHO',
        })
      : await arcDialog({
          tag: '[ FICHA NA NUVEM ]',
          title: 'A ficha deste aparelho é de outra conta',
          sub: `Ficha aberta: ${charOf(C.lastJson)}\nEsta conta ainda não tem ficha na nuvem.\n\nSe começar em branco, a ficha aberta será baixada como arquivo.`,
          ok: 'COMEÇAR EM BRANCO',
          cancel: 'USAR ESTA FICHA',
        })
  C.asking = false
  if (!C.user || C.user.uid !== uid) return
  if (useOther === null) {
    C.paused = true
    status('err', 'NUVEM PAUSADA — FALTA ESCOLHER A FICHA')
    return
  }
  if ((C.remote ? C.remote.rev : 0) !== rev) return reconcile() // mudou enquanto a pergunta estava aberta
  if (!useOther) {
    if (remote) downloadChar(remote.json, 'nuvem')
    return push(rev)
  }
  downloadChar(C.lastJson, 'aparelho')
  if (remote) return load(remote)
  // Começar em branco: apaga a ficha local e recarrega, como a V3 (sem passar pelo persist, que marcaria a ficha como alterada).
  stopPersist()
  localStorage.removeItem(SAVE_KEY)
  localStorage.removeItem(CLOUD_META)
  location.reload()
}

// Recarregar a página reaproveita a abertura normal, o único caminho que monta a ficha inteira
// e que não passa pelo persist (a ficha trocada não conta como edição).
function load(remote: Remote): void {
  try {
    JSON.parse(remote.json)
    localStorage.setItem(SAVE_KEY, remote.json)
  } catch (e) {
    fail(e)
    return
  }
  stopPersist()
  setMeta({ uid: C.user!.uid, rev: remote.rev, dirty: false })
  location.reload()
}

// Transação: só grava se a nuvem ainda estiver na versão `base`; senão outro aparelho salvou antes.
async function push(base: number): Promise<void> {
  const uid = C.user!.uid
  const r = C.ref!
  const json = C.lastJson
  C.pushing = true
  setMeta({ uid, rev: base, dirty: true })
  idleStatus()
  try {
    const res = await runTransaction(
      r,
      (cur: Remote | null) => (cur && cur.rev !== base ? undefined : { rev: base + 1, json, at: serverTimestamp() }),
      { applyLocally: false },
    )
    C.pushing = false
    if (!C.user || C.user.uid !== uid) {
      // trocou de conta durante o envio: o reconcile da nova conta foi ignorado por `pushing`, então roda de novo
      if (C.user) void reconcile()
      return
    }
    const got = res.snapshot.val() as Remote | null
    if (!C.remote || (got && got.rev > C.remote.rev)) C.remote = got
    if (res.committed) setMeta({ uid, rev: base + 1, dirty: C.lastJson !== json })
    void reconcile()
  } catch (e) {
    C.pushing = false
    if (!C.user || C.user.uid !== uid) {
      if (C.user) void reconcile()
      return
    }
    fail(e)
    schedule(15000)
  }
}

// ── início ────────────────────────────────────────────────────────────────
let started = false
let unsubAuth: (() => void) | null = null
let unsubConn: (() => void) | null = null

// V3 cloudInit (:5531): carrega o SDK; se falhar, avisa e tenta de novo quando a internet voltar.
function connect(): void {
  try {
    const { auth, db } = initFirebase()
    unsubAuth?.()
    unsubConn?.()
    unsubAuth = onAuthStateChanged(auth, onUser)
    unsubConn = onValue(ref(db, '.info/connected'), (s) => {
      C.online = !!s.val()
      idleStatus()
    })
    setReady(true)
  } catch (e) {
    console.error('Nuvem:', e)
    status('err', 'SEM INTERNET — SALVO SÓ NESTE APARELHO')
    addEventListener('online', connect, { once: true })
  }
}

// Chamado pelo SheetProvider (onLoaded) com a ficha que ele acabou de carregar, antes de qualquer edição chegar
// ao persist: a V3 só ligava a nuvem no fim do init(), depois de ter a ficha na tela. `json` é essa mesma ficha.
export function startCloud(json: string): void {
  if (started) return
  started = true
  try {
    C.meta = JSON.parse(localStorage.getItem(CLOUD_META) || 'null')
  } catch {
    /* meta corrompida: começa sem */
  }
  C.lastJson = json
  onPersist(changed)
  // Trocou de app/aba no celular: envia já, sem esperar a pausa de digitação.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && C.meta && C.meta.dirty) void reconcile()
  })
  if (!location.protocol.startsWith('http')) return // o login do Google não funciona em arquivo local
  connect()
}
