// Aba FICHA: barra de resumo, atributos e perícias. Markup, ids e classes da V3 (ARC_System_V3.html :2467-2518, :2846-2954).
import { attrBonus, bonus, fmtBonus, getAttrPoints, periciaBonus, type Attr } from '../../logic/attrs'
import { ESP_BY_NATUREZA } from '../../logic/classes'
import { useRules } from '../../rules/RulesContext'
import { SUB_LABEL, SUB_LABEL_ALMA, SUBS_ALMA, SUBS_CORPO, SUBS_MENTE } from '../../rules/embedded'
import type { Skill } from '../../rules/embedded'
import { useSheet } from '../../sheet/store'
import type { Sheet } from '../../sheet/types'
import { NumField } from '../Field'
import Panel from '../Panel'

const NATUREZAS = ['Brutamontes', 'Guerreiro', 'Atleta', 'Velocista']
const CLASSES_GERAIS = ['Sobrevivente', 'Combatente', 'Tático', 'Operador Técnico', 'Explorador', 'Infiltrador']

export function Resumo() {
  const { s, update } = useSheet()
  const set = (patch: Partial<Sheet>) => update((d) => ({ ...d, ...patch }))
  const esp = ESP_BY_NATUREZA[s.natureza] ?? []
  // V3 changeLevel (:4286)
  const level = (d: number) =>
    update((x) => {
      const cur = x.nivel || 0
      if ((d > 0 && cur >= 20) || (d < 0 && cur <= 0)) return x
      return { ...x, nivel: cur + d }
    })
  return (
    <Panel className="mb8" style={{ padding: '12px 16px' }}>
      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="field" style={{ minWidth: 140 }}>
          <span className="lbl">NOME</span>
          <input className="inp" id="charName" placeholder="Nome do personagem" value={s.name} onChange={(e) => set({ name: e.target.value })} />
        </div>
        <div className="field" style={{ minWidth: 80 }}>
          <span className="lbl">NÍVEL</span>
          <div className="attr-ctrl">
            <button className="c-btn" onClick={() => level(-1)}>−</button>
            <span className="c-val" id="charNivel">{s.nivel || 0}</span>
            <button className="c-btn" onClick={() => level(1)}>+</button>
          </div>
        </div>
        <div className="field" style={{ minWidth: 120 }}>
          <span className="lbl">NATUREZA</span>
          <select className="inp" id="charNatureza" value={s.natureza} onChange={(e) => set({ natureza: e.target.value })}>
            <option value="">—</option>
            {NATUREZAS.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
        <div className="field" style={{ minWidth: 140 }}>
          <span className="lbl">CLASSE GERAL</span>
          {/* a escolha vale também para o seletor da aba Classes (classeGeralSel), como a classe específica */}
          <select
            className="inp" id="charClasse" value={s.classe}
            onChange={(e) => set({ classe: e.target.value, classeGeralSel: e.target.value })}
          >
            <option value="">—</option>
            {CLASSES_GERAIS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="field" style={{ minWidth: 140 }}>
          <span className="lbl">CLASSE ESPECÍFICA</span>
          {/* V3 :2507: a escolha vale também para o seletor da aba Classes (classeEspSel) */}
          <select
            className="inp" id="charClasseEsp" value={esp.includes(s.classeEsp) ? s.classeEsp : ''}
            onChange={(e) => set({ classeEsp: e.target.value, classeEspSel: e.target.value })}
          >
            <option value="">—</option>
            {esp.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
          <div className="lbl" style={{ marginBottom: 4 }}>PTS ATRIBUTO</div>
          <div
            style={{ fontFamily: "'Orbitron',monospace", fontSize: 32, fontWeight: 900, color: 'var(--gold)', textShadow: '0 0 16px rgba(245,158,11,.4)' }}
            id="attrPtsDisp"
          >
            {getAttrPoints(s)}
          </div>
        </div>
      </div>
    </Panel>
  )
}

// Tooltip de cada escolha (V3 pickDescHtml :4088). Aqui é texto, não HTML.
function PickDesc({ sk }: { sk: Skill | undefined }) {
  if (!sk) return <span className="desc-row">Sem habilidade</span>
  return (
    <>
      <span
        className="desc-row"
        style={{ color: 'var(--txt)', fontSize: 17, letterSpacing: '0.75px', paddingTop: 8, paddingBottom: 0, paddingLeft: '2%' }}
      >
        {sk.name}
      </span>
      <span className="desc-row" style={{ color: 'var(--txt-d)', fontSize: 15, borderBottom: '1px solid rgba(var(--acc-rgb), .25)' }}>
        {`(${sk.action})${sk.cost ? ' [' + sk.cost + ']' : ''}`}
      </span>
      <span className="desc-row">{sk.desc}</span>
    </>
  )
}

const ATTR_CLS = { corpo: 'cor', mente: 'men', alma: 'alm' } as const
const EMPTY_STYLE = { fontFamily: "'Share Tech Mono',monospace", fontSize: 16, padding: 4 } as const

// Linhas Nv.1..N de um atributo, com os botões dos subatributos (V3 updateAttrPicks :4096)
function Picks({ attr }: { attr: Attr }) {
  const { s, update } = useSheet()
  const { SUBATTR_SKILLS, SUBATTR_SKILLS_ALMA } = useRules()
  const alma = attr === 'alma'
  const subs = attr === 'corpo' ? SUBS_CORPO : alma ? SUBS_ALMA : SUBS_MENTE
  const labels = alma ? SUB_LABEL_ALMA : SUB_LABEL
  const skills = alma ? SUBATTR_SKILLS_ALMA : SUBATTR_SKILLS
  const picks = s[`${attr}Picks`]
  const cls = ATTR_CLS[attr]
  const val = s[attr] || 0
  const pick = (level: number, sub: string) =>
    update((d) => {
      const arr = [...(d[`${attr}Picks`] ?? [])] // V3 setPick (:4173)
      while (arr.length <= level) arr.push(null)
      arr[level] = arr[level] === sub ? null : sub
      return { ...d, [`${attr}Picks`]: arr }
    })
  const counts = Object.fromEntries(subs.map((x) => [x, (picks ?? []).filter((p) => p === x).length]))
  return (
    <>
      <div className="picks-wrap" id={`${attr}Picks`}>
        {val === 0 ? (
          <div style={{ ...EMPTY_STYLE, color: alma ? 'rgba(245,158,11,.4)' : 'var(--txt-d)' }}>
            {alma ? 'Aumente Alma para distribuir pontos.' : 'Aumente o atributo para distribuir pontos.'}
          </div>
        ) : (
          Array.from({ length: val }, (_, i) => {
            const lb = i >= 7
            return (
              <div className="pick-row" key={i}>
                <span className="pick-lv">{lb ? 'LB' + (i - 6) : 'Nv.' + (i + 1)}</span>
                {subs.map((sub) => (
                  <button
                    key={sub}
                    className={`pick-btn ${cls}${picks?.[i] === sub ? ' sel' : ''}${lb ? ' lb' : ''}`}
                    onClick={() => pick(i, sub)}
                  >
                    {labels[sub]}
                    <span className={`pick-desc ${cls}`}>
                      <PickDesc sk={skills[sub]?.[i]} />
                    </span>
                  </button>
                ))}
              </div>
            )
          })
        )}
      </div>
      <div className="subderived mt8" id={`${attr}-derived`}>
        {subs.map((sub) => (
          <div className="subder-item" key={sub}>
            {labels[sub]}: <span className={cls}>{counts[sub]}</span> (<span className={alma ? undefined : attr}>{bonus(counts[sub])}</span>)
          </div>
        ))}
      </div>
    </>
  )
}

// V3 changeMainAttr (:4296) e changeAlma (:4314). `unlocked` só vale para Alma (Corpo e Mente 7).
function useChangeAttr(attr: Attr) {
  const { update } = useSheet()
  return (d: number) =>
    update((x) => {
      const cur = x[attr] || 0
      const picks = [...(x[`${attr}Picks`] ?? [])]
      if (attr === 'alma' && !((x.corpo || 0) >= 7 && (x.mente || 0) >= 7)) return x
      if (d > 0) {
        const avail = getAttrPoints(x)
        const cost = cur >= 7 ? 2 : 1 // Limit Break custa 2
        if (avail <= 0 || avail < cost || cur >= 10) return x
        picks.push(null)
        return { ...x, [attr]: cur + 1, [`${attr}Picks`]: picks }
      }
      if (cur <= 0) return x
      picks.pop()
      return { ...x, [attr]: cur - 1, [`${attr}Picks`]: picks }
    })
}

const TITLE_STYLE = { fontFamily: "'Orbitron',monospace", fontSize: 23, letterSpacing: 2 } as const
const SUB_STYLE = { fontFamily: "'Share Tech Mono',monospace", fontSize: 16, color: 'var(--txt-d)' } as const
const HEAD_STYLE = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 } as const

function MainAttr({ attr }: { attr: 'corpo' | 'mente' }) {
  const { s } = useSheet()
  const change = useChangeAttr(attr)
  const corpo = attr === 'corpo'
  const color = corpo ? 'var(--cyan)' : 'var(--purple-b)'
  return (
    <div>
      <div style={HEAD_STYLE}>
        <div>
          <div style={{ ...TITLE_STYLE, color }}>{corpo ? 'CORPO' : 'MENTE'}</div>
          <div style={SUB_STYLE}>{corpo ? 'Força · Vigor · Agilidade' : 'Habilidade · Sincronia · Intelecto'}</div>
        </div>
        <div className="attr-ctrl">
          <button className={'c-btn ' + ATTR_CLS[attr]} onClick={() => change(-1)}>−</button>
          <span className="c-val" id={`val-${attr}`} style={{ color }}>{s[attr] || 0}</span>
          <button className={'c-btn ' + ATTR_CLS[attr]} onClick={() => change(1)}>+</button>
          <span className="c-bonus" id={`bon-${attr}`}>{fmtBonus(attrBonus(s, attr))}</span>
        </div>
      </div>
      <Picks attr={attr} />
    </div>
  )
}

export function Atributos() {
  const { s } = useSheet()
  const change = useChangeAttr('alma')
  const unlocked = (s.corpo || 0) >= 7 && (s.mente || 0) >= 7
  const req = [
    ...((s.corpo || 0) < 7 ? [`Corpo ${s.corpo || 0}/7`] : []),
    ...((s.mente || 0) < 7 ? [`Mente ${s.mente || 0}/7`] : []),
  ]
  const lockPct = ((Math.min(s.corpo || 0, 7) / 7 + Math.min(s.mente || 0, 7) / 7) / 2) * 100
  return (
    <Panel title="ATRIBUTOS" className="mt12">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }} id="attrGrid">
        <MainAttr attr="corpo" />
        <MainAttr attr="mente" />
        {unlocked ? (
          <div id="almaAttrBlock" style={{ gridColumn: 'span 2', borderTop: '1px solid rgba(245,158,11,0.2)', paddingTop: 16, display: 'block' }}>
            <div style={HEAD_STYLE}>
              <div>
                <div style={{ ...TITLE_STYLE, color: 'var(--gold)', display: 'flex', alignItems: 'center', gap: 10 }}>
                  ALMA
                  <span
                    style={{
                      fontFamily: "'Share Tech Mono',monospace", fontSize: 15, color: 'var(--gold)',
                      border: '1px solid rgba(245,158,11,.4)', padding: '2px 7px', letterSpacing: 1,
                    }}
                  >
                    DESBLOQUEADO
                  </span>
                </div>
                <div style={SUB_STYLE}>Conexão · Entendimento</div>
              </div>
              <div className="attr-ctrl">
                <button className="c-btn alm" id="almaMinus" onClick={() => change(-1)}>−</button>
                <span className="c-val" id="val-alma" style={{ color: 'var(--gold)' }}>{s.alma || 0}</span>
                <button className="c-btn alm" id="almaPlus" onClick={() => change(1)}>+</button>
                <span className="c-bonus" id="bon-alma" style={{ color: 'rgba(245,158,11,.6)' }}>{bonus(s.alma || 0)}</span>
              </div>
            </div>
            <Picks attr="alma" />
          </div>
        ) : (
          <div id="almaLockedBlock" style={{ gridColumn: 'span 2', borderTop: '1px solid rgba(var(--acc-rgb),0.08)', paddingTop: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ ...TITLE_STYLE, color: 'rgba(245,158,11,.25)' }}>ALMA</div>
              <div style={{ ...SUB_STYLE, letterSpacing: 1 }}>
                Bloqueado — requer <span id="almaReqText" style={{ color: 'rgba(245,158,11,.5)' }}>{req.join(' · ')}</span>
              </div>
              <div style={{ flex: 1, height: 4, background: 'rgba(255,255,255,.04)', borderRadius: 2, overflow: 'hidden' }}>
                <div
                  id="almaLockBar"
                  style={{ height: '100%', background: 'linear-gradient(90deg,rgba(245,158,11,.3),rgba(245,158,11,.6))', transition: 'width .4s', width: lockPct + '%' }}
                ></div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Panel>
  )
}

function PericiaRows({ list }: { list: { name: string; sub: string }[] }) {
  const { s, update } = useSheet()
  return (
    <>
      {list.map((p) => (
        <div className="per-row" key={p.name}>
          <span className="per-name">{p.name}</span>
          <span className="per-sub">{SUB_LABEL[p.sub]}</span>
          <div className="per-cell">
            <NumField
              className="per-extra" id={`extra_${p.name}`} title="Bônus extra" style={{ width: 60, textAlign: 'center' }}
              value={s.periciaExtra?.[p.name] || 0}
              onValue={(n) => update((d) => ({ ...d, periciaExtra: { ...d.periciaExtra, [p.name]: n } }))}
            />
          </div>
          <div className="per-trained">
            <input
              type="checkbox" id={`trained_${p.name}`} checked={!!s.periciaTrained?.[p.name]}
              onChange={(e) => {
                const on = e.target.checked
                update((d) => ({ ...d, periciaTrained: { ...d.periciaTrained, [p.name]: on } }))
              }}
            />
          </div>
          <div className="per-bonus" id={`pbonus_${p.name}`}>{fmtBonus(periciaBonus(s, p))}</div>
        </div>
      ))}
    </>
  )
}

const PER_HDR = (
  <div className="per-row hdr">
    <span>PERÍCIA</span>
    <span>SUBATRIBUTO</span>
    <span style={{ textAlign: 'center' }}>EXTRA</span>
    <span style={{ textAlign: 'center' }}>TREINADO</span>
    <span style={{ textAlign: 'center' }}>BÔNUS TOTAL</span>
  </div>
)

export function Pericias() {
  const { PERICIAS_DATA_1, PERICIAS_DATA_2 } = useRules()
  return (
    <Panel title="PERÍCIAS" className="mt12">
      <div className="g2_5">
        <div className="col">
          {PER_HDR}
          <div id="periciasWrap1">
            <PericiaRows list={PERICIAS_DATA_1} />
          </div>
        </div>
        <div className="hdr-sep"></div>
        <div className="col">
          {PER_HDR}
          <div id="periciasWrap2">
            <PericiaRows list={PERICIAS_DATA_2} />
          </div>
        </div>
      </div>
    </Panel>
  )
}

