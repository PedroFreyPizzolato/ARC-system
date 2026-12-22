// Aba ARSENAL: armas, implantes e artefatos do personagem, mais o catálogo do Doc.
// Markup, ids e classes da V3 (ARC_System_V3.html :3173-3218; renderWeapons :4630, renderImplants :4701,
// renderArtifacts :4724).
import { useState } from 'react'
import { arsenalTraits } from '../../logic/arsenal'
import { durPenaltyInfo, type DurKind } from '../../logic/durability'
import { useRules } from '../../rules/RulesContext'
import { useSheet } from '../../sheet/store'
import type { Artifact, Implant, Weapon } from '../../sheet/types'
import { StrNumField } from '../Field'
import Panel from '../Panel'
import ArsenalCatalogo from './ArsenalCatalogo'

// Um valor salvo fora da lista continua selecionável (diferença nº 2).
const withSaved = (list: string[], cur: string) => (cur && !list.includes(cur) ? [cur, ...list] : list)

// Durabilidade atual e máxima + o texto da penalidade (V3 durInputs :4617, updateDurPen :4609).
function DurInputs({ o, onCur, onMax }: { o: { durCur: string; durMax: string }; onCur: (v: string) => void; onMax: (v: string) => void }) {
  return (
    <>
      <StrNumField className="w-inp" data-f="durCur" min={0} title="Durabilidade atual" value={o.durCur} onValue={onCur} />
      <StrNumField className="w-inp" data-f="durMax" min={0} title="Durabilidade máxima" value={o.durMax} onValue={onMax} />
    </>
  )
}

function DurPen({ kind, o }: { kind: DurKind; o: { durCur: string; durMax: string } }) {
  const info = durPenaltyInfo(kind, o.durCur, o.durMax)
  return <div className={'dur-pen' + (info.broken ? ' broken' : '')}>{info.text}</div>
}

// CRIT: a V3 grava `valor || '20'` a cada tecla, mas o campo continua mostrando o que foi digitado.
function CritField({ value, onValue }: { value: string; onValue: (v: string) => void }) {
  const [raw, setRaw] = useState<string | null>(null)
  return (
    <input
      className="w-inp" data-f="crit" placeholder="20" value={raw ?? (value || '20')}
      onFocus={() => setRaw(value || '20')}
      onChange={(e) => {
        setRaw(e.target.value)
        onValue(e.target.value || '20')
      }}
      onBlur={() => setRaw(null)}
    />
  )
}

function WSelect({ label, cls = '', f, list, cur, onValue }: {
  label: string; cls?: string; f: string; list: string[]; cur: string; onValue: (v: string) => void
}) {
  return (
    <label className={'w-fld' + cls}>
      <span>{label}</span>
      <select className="w-inp" data-f={f} value={cur} onChange={(e) => onValue(e.target.value)}>
        {withSaved(list, cur).map((v) => (
          <option key={v} value={v}>{v || '—'}</option>
        ))}
      </select>
    </label>
  )
}

function Armas() {
  const { s, update } = useSheet()
  const { ARSENAL } = useRules()
  const traits = (grupo: string, titulo: string) => ['', ...arsenalTraits(ARSENAL, grupo, titulo)]
  const setRow = (i: number, patch: Partial<Weapon>) =>
    update((d) => ({ ...d, weapons: d.weapons.map((w, j) => (j === i ? { ...w, ...patch } : w)) }))
  const add = () =>
    update((d) => ({
      ...d,
      weapons: [...d.weapons, {
        name: '', dmg: '1d6', crit: '20', kind: '', arquetipo: '', identidade: '', perfil: '',
        category: 'Normal', type: 'Balístico', durCur: '', durMax: '',
      }],
    }))
  const remove = (i: number) => update((d) => ({ ...d, weapons: d.weapons.filter((_, j) => j !== i) }))
  return (
    <Panel title="MINHAS ARMAS">
      <div className="weapon-row hdr"><span>NOME</span><span>DANO BASE</span><span>CRIT</span><span>DUR</span><span>MÁX</span><span></span></div>
      <div id="weaponsWrap">
        {s.weapons.map((w, i) => (
          <div className="weapon-entry dur-host" data-dur="weapon" data-kind={w.kind || ''} key={i}>
            <div className="weapon-row">
              <input className="w-inp" data-f="name" placeholder="Nome" value={w.name} onChange={(e) => setRow(i, { name: e.target.value })} />
              <input className="w-inp" data-f="dmg" placeholder="1d6" value={w.dmg} onChange={(e) => setRow(i, { dmg: e.target.value })} />
              <CritField value={w.crit} onValue={(v) => setRow(i, { crit: v })} />
              <DurInputs o={w} onCur={(v) => setRow(i, { durCur: v })} onMax={(v) => setRow(i, { durMax: v })} />
              <button className="w-rem" onClick={() => remove(i)}>✕</button>
            </div>
            <div className="weapon-row2">
              <WSelect label="TIPO" f="kind" list={['', 'Corpo a corpo', 'À distância']} cur={w.kind || ''} onValue={(v) => setRow(i, { kind: v })} />
              <WSelect label="ARQUÉTIPO" cls=" wk-cac" f="arquetipo" list={traits('corpo', 'arquetip')} cur={w.arquetipo || ''} onValue={(v) => setRow(i, { arquetipo: v })} />
              <WSelect label="IDENTIDADE TÁTICA" cls=" wk-dist" f="identidade" list={traits('distancia', 'identidade')} cur={w.identidade || ''} onValue={(v) => setRow(i, { identidade: v })} />
              <WSelect label="PERFIL DE DISPARO" cls=" wk-dist" f="perfil" list={traits('distancia', 'perfi')} cur={w.perfil || ''} onValue={(v) => setRow(i, { perfil: v })} />
              <WSelect label="CATEGORIA DE DANO" f="category" list={['Normal', 'Verdadeiro', 'Absoluto']} cur={w.category || 'Normal'} onValue={(v) => setRow(i, { category: v })} />
              <WSelect label="TIPO DE DANO" f="type" list={['Balístico', 'Energia', 'Explosivo', 'Físico']} cur={w.type || 'Balístico'} onValue={(v) => setRow(i, { type: v })} />
            </div>
            <DurPen kind="weapon" o={w} />
          </div>
        ))}
      </div>
      <button className="dashed-btn" onClick={add}>+ ARMA</button>
    </Panel>
  )
}

type ImplKey = 'implBli' | 'implSup' | 'implInf' | 'implInt'

const IMPL_QUALIDADES = ['Horrível', 'Ruim', 'Mediano', 'Ótimo', 'Perfeito']
// Membro/órgão por seção (Doc); Blindagens não têm membro.
const IMPL_MEMBROS: Partial<Record<ImplKey, string[]>> = {
  implSup: ['Braços', 'Torso', 'Cabeça'],
  implInf: ['Pernas', 'Pés', 'Quadril'],
  implInt: ['Ossos', 'Órgãos', 'Músculos'],
}
const IMPL_SECTIONS: { t: string; key: ImplKey; title: string; color: string; add: string }[] = [
  { t: 'Bli', key: 'implBli', title: 'BLINDAGENS (Redução de dano)', color: 'var(--blue)', add: '+ BLINDAGEM' },
  { t: 'Sup', key: 'implSup', title: 'SUPERIORES (Força)', color: 'var(--purple-b)', add: '+ SUPERIOR' },
  { t: 'Inf', key: 'implInf', title: 'INFERIORES (Agilidade)', color: 'var(--cyan)', add: '+ INFERIOR' },
  { t: 'Int', key: 'implInt', title: 'INTERNOS (Resistência)', color: 'var(--green)', add: '+ INTERNO' },
]

// V3 _selOpts (:4693): 1ª opção vazia mostrando o rótulo (ex.: "Qualidade")
function ImplSelect({ cls, title, label, list, cur, onValue }: {
  cls: string; title: string; label: string; list: string[]; cur: string; onValue: (v: string) => void
}) {
  return (
    <select className={'inp impl-sel ' + cls} title={title} value={cur} onChange={(e) => onValue(e.target.value)}>
      <option value="">{label}</option>
      {withSaved(list, cur).map((v) => (
        <option key={v} value={v}>{v}</option>
      ))}
    </select>
  )
}

function ImplantSection({ sec, last }: { sec: (typeof IMPL_SECTIONS)[number]; last: boolean }) {
  const { s, update } = useSheet()
  const { key } = sec
  const rows = s[key]
  const membros = IMPL_MEMBROS[key]
  const setRow = (i: number, patch: Partial<Implant>) =>
    update((d) => ({ ...d, [key]: d[key].map((im, j) => (j === i ? { ...im, ...patch } : im)) }))
  const add = () =>
    update((d) => ({ ...d, [key]: [...d[key], { name: '', qual: '', membro: '', eff: '', durCur: '', durMax: '' }] }))
  const remove = (i: number) => update((d) => ({ ...d, [key]: d[key].filter((_, j) => j !== i) }))
  return (
    <>
      <div className="lbl mb8" style={{ color: sec.color }}>{sec.title}</div>
      <div id={`impl${sec.t}Wrap`}>
        {rows.map((im, i) => (
          <div className={`impl-slot impl-${sec.t.toLowerCase()} dur-host`} data-dur="implant" key={i}>
            <div className="impl-row1">
              <input className="inp impl-name" placeholder="Nome do implante" value={im.name} onChange={(e) => setRow(i, { name: e.target.value })} />
              <ImplSelect cls="impl-qual" title="Qualidade" label="Qualidade" list={IMPL_QUALIDADES} cur={im.qual} onValue={(v) => setRow(i, { qual: v })} />
              {membros ? (
                <ImplSelect cls="impl-membro" title="Membro" label="Membro" list={membros} cur={im.membro} onValue={(v) => setRow(i, { membro: v })} />
              ) : null}
              <span className="impl-lbl" style={{ margin: 0 }}>DUR</span>
              <DurInputs o={im} onCur={(v) => setRow(i, { durCur: v })} onMax={(v) => setRow(i, { durMax: v })} />
              <button className="w-rem" onClick={() => remove(i)}>✕</button>
            </div>
            <textarea className="inp impl-eff" rows={3} placeholder="Descrição completa do implante" value={im.eff} onChange={(e) => setRow(i, { eff: e.target.value })} />
            <DurPen kind="implant" o={im} />
          </div>
        ))}
      </div>
      <button className="dashed-btn" onClick={add}>{sec.add}</button>
      {last ? null : <div className="sep"></div>}
    </>
  )
}

const ARTIFACT_CATEGORIAS = ['Divino', 'Ancião', 'Mítico', 'Lendário']

function Artefatos() {
  const { s, update } = useSheet()
  const setRow = (i: number, patch: Partial<Artifact>) =>
    update((d) => ({ ...d, artifacts: d.artifacts.map((a, j) => (j === i ? { ...a, ...patch } : a)) }))
  const add = () => update((d) => ({ ...d, artifacts: [...d.artifacts, { name: '', cat: '', decifrado: false, desc: '' }] }))
  const remove = (i: number) => update((d) => ({ ...d, artifacts: d.artifacts.filter((_, j) => j !== i) }))
  return (
    <Panel title="MEUS ARTEFATOS">
      <div id="artifactsWrap">
        {s.artifacts.map((a, i) => (
          <div className="impl-slot artifact-entry" key={i}>
            <div className="impl-row1">
              <input className="inp impl-name" data-f="name" placeholder="Nome do artefato" value={a.name} onChange={(e) => setRow(i, { name: e.target.value })} />
              <ImplSelect cls="" title="Categoria" label="Categoria" list={ARTIFACT_CATEGORIAS} cur={a.cat} onValue={(v) => setRow(i, { cat: v })} />
              <label className="art-dec">
                <input type="checkbox" data-f="decifrado" checked={a.decifrado} onChange={(e) => setRow(i, { decifrado: e.target.checked })} /> Decifrado?
              </label>
              <button className="w-rem" onClick={() => remove(i)}>✕</button>
            </div>
            <textarea className="inp" data-f="desc" rows={3} placeholder="Descrição do artefato" value={a.desc} onChange={(e) => setRow(i, { desc: e.target.value })} />
          </div>
        ))}
      </div>
      <button className="dashed-btn dashed-gold" onClick={add}>+ ARTEFATO</button>
    </Panel>
  )
}

export default function Arsenal() {
  return (
    <>
      <div className="col" style={{ gap: 14 }}>
        <Armas />
        <div className="g2" style={{ alignItems: 'start' }}>
          <Panel title="MEUS IMPLANTES" className="panel-purple">
            {IMPL_SECTIONS.map((sec, i) => (
              <ImplantSection key={sec.key} sec={sec} last={i === IMPL_SECTIONS.length - 1} />
            ))}
          </Panel>
          <Artefatos />
        </div>
      </div>
      <ArsenalCatalogo />
    </>
  )
}
