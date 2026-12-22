// Aba FICHA, combate: vitais, CA, extras de combate e os números do painel de Ações.
// Markup, ids e classes da V3 (ARC_System_V3.html :2524-2742).
import type { ReactNode } from 'react'
import { attrBonus, caBase, caTotal, fmtBonus } from '../../logic/attrs'
import { useRules } from '../../rules/RulesContext'
import { useSheet } from '../../sheet/store'
import type { Sheet } from '../../sheet/types'
import { NumField } from '../Field'
import Panel from '../Panel'

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))

// V3 updateBars (:4050): atual/máximo em %, entre 0 e 100
const pct = (cur: number, max: number) => clamp(((+cur || 0) / (+max || 1)) * 100, 0, 100)

// V3 COBERTURA_LEVELS (:4349)
const COBERTURA_LEVELS = [
  { name: 'NENHUMA', desc: 'Sem cobertura no momento.' },
  { name: 'LEVE', desc: 'Todos ataques a distância tem -2 no acerto contra você' },
  { name: 'PARCIAL', desc: 'Ataques à distância tem -5 no acerto e ataques adjacentes tem uma chance de 15 de falha' },
  { name: 'TOTAL', desc: 'Ataques à distância não te acertam e ataques adjacentes causam -5 no dano e tem uma chance de 35 de falha' },
]

export function useSet() {
  const { s, update } = useSheet()
  // grava um campo da ficha (o `update` entrega a ficha viva; devolve um objeto novo)
  const set = (patch: Partial<Sheet>) => update((d) => ({ ...d, ...patch }))
  return { s, update, set }
}

export function Vitais() {
  const { s, set } = useSet()
  const { SAN_TIERS } = useRules()
  const san = +s.sanCur || 0
  const tier = SAN_TIERS.find((f) => san >= f.min && (f.max == null || san <= f.max))
  return (
    <Panel title="STATUS VITAIS">
      <div className="col" style={{ gap: 12 }}>
        <div className="bar-wrap">
          <div className="bar-hdr">
            <span className="bar-lbl">PONTOS DE VIDA</span>
            <div className="bar-inputs">
              <NumField className="bar-inp" id="hpCur" value={s.hpCur} onValue={(n) => set({ hpCur: n })} />
              <span className="bar-sep">/</span>
              <NumField className="bar-inp" id="hpMax" value={s.hpMax} fallback={10} onValue={(n) => set({ hpMax: n })} />
              <span className="bar-sep">+</span>
              <NumField
                className="bar-inp" id="hpTemp" placeholder="0" title="Temporário"
                style={{ minWidth: 44, borderColor: 'rgba(16,185,129,.4)', color: 'var(--green)' }}
                value={s.hpTemp} onValue={(n) => set({ hpTemp: n })}
              />
            </div>
          </div>
          <div className="bar-track">
            <div className="bar-fill hp-fill" id="hpBar" style={{ width: pct(s.hpCur, s.hpMax) + '%' }}></div>
          </div>
        </div>
        <div className="bar-wrap">
          <div className="bar-hdr">
            <span className="bar-lbl">STAMINA</span>
            <div className="bar-inputs">
              <NumField className="bar-inp" id="staCur" value={s.staCur} onValue={(n) => set({ staCur: n })} />
              <span className="bar-sep">/</span>
              <NumField className="bar-inp" id="staMax" value={s.staMax} fallback={5} onValue={(n) => set({ staMax: n })} />
              <span className="bar-sep">+</span>
              <NumField
                className="bar-inp" id="staTemp" placeholder="0" title="Temporário"
                style={{ minWidth: 44, borderColor: 'rgba(59,130,246,.4)', color: '#3b82f6' }}
                value={s.staTemp} onValue={(n) => set({ staTemp: n })}
              />
            </div>
          </div>
          <div className="bar-track">
            <div className="bar-fill sta-fill" id="staBar" style={{ width: pct(s.staCur, s.staMax) + '%' }}></div>
          </div>
        </div>
        <div className="bar-wrap">
          <div className="bar-hdr">
            <span className="bar-lbl">SANIDADE</span>
            <div className="bar-inputs">
              <NumField className="bar-inp" id="sanCur" value={s.sanCur} fallback={100} keepZero onValue={(n) => set({ sanCur: n })} />
            </div>
          </div>
          <div className="bar-track">
            <div className="bar-fill san-fill" id="sanBar" style={{ width: pct(s.sanCur, s.sanMax) + '%' }}></div>
          </div>
          <div className="san-tier" id="sanTier">{tier ? tier.label + ' · ' + tier.desc : ''}</div>
        </div>
      </div>
      <div className="sep"></div>
      <div className="g3" style={{ gap: 10 }}>
        <div className="field">
          <span className="lbl">INICIATIVA</span>
          <div className="computed" id="iniciativaDisp" style={{ fontSize: 23 }}>{fmtBonus(attrBonus(s, 'mente'))}</div>
        </div>
        <div className="field">
          <span className="lbl">MOVIMENTO (m)</span>
          <NumField className="inp" id="movimento" value={s.movimento} fallback={8} onValue={(n) => set({ movimento: n })} />
        </div>
        <div className="field">
          <span className="lbl">REDUÇÃO STAMINA</span>
          <NumField className="inp" id="stamRed" placeholder="0" value={s.stamRed} onValue={(n) => set({ stamRed: n })} />
        </div>
      </div>
    </Panel>
  )
}

export function Armadura() {
  const { s, set } = useSet()
  const cm = attrBonus(s, 'corpo') + attrBonus(s, 'mente')
  return (
    <Panel title="CLASSE DE ARMADURA">
      <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 14 }}>
        <div className="field" style={{ flex: 1 }}>
          <span className="lbl">TOTAL</span>
          <div className="computed" id="caTotal" style={{ fontSize: 37 }}>{caTotal(s)}</div>
        </div>
        <div className="col" style={{ gap: 8, flex: 2 }}>
          <div className="info-row">
            <span className="info-key">Base Natural</span>
            <span className="info-val" id="caBase" style={{ color: 'var(--txt-d)' }}>{caBase(s)}</span>
          </div>
          <div className="info-row">
            <span className="info-key">Corpo+Mente</span>
            <span className="info-val" id="caCM" style={{ color: 'var(--cyan)' }}>{fmtBonus(cm)}</span>
          </div>
          <div className="info-row">
            <span className="info-key">Blindagem (−)</span>
            <NumField
              className="bar-inp" id="caArmadura" style={{ minWidth: 50, borderColor: 'rgba(239,68,68,.4)', color: 'var(--red)' }}
              value={s.caArmadura} onValue={(n) => set({ caArmadura: n })}
            />
          </div>
          <div className="info-row">
            <span className="info-key">Implantes</span>
            <NumField
              className="bar-inp" id="caImplantes" style={{ minWidth: 50, borderColor: 'rgba(168,85,247,.4)', color: 'var(--purple-b)' }}
              value={s.caImplantes} onValue={(n) => set({ caImplantes: n })}
            />
          </div>
          <div className="info-row">
            <span className="info-key">Outros</span>
            <NumField className="bar-inp" id="caOutros" style={{ minWidth: 50 }} value={s.caOutros} onValue={(n) => set({ caOutros: n })} />
          </div>
        </div>
      </div>
    </Panel>
  )
}

function Dots({ id, on }: { id: string; on: number }) {
  return (
    <div style={{ display: 'flex', gap: 8 }} id={id}>
      {[0, 1, 2].map((i) => (
        <div key={i} className={'pi-dot' + (i < on ? ' on' : '')}></div>
      ))}
    </div>
  )
}

export function ExtrasCombate() {
  const { s, update, set } = useSet()
  const cob = clamp(s.cobertura || 0, 0, 3)
  const cobData = COBERTURA_LEVELS[cob]
  const eq = s.comboEquipe || 0
  const solo = s.comboSolo || 0
  const combo = (key: 'comboSolo' | 'comboEquipe', d: number) =>
    update((x) => ({ ...x, [key]: Math.max(0, (x[key] || 0) + d) })) // V3 changeCombo (:4356)
  return (
    <Panel title="EXTRAS DE COMBATE">
      <div className="g2" style={{ gap: 10 }}>
        <div className="field">
          <span className="lbl">MULT. CRÍTICO</span>
          <input className="inp" type="text" id="critMult" value={s.critMult} onChange={(e) => set({ critMult: e.target.value })} />
        </div>
        <div className="field">
          <span className="lbl">MARGEM CRÍTICO</span>
          <NumField className="inp" id="critMargin" min={11} max={20} value={s.critMargin} fallback={20} onValue={(n) => set({ critMargin: n })} />
        </div>
        <div className="field">
          <span className="lbl">DANO FÍSICO</span>
          <input className="inp" type="text" id="danoFisico" value={s.danoFisico} onChange={(e) => set({ danoFisico: e.target.value })} />
        </div>
        <div className="field">
          <span className="lbl">REDUÇÃO DE DANO</span>
          <NumField className="inp" id="reducao" value={s.reducao} onValue={(n) => set({ reducao: n })} />
        </div>
      </div>
      <div className="sep"></div>
      <div className="g2" style={{ gap: 14 }}>
        <div>
          <div className="lbl mb8">PONTOS DE INSPIRAÇÃO</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="c-btn" onClick={() => update((d) => ({ ...d, pi: clamp((d.pi || 0) - 1, 0, 3) }))}>−</button>
            <Dots id="piDots" on={s.pi || 0} />
            <button className="c-btn" onClick={() => update((d) => ({ ...d, pi: clamp((d.pi || 0) + 1, 0, 3) }))}>+</button>
          </div>
          <div className="sk-desc mt8">Máx. 3</div>
        </div>
        <div>
          <div className="bar-hdr mb8">
            <span className="lbl">NÍVEL DE COBERTURA</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="c-btn" onClick={() => update((d) => ({ ...d, cobertura: clamp((d.cobertura || 0) - 1, 0, 3) }))}>−</button>
            <Dots id="coberturaDots" on={cob} />
            <button className="c-btn" onClick={() => update((d) => ({ ...d, cobertura: clamp((d.cobertura || 0) + 1, 0, 3) }))}>+</button>
            <span style={{ fontFamily: "'Orbitron',monospace", fontSize: 17, color: 'var(--gold)', letterSpacing: 2 }} id="coberturaLabel">
              {cobData.name}
            </span>
          </div>
          <div className="sk-desc mt8" id="coberturaDesc">{cobData.desc}</div>
        </div>
      </div>
      <div className="sep"></div>
      <div className="g2" style={{ gap: 14 }}>
        <div className="field">
          <div className="bar-hdr">
            <span className="lbl">COMBO SOLO</span>
            <span className="badge badge-blue" id="comboSoloBonus">{`+${solo} dano / +${solo} acerto`}</span>
          </div>
          <div className="attr-ctrl mt4">
            <button className="c-btn" onClick={() => combo('comboSolo', -1)}>−</button>
            <span className="c-val" id="comboSoloVal">{solo}</span>
            <button className="c-btn" onClick={() => combo('comboSolo', 1)}>+</button>
          </div>
          <div className="sk-desc mt4">Não atacar por 1 rodada ou errar um ataque reseta o seu Combo.</div>
        </div>
        <div className="field">
          <div className="bar-hdr">
            <span className="lbl">COMBO EM EQUIPE</span>
            <span className="badge badge-blue" id="comboEquipeBonus">{`+${Math.ceil(eq / 2)} dano / +${Math.floor(eq / 2)} acerto`}</span>
          </div>
          <div className="attr-ctrl mt4">
            <button className="c-btn" onClick={() => combo('comboEquipe', -1)}>−</button>
            <span className="c-val" id="comboEquipeVal">{eq}</span>
            <button className="c-btn" onClick={() => combo('comboEquipe', 1)}>+</button>
          </div>
          <div className="sk-desc mt4">
            Atacar tem 20% de chance de falha, aumentando em 10% para cada aliado a mais. Não atacar por 1 rodada ou errar todos os ataques reseta o seu Combo em equipe.
          </div>
        </div>
      </div>
    </Panel>
  )
}

const MAX_INP_STYLE = {
  minWidth: 40, background: 'transparent', border: 'none', borderBottom: '1px solid var(--bd)',
  color: 'var(--txt-d)', fontSize: 20, textAlign: 'center', outline: 'none',
} as const
const SLASH_STYLE = { fontFamily: "'Share Tech Mono',monospace", fontSize: 17, color: 'var(--txt-d)' } as const

// Painel AÇÕES: os números, Fala e Coringa. A descrição e a tabela de ações (Task 9) entram como `children`.
export function Acoes({ children }: { children?: ReactNode }) {
  const { s, update, set } = useSet()
  const actField = (id: string, label: string, key: 'actPadrao' | 'actBonus' | 'actMov' | 'actReacao') => (
    <div className="field">
      <span className="lbl">{label}</span>
      <NumField className="inp" id={id} min={0} value={s[key]} fallback={1} keepZero onValue={(n) => set({ [key]: n })} />
    </div>
  )
  return (
    <Panel title="AÇÕES">
      <div className="g2" style={{ gap: 10, marginBottom: 12 }}>
        {actField('actPadrao', 'PADRÃO', 'actPadrao')}
        {actField('actBonus', 'BÔNUS', 'actBonus')}
        {actField('actMov', 'MOVIMENTO', 'actMov')}
        {actField('actReacao', 'REAÇÃO', 'actReacao')}
      </div>
      <div className="g2" style={{ gap: 10 }}>
        <div className="field">
          <span className="lbl">FALA</span>
          <div className="attr-ctrl">
            <button className="c-btn" onClick={() => update((d) => ({ ...d, falaCur: clamp(d.falaCur - 1, 0, d.falaMax || 1) }))}>−</button>
            <span className="c-val" id="falaVal">{s.falaCur}</span>
            <span style={SLASH_STYLE}>/</span>
            <NumField id="falaMax" min={0} style={MAX_INP_STYLE} value={s.falaMax} fallback={1} keepZero onValue={(n) => set({ falaMax: n })} />
            <button className="c-btn btn-sm" title="Resetar" onClick={() => update((d) => ({ ...d, falaCur: d.falaMax || 1 }))}>↺</button>
          </div>
        </div>
        <div className="field">
          <span className="lbl">CORINGA</span>
          <div className="attr-ctrl">
            <button className="c-btn" onClick={() => update((d) => ({ ...d, coringaCur: clamp(d.coringaCur - 1, 0, d.coringaMax || 0) }))}>−</button>
            <span className="c-val" id="coringaVal" style={{ color: 'var(--purple-b)' }}>{s.coringaCur}</span>
            <span style={SLASH_STYLE}>/</span>
            <NumField id="coringaMax" min={0} style={MAX_INP_STYLE} value={s.coringaMax} onValue={(n) => set({ coringaMax: n })} />
            <button className="c-btn btn-sm" title="Resetar" onClick={() => update((d) => ({ ...d, coringaCur: d.coringaMax || 0 }))}>↺</button>
          </div>
        </div>
      </div>
      <div className="sep"></div>
      {children}
    </Panel>
  )
}
