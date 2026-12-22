// Aba TÍTULOS: Rank do personagem, Rank Up, Títulos com skills e missões, evolução (escondida) e
// Títulos de Artefato Mítico. Markup e classes da V3 (ARC_System_V3.html :3050-3093; updateTitlesUI :4918,
// renderTitles :5314, renderArtifactTitles :5283, addTitle :5247, setTitleEvo :5087, gmSetRank :5117).
import { useEffect, useState } from 'react'
import { EVO_SKILLS, RANK_SKILL_COUNTS, currentEvo, titleEvo } from '../../logic/rankup'
import { ACTIONS_LIST } from '../../rules/embedded'
import { fillSkills, validRank } from '../../sheet/defaults'
import { useSheet } from '../../sheet/store'
import type { ArtifactTitle, Quest, Rank, Title, TitleSkill } from '../../sheet/types'
import { arcDialog } from '../Dialog'
import { NumField } from '../Field'
import { holdEvoTheme, holdRankTheme, releaseEvoTheme, releaseRankTheme } from '../rankTheme'
import { RankUpInfo, RankUpPanel, useRankUp } from './RankUp'
import { playRankUp, stopRankUp } from './rankUpFx'

type ListKey = 'titles' | 'artifactTitles'

// Um valor salvo fora da lista continua selecionável (diferença nº 2).
const withSaved = (list: string[], cur: string) => (cur && !list.includes(cur) ? [cur, ...list] : list)

// Skills editáveis de um título; `list` diz de qual lista da ficha ele é.
function TitleSkills({ list, ti, skills }: { list: ListKey; ti: number; skills: TitleSkill[] }) {
  const { update } = useSheet()
  const setSkill = (si: number, patch: Partial<TitleSkill>) =>
    update((d) => {
      const edit = <T extends { skills: TitleSkill[] }>(arr: T[]) =>
        arr.map((t, i) => (i === ti ? { ...t, skills: t.skills.map((sk, j) => (j === si ? { ...sk, ...patch } : sk)) } : t))
      return list === 'titles' ? { ...d, titles: edit(d.titles) } : { ...d, artifactTitles: edit(d.artifactTitles) }
    })
  return (
    <>
      {skills.map((sk, si) => {
        const passiva = sk.action === 'Passiva'
        return (
          <div className="skill-card mt4" key={si}>
            <div className="sk-header">
              <input
                style={{
                  flex: 1, background: 'transparent', border: 'none', borderBottom: '1px solid var(--bd)',
                  color: 'var(--txt)', fontSize: 'var(--fs)', fontWeight: 700, outline: 'none', padding: 2,
                }}
                value={sk.name}
                onChange={(e) => setSkill(si, { name: e.target.value })}
              />
              <div className="sk-meta">
                <select className="action-sel" value={sk.action} onChange={(e) => setSkill(si, { action: e.target.value })}>
                  {withSaved(ACTIONS_LIST, sk.action).map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
                <input
                  className="cost-inp" type="text" value={sk.cost || ''} placeholder="—S" disabled={passiva}
                  style={{ opacity: passiva ? 0.3 : 1 }} onChange={(e) => setSkill(si, { cost: e.target.value })}
                />
              </div>
            </div>
            <textarea
              className="inp mt4" style={{ minHeight: 50 }} placeholder="Descrição da skill..." value={sk.desc || ''}
              onChange={(e) => setSkill(si, { desc: e.target.value })}
            />
          </div>
        )
      })}
    </>
  )
}

const EVO_NAMES = ['Base', 'Evolução', 'Super Evolução']

function TitleCard({ t, ti, isS }: { t: Title; ti: number; isS: boolean }) {
  const { update } = useSheet()
  const ev = isS ? titleEvo(t) : 0
  // skills além do limite da forma ficam guardadas (voltar à forma anterior não perde nada)
  const nSk = isS ? EVO_SKILLS[ev] : t.skills.length
  const quests = t.quests || []
  const setQuest = (qi: number, patch: Partial<Quest>) =>
    update((d) => ({
      ...d,
      titles: d.titles.map((x, i) => (i === ti ? { ...x, quests: (x.quests || []).map((q, j) => (j === qi ? { ...q, ...patch } : q)) } : x)),
    }))
  const patchTitle = (fn: (x: Title) => Title) =>
    update((d) => ({ ...d, titles: d.titles.map((x, i) => (i === ti ? fn(x) : x)) }))

  // V3 setTitleEvo (:5087): evoluir transforma o Título em outro; o nome de cada forma fica guardado
  // e só se pergunta o de uma forma ainda sem nome.
  const setEvo = async (v: string) => {
    const from = titleEvo(t)
    const to = Math.min(2, Math.max(0, parseInt(v, 10) || 0))
    if (to === from) return
    let name = t.evoNames?.[to]
    if (!name) {
      const typed = await arcDialog({
        tag: '[ EVOLUÇÃO ]',
        title: to === 2 ? 'Super Evolução' : to === 1 ? 'Evolução' : 'Forma base',
        sub: `"${t.name}" se torna outro Título.`,
        input: { label: 'NOME DO NOVO TÍTULO', placeholder: 'Ex.: O Imortal Ascendido' },
        ok: 'CONFIRMAR',
      })
      if (typeof typed !== 'string' || !typed) return // cancelou: o seletor continua na forma atual
      name = typed
    }
    const finalName = name
    let prev = 0
    let next = 0
    let evolved = ''
    update((d) => {
      const cur = d.titles[ti]
      if (!cur || titleEvo(cur) !== from) return d // a ficha mudou durante o diálogo
      prev = currentEvo(d)
      const out = {
        ...d,
        titles: d.titles.map((x, i) =>
          i === ti ? { ...x, evoNames: { ...x.evoNames, [from]: x.name }, name: finalName, evo: to } : x,
        ),
      }
      next = currentEvo(out)
      evolved = finalName
      return out
    })
    // descer é correção: sem animação
    if (next > prev) {
      stopRankUp()
      holdEvoTheme(prev)
      playRankUp('S', 'S', releaseEvoTheme, false, { evo: next, title: evolved })
    }
  }

  return (
    <div className={'title-card' + (ev ? ' evo-' + ev : '')}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className={'title-rank rank-' + t.rank}>{`RANK ${t.rank}`}</div>
          <div className="title-name">{t.name}</div>
          {isS && (
            <div className="evo-tool">
              <span className="lbl">EVOLUÇÃO (MESTRE)</span>
              <select className="inp" style={{ width: 'auto' }} value={ev} onChange={(e) => void setEvo(e.target.value)}>
                {EVO_NAMES.map((n, i) => (
                  <option key={i} value={i}>{n}</option>
                ))}
              </select>
            </div>
          )}
        </div>
        <button
          className="w-rem" style={{ fontSize: 25 }}
          onClick={() => update((d) => ({ ...d, titles: d.titles.filter((_, i) => i !== ti) }))}
        >
          ✕
        </button>
      </div>
      <div className="sep"></div>
      <TitleSkills list="titles" ti={ti} skills={t.skills.slice(0, nSk)} />
      <div className="sep"></div>
      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 17, color: 'var(--gold)', letterSpacing: 1, marginBottom: 6 }}>
        MISSÕES DE RANK UP
      </div>
      {quests.map((q, qi) => (
        <div key={qi}>
          <div className="quest-row">
            <input
              style={{
                flex: 1, background: 'transparent', border: 'none', borderBottom: '1px solid var(--bd)',
                color: 'var(--txt-d)', fontSize: 'var(--fs-sm)', outline: 'none', padding: 2,
              }}
              value={q.desc}
              placeholder="Descrição da missão..."
              onChange={(e) => setQuest(qi, { desc: e.target.value })}
            />
            <div className="quest-progress">
              <NumField className="quest-cur" min={0} keepZero value={Number(q.cur) || 0} onValue={(n) => setQuest(qi, { cur: n })} />
              <span style={{ color: 'var(--txt-d)' }}>/</span>
              <NumField className="quest-tot" min={0} keepZero value={Number(q.total) || 0} onValue={(n) => setQuest(qi, { total: n })} />
            </div>
            <button
              className="w-rem"
              onClick={() => patchTitle((x) => ({ ...x, quests: (x.quests || []).filter((_, j) => j !== qi) }))}
            >
              ✕
            </button>
          </div>
          <div className="progress-wrap mt4">
            <div className="progress-bar">
              <div className="progress-fill gold" style={{ width: `${q.total > 0 ? Math.min(100, ((q.cur || 0) / q.total) * 100) : 0}%` }}></div>
            </div>
          </div>
        </div>
      ))}
      <button
        className="dashed-btn dashed-gold mt4" style={{ fontSize: 15 }}
        onClick={() => patchTitle((x) => ({ ...x, quests: [...(x.quests || []), { desc: '', total: 0, cur: 0 }] }))}
      >
        + MISSÃO
      </button>
    </div>
  )
}

// Títulos de Artefato Mítico: fora do limite e do Rank Up; seguem o Rank atual do personagem
// (e ganham as skills dele quando o personagem sobe de Rank).
function ArtifactCard({ t, ti, rank, ev }: { t: ArtifactTitle; ti: number; rank: Rank; ev: number }) {
  const { update } = useSheet()
  return (
    <div className={'title-card artifact-card' + (ev ? ' evo-' + ev : '')}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className={'title-rank rank-' + rank}>{`ARTEFATO MÍTICO · RANK ${rank}`}</div>
          <div className="title-name">{t.name}</div>
        </div>
        <button
          className="w-rem" style={{ fontSize: 25 }}
          onClick={() => update((d) => ({ ...d, artifactTitles: d.artifactTitles.filter((_, i) => i !== ti) }))}
        >
          ✕
        </button>
      </div>
      <div className="sep"></div>
      <TitleSkills list="artifactTitles" ti={ti} skills={t.skills} />
    </div>
  )
}

export default function Titulos() {
  const { s, update } = useSheet()
  const r = useRankUp()
  const [gmBar, setGmBar] = useState(false)
  const rank = validRank(s.rank)
  const isS = rank === 'S'
  const { st } = r
  const full = s.titles.length >= st.limit
  const artifacts = s.artifactTitles || []

  // As skills que faltam (forma atual de um Título de Rank S, Rank atual dos Artefatos) entram na ficha,
  // como o renderTitles da V3 fazia ao desenhar.
  useEffect(() => {
    const needT = isS && s.titles.some((t) => t.skills.length < EVO_SKILLS[titleEvo(t)])
    const needA = s.artifactTitles.some((t) => t.skills.length < RANK_SKILL_COUNTS[rank])
    if (!needT && !needA) return
    update((d) => ({
      ...d,
      titles: isS ? d.titles.map((t) => ({ ...t, skills: fillSkills(t.skills, EVO_SKILLS[titleEvo(t)]) })) : d.titles,
      artifactTitles: d.artifactTitles.map((t) => ({ ...t, skills: fillSkills(t.skills, RANK_SKILL_COUNTS[rank]) })),
    }))
  }, [isS, rank, s.titles, s.artifactTitles, update])

  // Ferramentas escondidas do Mestre (V3 :5193-5204): Ctrl+Alt+E mostra o seletor de evolução (ou o
  // link com #evo), Ctrl+Alt+M a barra de Rank. Ao sair, solta a animação e o tema que ela segurava.
  useEffect(() => {
    const root = document.documentElement
    if (location.hash === '#evo') root.classList.add('evo-tools')
    const onKey = (e: KeyboardEvent) => {
      const alt = (e.ctrlKey && e.altKey) || e.getModifierState('AltGraph')
      if (!alt || e.repeat) return
      if (e.code === 'KeyE') root.classList.toggle('evo-tools')
      if (e.code === 'KeyM') setGmBar((v) => !v)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      root.classList.remove('evo-tools')
      stopRankUp()
      releaseRankTheme()
      releaseEvoTheme()
    }
  }, [])

  // V3 gmSetRank (:5117): correções são silenciosas; só a ida para Z toca a animação.
  const gmSetRank = (v: string) => {
    const next = validRank(v)
    const prev = rank
    const anim = next === 'Z' && prev !== 'Z'
    if (anim) {
      stopRankUp()
      holdRankTheme(prev)
    }
    update((d) => ({ ...d, rank: next }))
    if (anim) playRankUp(prev, 'Z', releaseRankTheme)
  }

  // V3 addTitle (:5247)
  const addTitle = async () => {
    if (full) return
    const skillCount = RANK_SKILL_COUNTS[rank] || 1
    const name = await arcDialog({
      tag: '[ NOVO TÍTULO ]',
      title: 'Adicionar Título',
      sub: `Rank ${rank} · ${s.titles.length + 1}/${st.limit} títulos`,
      input: { label: 'NOME DO TÍTULO', placeholder: 'Ex.: O Imortal' },
      ok: 'ADICIONAR',
    })
    if (typeof name !== 'string' || !name) return
    const skills = fillSkills([], skillCount)
    update((d) => ({ ...d, titles: [...d.titles, { name, rank, skills, quests: [{ desc: '', total: 0, cur: 0 }] }] }))
  }

  // V3 addArtifactTitle (:5303): as skills vêm do Rank, no efeito acima
  const addArtifactTitle = async () => {
    const name = await arcDialog({
      tag: '[ ARTEFATO MÍTICO ]',
      title: 'Título de Artefato',
      sub: `Segue o Rank atual (${rank}) e não conta para o limite de títulos.`,
      input: { label: 'NOME DO TÍTULO', placeholder: 'Ex.: O Imortal' },
      ok: 'ADICIONAR',
    })
    if (typeof name !== 'string' || !name) return
    update((d) => ({ ...d, artifactTitles: [...(d.artifactTitles || []), { name, skills: [] }] }))
  }

  const ev = currentEvo(s)
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div>
          <span className="lbl">RANK DO PERSONAGEM:</span>
          <span id="rankDisplay" className={'rank-' + (s.rank || 'C')} style={{ fontFamily: "'Orbitron',monospace", fontSize: 25, marginLeft: 10 }}>
            {s.rank || 'C'}
          </span>
          <span id="titleCountDisp" style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 17, color: 'var(--txt-d)', marginLeft: 12 }}>
            {`${s.titles.length}/${st.limit} títulos`}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {/* "modo Mestre" só esconde o seletor (Ctrl+Alt+M); proteção por honra, não por segurança */}
          <div id="gmRankBar" style={{ display: gmBar ? 'flex' : 'none', gap: 6, alignItems: 'center' }}>
            <span className="lbl">MESTRE · RANK</span>
            <select className="inp" id="charRank" style={{ width: 'auto' }} value={rank} onChange={(e) => gmSetRank(e.target.value)}>
              {['C', 'B', 'A', 'S', 'Z'].map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </div>
          <button
            className="btn btn-blue btn-sm" id="rankUpBtn" style={{ whiteSpace: 'nowrap', display: st.next ? '' : 'none' }}
            disabled={!st.ready} onClick={r.openPanel}
          >
            {st.next ? `▲ RANK UP → ${st.next}` : ''}
          </button>
          <button
            className="btn btn-gold btn-sm" id="addTitleBtn" style={{ whiteSpace: 'nowrap' }} disabled={full}
            title={full ? `Máximo de ${st.limit} títulos para Rank ${rank}` : ''} onClick={() => void addTitle()}
          >
            + ADICIONAR TÍTULO
          </button>
        </div>
      </div>
      <RankUpInfo r={r} />
      <RankUpPanel r={r} />
      <div id="titlesWrap">
        {s.titles.length === 0 ? (
          <div className="empty-msg">Nenhum título. Clique em "+ Adicionar Título".</div>
        ) : (
          s.titles.map((t, ti) => <TitleCard key={ti} t={t} ti={ti} isS={isS} />)
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, margin: '28px 0 12px' }}>
        <div>
          <span className="lbl" style={{ color: 'var(--purple-b)' }}>TÍTULOS DE ARTEFATO MÍTICO</span>
          <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 'var(--fs-sm)', color: 'var(--txt-d)', marginLeft: 12 }}>
            sem limite · não contam para o Rank Up
          </span>
        </div>
        <button className="btn btn-gold btn-sm" style={{ whiteSpace: 'nowrap' }} onClick={() => void addArtifactTitle()}>
          + TÍTULO DE ARTEFATO
        </button>
      </div>
      <div id="artifactTitlesWrap">
        {artifacts.length === 0 ? (
          <div className="empty-msg">Nenhum título de Artefato Mítico.</div>
        ) : (
          artifacts.map((t, ti) => <ArtifactCard key={ti} t={t} ti={ti} rank={rank} ev={ev} />)
        )}
      </div>
    </>
  )
}
