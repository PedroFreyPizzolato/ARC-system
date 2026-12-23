// Ficha completa de um jogador, só para leitura, aberta pelo painel do Mestre em ?ver=SALA/pid.
// Não monta SheetProvider, nuvem nem campanha: nada aqui grava na ficha deste navegador nem na do jogador.
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, type User } from 'firebase/auth'
import { onValue, ref } from 'firebase/database'
import { useEffect, useMemo, useState } from 'react'
import { initFirebase } from '../cloud/firebase'
import { loadSheet } from '../sheet/defaults'
import { SheetContext } from '../sheet/store'
import { HeaderChar, SheetTabs } from './SheetView'

const noop = () => {}

// devolve o caminho no banco, ou null se `ver` não for SALA/pid
export function viewerPath(ver: string): string | null {
  return /^[^/.#$[\]]+\/[^/.#$[\]]+$/.test(ver) ? 'arc_campaign_sheets/' + ver : null
}

// Qualquer um pode escrever em arc_campaign_sheets: foto só embutida, para um link externo não revelar o IP do Mestre
export function viewerSheet(json: string) {
  const s = loadSheet(json)
  return typeof s.photo === 'string' && s.photo.startsWith('data:image/') ? s : { ...s, photo: '' }
}

export default function Viewer({ ver }: { ver: string }) {
  const path = viewerPath(ver)
  const [user, setUser] = useState<User | null>()
  const [remote, setRemote] = useState<{ json: string; at: number } | null>()
  const [err, setErr] = useState('')

  useEffect(() => onAuthStateChanged(initFirebase().auth, setUser), [])
  useEffect(() => {
    setRemote(undefined)
    setErr('')
    if (!user || !path) return
    return onValue(
      ref(initFirebase().db, path),
      (snap) => setRemote(snap.val()),
      () => setErr(`Esta conta não tem acesso de Mestre.\nUID desta conta: ${user.uid}`),
    )
  }, [user, path])

  const s = useMemo(() => (remote ? viewerSheet(remote.json) : null), [remote])

  const login = () => {
    signInWithPopup(initFirebase().auth, new GoogleAuthProvider()).catch((e: { code?: string }) => {
      if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return
      console.error('Login:', e)
      setErr(e.code === 'auth/popup-blocked' ? 'O navegador bloqueou a janela de login.' : 'Falha no login: ' + e.code)
    })
  }

  if (!s) {
    const msg = !path
      ? 'Endereço inválido: abra a ficha pelo botão do painel do Mestre.'
      : err ||
        (user === null
          ? 'Entre com a conta Google do Mestre para ver a ficha.'
          : remote === null
            ? 'Este jogador ainda não enviou a ficha completa.\nEla chega quando ele abrir intitulations.web.app conectado à campanha.'
            : 'Carregando...')
    return (
      <div className="wrap" role="status" style={{ padding: 40, textAlign: 'center', whiteSpace: 'pre-line' }}>
        <p style={{ marginBottom: 20 }}>{msg}</p>
        {path && user === null && <button className="btn btn-gold" onClick={login}>[ ENTRAR COM GOOGLE ]</button>}
      </div>
    )
  }

  return (
    <SheetContext.Provider value={{ s, update: noop, replace: noop }}>
      <div className="wrap">
        <header>
          <div className="evo-sheen" aria-hidden="true"></div>
          <HeaderChar />
          <div className="hdr-right">
            <span id="viewLbl" style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 17 }}>
              {`SÓ LEITURA · ATUALIZADA EM ${new Date(remote!.at).toLocaleString('pt-BR')}`}
            </span>
          </div>
        </header>
        <SheetTabs readOnly />
      </div>
    </SheetContext.Provider>
  )
}
