// Aba FICHA, parte 2: efeitos neg/pos, testes de morte, degradação, DoTs e a tabela de ações.
// Markup, ids e classes da V3 (ARC_System_V3.html :2700-2842 e as funções de :4224 e :4757-4850).
// Tudo que vem da ficha ou das regras é texto do React, nunca HTML (diferença nº 18).
import { useState } from 'react'
import { useRules } from '../../rules/RulesContext'
import type { Sheet } from '../../sheet/types'
import Panel from '../Panel'
import { useSet } from './FichaCombate'

// ───────────── EFEITOS NEGATIVOS/POSITIVOS (V3 renderDotExtras :4762) ─────────────

export function Efeitos() {
  const { s, update } = useSet()
  const { STATUS_NEG, STATUS_POS, STATUS_DESC, STATUS_DURATIONS } = useRules()
  const extras = s.dotExtras || []
  // troca o item i por uma cópia com `patch`; o resto da lista fica como está
  const edit = (i: number, patch: Partial<Sheet['dotExtras'][number]>) =>
    update((d) => ({ ...d, dotExtras: d.dotExtras.map((x, k) => (k === i ? { ...x, ...patch } : x)) }))
  return (
    <Panel title="EFEITOS NEGATIVOS/POSITIVOS">
      <div id="dotExtrasWrap">
        {extras.map((ex, i) => {
          const desc = ex.effect && STATUS_DESC[ex.effect]
          return (
            <div key={i} className={'dot-block mt8 dot-extra-entry' + (ex.type === 'pos' ? ' pos' : ' neg')}>
              <div className="dot-header">
                <select className="action-sel" value={ex.type} onChange={(e) => edit(i, { type: e.target.value })} style={{ width: 80 }}>
                  <option value="neg">Neg</option>
                  <option value="pos">Pos</option>
                </select>
                <select
                  className="action-sel" value={ex.effect} style={{ flex: 1, margin: '0 6px' }}
                  // V3 extraEffectChange (:4794): a duração padrão do status entra junto
                  onChange={(e) => edit(i, { effect: e.target.value, dur: STATUS_DURATIONS[e.target.value] || '' })}
                >
                  <option value="">— efeito —</option>
                  {(ex.type === 'pos' ? STATUS_POS : STATUS_NEG).map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                <button
                  className="w-rem" style={{ marginLeft: 6 }}
                  onClick={() => update((d) => ({ ...d, dotExtras: d.dotExtras.filter((_, k) => k !== i) }))}
                >✕</button>
              </div>
              {desc ? <div className="sk-desc mt4">{desc}</div> : null}
              <div className="dot-fields mt4">
                <div className="dot-field">
                  <span className="dot-lbl">DURAÇÃO</span>
                  <input className="dot-inp" style={{ width: 120 }} value={ex.dur} onChange={(e) => edit(i, { dur: e.target.value })} />
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <button
        className="dashed-btn"
        onClick={() => update((d) => ({ ...d, dotExtras: [...d.dotExtras, { effect: '', type: 'neg', dur: '', on: false }] }))}
      >+ ADICIONAR EFEITO</button>
    </Panel>
  )
}

// ───────────── TESTES DE MORTE e DEGRADAÇÃO (V3 :4261-4282) ─────────────

const DEG_LABELS = [
  'Nenhuma queda',
  '1ª — nada acontece',
  '2ª — HP máximo -25%; recupera em descanso longo ou 2 sessões sem cair',
  '3ª — perde membro permanentemente',
  '4ª — MORTE',
]
const DEATH_BTN = { width: 36, height: 36, fontSize: 28 } as const

function Death({ label, color, cls, id, field }: {
  label: string; color: string; cls: string; id: string; field: 'deathSuc' | 'deathMort'
}) {
  const { s, update } = useSet()
  const change = (d: number) => update((x) => ({ ...x, [field]: Math.max(0, Math.min(3, (x[field] || 0) + d)) }))
  return (
    <div className="death-col">
      <div className="death-row"><span className="death-label" style={{ color }}>{label}</span></div>
      <div className="death-row">
        <div className="death-col"><button className="c-btn" onClick={() => change(-1)} style={DEATH_BTN}>-</button></div>
        <div className={'death-num ' + cls} id={id}>{s[field] || 0}</div>
        <div className="death-col"><button className="c-btn" onClick={() => change(1)} style={DEATH_BTN}>+</button></div>
      </div>
    </div>
  )
}

export function TestesMorte() {
  const { s, update } = useSet()
  const deg = s.degradacao || []
  let count = 0
  deg.forEach((on, i) => { if (on) count = i + 1 })
  const toggle = (i: number) => update((d) => {
    const g = [...d.degradacao]
    g[i] = !g[i]
    return { ...d, degradacao: g }
  })
  return (
    <Panel title="TESTES DE MORTE" className="panel-purple">
      <div className="g2" style={{ gap: 20 }}>
        <Death label="SUCESSOS" color="var(--green)" cls="suc" id="deathSucVal" field="deathSuc" />
        <Death label="FALHAS" color="var(--red)" cls="mort" id="deathMortVal" field="deathMort" />
      </div>
      <div className="sep" style={{ opacity: 0 }}></div>
      <div className="lbl mb8">DEGRADAÇÃO CORPORAL</div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={'degradpip' + (deg[i] ? ' on' : '')} id={'deg' + i} onClick={() => toggle(i)}></div>
        ))}
        <span style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 16, color: 'var(--txt-d)', marginLeft: 6 }} id="degLabel">
          {DEG_LABELS[count] || 'Nenhuma queda'}
        </span>
      </div>
    </Panel>
  )
}

// ───────────── DoTs ATIVOS (V3 updateDotUI :4224, renderDotDescs :4811) ─────────────

type DotKey = 'dotSang' | 'dotQueim' | 'dotEnv'

// V3 _sysItem (:4806): primeiro item de SYSTEMS.dot cujo nome, sem acento e em minúsculas, começa com `needle`
const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

function DotDesc({ id, needle }: { id: string; needle: string }) {
  const { SYSTEMS } = useRules()
  const it = SYSTEMS.dot?.items.find((x) => norm(x.name).indexOf(needle) === 0)
  return (
    <div className="sk-desc mt8" id={id}>
      {it ? (
        <>
          {/* cada frase (quando toma dano · efeitos adicionais · como remover) no seu bloco */}
          {it.desc.split(/(?<=\.)\s+/).filter(Boolean).map((p, i) => (
            <div key={i} style={{ padding: '3px 0 3px 8px', borderLeft: '2px solid rgba(255,255,255,.12)', marginBottom: 4 }}>{p}</div>
          ))}
          {it.note ? <div style={{ marginTop: 6, opacity: 0.6, fontStyle: 'italic' }}>{it.note}</div> : null}
        </>
      ) : null}
    </div>
  )
}

function DotToggle({ field, id }: { field: DotKey; id: string }) {
  const { s, update } = useSet()
  const on = !!s[field]?.on
  return (
    <button
      className={'dot-toggle' + (on ? ' on' : '')} id={id}
      onClick={() => update((d) => ({ ...d, [field]: { ...d[field], on: !d[field].on } }))}
    >{on ? 'ON' : 'OFF'}</button>
  )
}

function Stacks({ id, field, max }: { id: string; field: 'dotSang' | 'dotQueim'; max: number }) {
  const { s, update } = useSet()
  const cur = s[field]?.stacks || 0
  // V3 toggleStack (:4246): clicar num pip já cheio esvazia a partir dele; senão enche até ele
  const click = (idx: number) =>
    update((d) => {
      const c = d[field]?.stacks || 0
      return { ...d, [field]: { ...d[field], stacks: idx < c ? idx : Math.min(idx + 1, max) } }
    })
  return (
    <div className="pip-row" id={id}>
      {Array.from({ length: max }, (_, i) => (
        <div key={i} className={'pip' + (i < cur ? ' filled' : '')} onClick={() => click(i)}></div>
      ))}
    </div>
  )
}

function DotInput({ field, prop, id, placeholder, style }: {
  field: DotKey; prop: 'dmg' | 'dur' | 'efeito'; id: string; placeholder: string; style?: { width: number }
}) {
  const { s, update } = useSet()
  const block = s[field] as unknown as Record<string, string>
  return (
    <input
      className="dot-inp" type="text" id={id} placeholder={placeholder} style={style} value={block[prop] ?? ''}
      onChange={(e) => update((d) => ({ ...d, [field]: { ...d[field], [prop]: e.target.value } }))}
    />
  )
}

export function Dots() {
  const { s } = useSet()
  const act = (k: DotKey) => (s[k]?.on ? ' active' : '')
  return (
    <Panel title="DoTs ATIVOS">
      <div className={'dot-block san' + act('dotSang')} id="dotSang">
        <div className="dot-header">
          <span className="dot-name">SANGRAMENTO</span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span className="lbl">STACKS</span>
            <Stacks id="sangStacks" field="dotSang" max={3} />
            <DotToggle field="dotSang" id="dotSangBtn" />
          </div>
        </div>
        <div className="dot-fields">
          <div className="dot-field"><span className="dot-lbl">DANO/TURNO</span><DotInput field="dotSang" prop="dmg" id="sangDmg" placeholder="ex: 1d6" /></div>
          <div className="dot-field"><span className="dot-lbl">DURAÇÃO</span><DotInput field="dotSang" prop="dur" id="sangDur" placeholder="X rodadas" /></div>
        </div>
        <DotDesc id="sangDescBox" needle="sangr" />
      </div>
      <div className={'dot-block que mt8' + act('dotQueim')} id="dotQueim">
        <div className="dot-header">
          <span className="dot-name">QUEIMADURA</span>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span className="lbl">STACKS</span>
            <Stacks id="queimStacks" field="dotQueim" max={2} />
            <DotToggle field="dotQueim" id="dotQueimBtn" />
          </div>
        </div>
        <div className="dot-fields">
          <div className="dot-field"><span className="dot-lbl">DANO/AÇÃO</span><DotInput field="dotQueim" prop="dmg" id="queimDmg" placeholder="ex: 1d6" /></div>
          <div className="dot-field"><span className="dot-lbl">DURAÇÃO</span><DotInput field="dotQueim" prop="dur" id="queimDur" placeholder="X rodadas" /></div>
        </div>
        <DotDesc id="queimDescBox" needle="queim" />
      </div>
      <div className={'dot-block env mt8' + act('dotEnv')} id="dotEnv">
        <div className="dot-header">
          <span className="dot-name">ENVENENAMENTO</span>
          <DotToggle field="dotEnv" id="dotEnvBtn" />
        </div>
        <div className="dot-fields">
          <div className="dot-field"><span className="dot-lbl">DANO</span><DotInput field="dotEnv" prop="dmg" id="envDmg" placeholder="ex: 2d8" /></div>
          <div className="dot-field">
            <span className="dot-lbl">EFEITO</span>
            <DotInput field="dotEnv" prop="efeito" id="envEfeito" placeholder="efeito adicional" style={{ width: 140 }} />
          </div>
        </div>
        <DotDesc id="envDescBox" needle="envenen" />
      </div>
    </Panel>
  )
}

// ───────────── AÇÕES: descrição e tabela (V3 renderActions :4828) ─────────────

const ACT_COLS: [string, string][] = [['ofensivas', 'OFENSIVAS'], ['defensivas', 'DEFENSIVAS'], ['inspiradoras', 'INSPIRADORAS']]
const ACT_BORDER: Record<string, string> = { ofensivas: '--red', defensivas: '--blue' }

// Vai como `children` do painel AÇÕES (FichaCombate.Acoes), depois do separador.
export function AcoesTabela() {
  const { ACTIONS } = useRules()
  const [sel, setSel] = useState('ofensivas') // a coluna aberta não é gravada na ficha (V3 actSelectedCol)
  const k = ACT_COLS.some(([ck]) => ck === sel) ? sel : ACT_COLS[0][0]
  const c = ACTIONS.columns?.[k]
  return (
    <>
      <div id="actDescBox">
        {ACTIONS.desc ? (
          <div className="act-desc">
            <div className="act-desc-lbl">OFENSIVA VS. DEFENSIVA</div>
            <div className="reg-cell-desc">{ACTIONS.desc}</div>
          </div>
        ) : null}
      </div>
      <div id="actTableBox">
        <div className="act-tabs">
          {ACT_COLS.map(([ck, title]) => (
            <div key={ck} className={`act-tab act-row-${ck}${ck === sel ? ' active' : ''}`} onClick={() => setSel(ck)}>
              <div className="act-row-head">{title}</div>
            </div>
          ))}
        </div>
        {c ? (
          <div className={'act-row-' + k} style={{ paddingBottom: 6, borderBottom: `1px solid var(${ACT_BORDER[k] || '--gold'})` }}>
            {c.intro ? <div className="act-row"><div className="reg-cell-desc" style={{ marginBottom: 2 }}>{c.intro}</div></div> : null}
            <div className="act-row">
              {(c.items || []).map((it, i) => (
                <div className="reg-cell" key={i}>
                  <div className="reg-cell-title">
                    {it.name}
                    {it.cost ? <>{' '}<br /><span className="act-cost">{it.cost}</span></> : null}
                  </div>
                  <div className="reg-cell-desc">{it.desc}</div>
                </div>
              ))}
            </div>
            {c.note ? <div className="act-row"><div className="reg-note">{c.note}</div></div> : null}
          </div>
        ) : null}
      </div>
    </>
  )
}
