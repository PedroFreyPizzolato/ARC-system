// Aba CLASSES. Markup, ids e classes da V3 (ARC_System_V3.html :3098-3141; renderClasseGeral :4434,
// renderClasseEsp :4446, buildMulticlasse :4494).
import { ESP_BY_NATUREZA } from '../../logic/classes'
import { useRules } from '../../rules/RulesContext'
import type { MultiClass } from '../../sheet/types'
import Panel from '../Panel'
import { useSet } from './FichaCombate'
import SkillCard from './SkillCard'

const CLASSES_GERAIS = ['Sobrevivente', 'Combatente', 'Tático', 'Operador Técnico', 'Explorador', 'Infiltrador']

// Um valor salvo fora da lista continua selecionável (diferença nº 2).
const withSaved = (list: string[], value: string) => (value && !list.includes(value) ? [value, ...list] : list)

function SkillList({ cls, emptyMsg }: { cls: string; emptyMsg: string }) {
  const { CLASS_DATA } = useRules()
  const data = cls ? CLASS_DATA[cls] : undefined
  if (!data) return <div className="empty-msg">{emptyMsg}</div>
  return (
    <>
      {data.skills.map((sk) => (
        <SkillCard key={cls + ':' + sk.name} sk={sk} clsKey={cls + ':' + sk.name} />
      ))}
      <div className="sep"></div>
      <div style={{ fontFamily: "'Orbitron',monospace", fontSize: 16, color: 'var(--gold)', letterSpacing: 2, marginBottom: 8 }}>
        ULTIMATE — {data.ultimate.limit || ''}
      </div>
      <SkillCard key={cls + ':' + data.ultimate.name} sk={data.ultimate} extraClass="ultimate" clsKey={cls + ':' + data.ultimate.name} />
    </>
  )
}

function ClasseGeral() {
  const { s, set } = useSet()
  return (
    <Panel title="CLASSE GERAL">
      <div className="field mb8">
        <span className="lbl">CLASSE</span>
        {/* V3 :3106 + renderClasseGeral: grava só classeGeralSel (não mexe em `classe`). A V3 lê
            `valor || S.classeGeralSel`, então "— SELECIONAR —" não limpa: a escolha salva continua. */}
        <select
          className="inp" id="classeGeralSel" value={s.classeGeralSel}
          onChange={(e) => e.target.value && set({ classeGeralSel: e.target.value })}
        >
          <option value="">— SELECIONAR —</option>
          {withSaved(CLASSES_GERAIS, s.classeGeralSel).map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <div id="classeGeralSkills">
        <SkillList cls={s.classeGeralSel} emptyMsg="Selecione uma classe." />
      </div>
    </Panel>
  )
}

function ClasseEspecifica() {
  const { s, set } = useSet()
  const opts = ESP_BY_NATUREZA[s.natureza] ?? []
  return (
    <Panel title="CLASSE ESPECÍFICA" className="panel-purple">
      <div className="field mb8">
        <span className="lbl">CLASSE (baseada na natureza)</span>
        {/* V3 :3129 + renderClasseEsp: grava só classeEspSel (o seletor do resumo grava também classeEsp).
            Como na classe geral, "— SELECIONAR —" não limpa a escolha salva. */}
        <select
          className="inp" id="classeEspSel" value={opts.includes(s.classeEspSel) ? s.classeEspSel : ''}
          onChange={(e) => e.target.value && set({ classeEspSel: e.target.value })}
        >
          <option value="">— SELECIONAR —</option>
          {opts.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <div id="classeEspSkills">
        <SkillList cls={s.classeEspSel} emptyMsg="Selecione uma classe específica." />
      </div>
    </Panel>
  )
}

function Multiclasse() {
  const { s, update } = useSet()
  const { CLASS_DATA } = useRules()
  const classes = Object.keys(CLASS_DATA)

  // V3 mcClassChange/mcSkillChange: trocar a classe zera a skill. `update` entrega a ficha viva;
  // a lista nova é copiada (sem mutar) e só o espaço editado muda.
  const setSlot = (i: number, patch: Partial<MultiClass>) =>
    update((d) => {
      const mc = d.multiclass.slice()
      mc[i] = { ...(mc[i] ?? { cls: '', sk: -1 }), ...patch }
      return { ...d, multiclass: mc }
    })

  return (
    <Panel title="MULTI-CLASSE (2 slots)" className="panel-gold">
      <div className="col" id="multiclasseWrap" style={{ gap: 12 }}>
        {[0, 1].map((i) => {
          const mc = s.multiclass[i] ?? { cls: '', sk: -1 }
          const skills = mc.cls && CLASS_DATA[mc.cls] ? CLASS_DATA[mc.cls].skills : []
          const sk = mc.sk >= 0 ? skills[mc.sk] : undefined
          return (
            <div className="mc-entry" key={i}>
              <div className="g2" style={{ gap: 8, marginBottom: 8 }}>
                <div className="field">
                  <span className="lbl">SLOT {i + 1} — CLASSE</span>
                  <select className="inp" data-f="cls" value={mc.cls} onChange={(e) => setSlot(i, { cls: e.target.value, sk: -1 })}>
                    <option value="">—</option>
                    {withSaved(classes, mc.cls).map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <span className="lbl">SKILL</span>
                  <select className="inp" data-f="sk" value={String(mc.sk)} onChange={(e) => setSlot(i, { sk: +e.target.value })}>
                    <option value="-1">—</option>
                    {skills.map((k, j) => (
                      <option key={k.name} value={j}>{k.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div id={'mc_detail_' + i}>
                {sk ? <SkillCard key={mc.cls + ':' + sk.name} sk={sk} clsKey={mc.cls + ':' + sk.name} /> : null}
              </div>
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

export default function Classes() {
  return (
    <div className="g2" style={{ gap: 14 }}>
      <div className="col">
        <ClasseGeral />
        <Multiclasse />
      </div>
      <div className="col">
        <ClasseEspecifica />
      </div>
    </div>
  )
}
