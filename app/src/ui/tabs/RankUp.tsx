// Rank Up dos Títulos (V3 renderRankUp :5125, openRankUp :5149, confirmRankUp :5171, undoRankUp :5186).
// `useRankUp` guarda o estado (painel aberto, desfazer, escolhas de descarte); as peças da tela
// (botão, linha de progresso, barra de nível e painel) ficam em Titulos.tsx ou aqui.
import { useEffect, useRef, useState } from 'react'
import { RANK_SKILL_COUNTS, applyRankUp, isTitleComplete, rankUpStatus } from '../../logic/rankup'
import { useSheet } from '../../sheet/store'
import type { ArtifactTitle, Rank, Title } from '../../sheet/types'
import { arcDialog } from '../Dialog'
import { holdRankTheme, releaseRankTheme } from '../rankTheme'
import { playRankUp, stopRankUp } from './rankUpFx'

interface Undo {
  rank: Rank
  titles: Title[]
  artifactTitles: ArtifactTitle[]
}

const UNDO_MS = 15000
const ok = (c: boolean) => (c ? { color: 'var(--green)' } : undefined)

export function useRankUp() {
  const { s, update } = useSheet()
  const [open, setOpen] = useState(false)
  const [discard, setDiscard] = useState<number[]>([])
  const [undo, setUndo] = useState<Undo | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const rank = s.rank || 'C'
  const st = rankUpStatus(rank, s.nivel, s.titles)

  const openPanel = () => {
    if (!st.ready) return
    setDiscard([])
    setOpen(true)
  }
  const close = () => setOpen(false)

  const confirm = () => {
    const next = st.next
    if (!next) return
    let titles: Title[]
    try {
      titles = applyRankUp(s.titles, rank, discard)
    } catch (e) {
      void arcDialog({ tag: '[ RANK UP ]', title: 'Não foi possível subir de Rank', sub: (e as Error).message, cancel: null })
      return
    }
    // applyRankUp e o resto do app nunca mutam: guardar as listas antigas basta para desfazer
    setUndo({ rank, titles: s.titles, artifactTitles: s.artifactTitles || [] })
    setOpen(false)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setUndo(null), UNDO_MS)
    stopRankUp()
    holdRankTheme(rank) // a cor antiga fica até o impacto
    update((d) => ({ ...d, titles, rank: next }))
    playRankUp(rank, next, releaseRankTheme)
  }

  const undoRankUp = () => {
    if (!undo) return
    update((d) => ({ ...d, titles: undo.titles, artifactTitles: undo.artifactTitles, rank: undo.rank }))
    setUndo(null)
    clearTimeout(timer.current)
  }

  return { st, rank, open: open && st.ready, discard, setDiscard, openPanel, close, confirm, undo: !!undo, undoRankUp }
}
export type RankUpApi = ReturnType<typeof useRankUp>

// Linha de progresso (#rankUpInfo) e barra de nível (#rankLevelBar).
export function RankUpInfo({ r }: { r: RankUpApi }) {
  const { s } = useSheet()
  const { st, rank } = r
  const undoBtn = r.undo ? (
    <>
      {' '}
      <button className="btn btn-gold btn-sm" style={{ marginLeft: 10 }} onClick={r.undoRankUp}>DESFAZER RANK UP</button>
    </>
  ) : null
  const lvl = Number(s.nivel) || 0
  return (
    <>
      <div
        id="rankUpInfo"
        style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 'var(--fs-sm)', color: 'var(--txt-d)', margin: '-6px 0 12px' }}
      >
        {st.next ? (
          <>
            {`PRÓXIMO RANK (${st.next}): `}
            <span style={ok(st.done >= st.needed)}>{`${st.done}/${st.needed} concluídos`}</span>
            {' · '}
            <span style={ok(st.haveAll)}>{`${st.have}/${st.limit} títulos`}</span>
            {undoBtn}
          </>
        ) : (
          <>
            {rank === 'Z' ? 'Amaldiçoado — sem Rank Up.' : 'Rank máximo alcançado.'}
            {undoBtn}
          </>
        )}
      </div>
      <div id="rankLevelBar" className="progress-wrap" style={{ marginBottom: 14, display: st.next ? '' : 'none' }}>
        {st.next && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="lbl">{`PROMOÇÃO PARA RANK ${st.next} — NÍVEL`}</span>
              <span
                style={{
                  fontFamily: "'Share Tech Mono',monospace",
                  fontSize: 17,
                  ...(ok(st.levelOk) ?? { color: 'var(--txt-d)' }),
                }}
              >
                {`${lvl}/${st.reqLevel}`}
              </span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${Math.min(100, (lvl / (st.reqLevel || 1)) * 100)}%` }}></div>
            </div>
          </>
        )}
      </div>
    </>
  )
}

// Painel de confirmação (#rankUpPanel). Desenhado da ficha de agora, não de uma foto do momento da abertura.
export function RankUpPanel({ r }: { r: RankUpApi }) {
  const { s } = useSheet()
  const { st, rank } = r
  const next = st.next
  const all = s.titles.map((t, i) => ({ t, i }))
  const lost = all.filter((x) => !isTitleComplete(x.t))
  const kept = all.filter((x) => isTitleComplete(x.t))
  const names = (xs: typeof all) => xs.map((x) => x.t.name).join(', ')
  const one = st.mustDiscard === 1
  return (
    <div id="rankUpPanel" className="title-card" hidden={!r.open} style={{ borderColor: 'var(--blue)', marginBottom: 14 }}>
      {r.open && next && (
        <>
          <div className={`title-rank rank-${next}`}>{`RANK UP ${rank} → ${next}`}</div>
          {lost.length > 0 && (
            <div className="mt4" style={{ color: 'var(--red)' }}>{`Descartados (incompletos): ${names(lost)}`}</div>
          )}
          {st.mustDiscard ? (
            <>
              <div className="lbl mt4" style={{ color: 'var(--gold)' }}>
                {`TODOS CONCLUÍDOS — ESCOLHA ${st.mustDiscard} PARA DESCARTAR:`}
              </div>
              {kept.map((x) => (
                <label key={x.i} style={{ display: 'block', margin: '6px 0', cursor: 'pointer' }}>
                  <input
                    type={one ? 'radio' : 'checkbox'}
                    name="rankDiscard"
                    value={x.i}
                    checked={r.discard.includes(x.i)}
                    onChange={(e) =>
                      r.setDiscard(
                        one ? [x.i] : e.target.checked ? [...r.discard, x.i] : r.discard.filter((i) => i !== x.i),
                      )
                    }
                  />{' '}
                  {x.t.name}
                </label>
              ))}
            </>
          ) : (
            <div className="mt4">
              {`Sobem para Rank ${next}: `}
              <b>{names(kept)}</b>
            </div>
          )}
          <div className="mt4" style={{ color: 'var(--txt-d)' }}>
            {`As missões dos títulos que sobem serão zeradas e as skills completadas até ${RANK_SKILL_COUNTS[next]}.`}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button className="btn btn-blue btn-sm" onClick={r.confirm}>CONFIRMAR RANK UP</button>
            <button className="btn btn-red btn-sm" onClick={r.close}>CANCELAR</button>
          </div>
        </>
      )}
    </div>
  )
}
