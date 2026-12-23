// Cartão de skill (V3 renderSkillCard :4458, toggleSkillAcquired :4476, toggleCostField :4484).
// Usado pelas abas Classes e Personagem. O texto vem das regras e é sempre texto do React.
import { useState } from 'react'
import { ACTIONS_LIST, type Skill } from '../../rules/embedded'
import { useSheet } from '../../sheet/store'

interface Props {
  sk: Skill
  extraClass?: string
  // 'Classe:Skill'. Com chave, o cartão ganha a caixa de "adquirida", gravada em classSkillAcquired.
  clsKey?: string
}

export default function SkillCard({ sk, extraClass = '', clsKey = '' }: Props) {
  const { s, update } = useSheet()
  // Ação e custo do cartão são só para consulta: a V3 também não os grava na ficha.
  const [action, setAction] = useState(sk.action)
  const [cost, setCost] = useState(sk.cost || '')
  const passiva = action === 'Passiva'
  const acquired = !!(clsKey && s.classSkillAcquired?.[clsKey])

  const toggle = (checked: boolean) =>
    update((d) => ({ ...d, classSkillAcquired: { ...d.classSkillAcquired, [clsKey]: checked } }))

  return (
    <div className={'skill-card' + (extraClass ? ' ' + extraClass : '') + (acquired ? ' selected' : '')}>
      <div className="sk-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
          {clsKey ? (
            <input
              type="checkbox" checked={acquired} onChange={(e) => toggle(e.target.checked)}
              style={{ width: 15, height: 15, accentColor: 'var(--purple-b)', cursor: 'pointer', flexShrink: 0 }}
            />
          ) : null}
          <span className="sk-name">
            {sk.name}
            {sk.lb ? <span style={{ color: 'var(--gold)', fontSize: 16, marginLeft: 6 }}>[LIMIT BREAK]</span> : null}
          </span>
        </div>
        <div className="sk-meta">
          <select
            className="action-sel" value={action}
            onChange={(e) => {
              setAction(e.target.value)
              if (e.target.value === 'Passiva') setCost('')
            }}
          >
            {(ACTIONS_LIST.includes(action) ? ACTIONS_LIST : [action, ...ACTIONS_LIST]).map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
          <input
            className="cost-inp" type="text" value={cost} placeholder="—S" disabled={passiva}
            style={{ opacity: passiva ? 0.3 : 1 }} onChange={(e) => setCost(e.target.value)}
          />
        </div>
      </div>
      <div className="sk-desc">{sk.desc}</div>
    </div>
  )
}
