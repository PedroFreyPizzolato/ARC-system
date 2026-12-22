// Aba REGRAS: as seções de SYSTEMS na ordem de REGRAS_ORDER (V3 buildRegras :4862, toggleReg :4861).
import { useState } from 'react'
import { useRules } from '../../rules/RulesContext'
import { REGRAS_ORDER } from '../../rules/embedded'
import type { RuleSection } from '../../rules/embedded'

function Secao({ title, sec }: { title: string; sec: RuleSection }) {
  const [collapsed, setCollapsed] = useState(false)
  const items = sec.items || []
  return (
    <div className={'reg-section panel mt12' + (collapsed ? ' collapsed' : '')}>
      <div className="reg-head" onClick={() => setCollapsed((v) => !v)}>
        <span className="reg-caret">▾</span>
        {title}
      </div>
      <div className="reg-body">
        {sec.intro ? (
          <div className="reg-cell-desc" style={{ color: 'var(--txt)', ...(items.length ? { marginBottom: 12 } : {}) }}>{sec.intro}</div>
        ) : null}
        {items.length ? (
          <div className="reg-grid">
            {items.map((it, i) => (
              <div className="reg-cell" key={i}>
                <div className="reg-cell-title">{it.name}</div>
                <div className="reg-cell-desc">
                  {it.desc}
                  {it.note ? <div className="reg-note">{it.note}</div> : null}
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default function Regras() {
  const { SYSTEMS } = useRules()
  return (
    <div id="regrasWrap">
      {REGRAS_ORDER.map(([k, title]) => (SYSTEMS[k] ? <Secao key={k} title={title} sec={SYSTEMS[k]} /> : null))}
    </div>
  )
}
