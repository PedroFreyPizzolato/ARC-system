import { useState, type CSSProperties, type ReactNode } from 'react'

// V3 makePanelsCollapsible (:3764): o título ganha `pt-collapsible` e um `▾` na frente; clicar nele
// alterna `collapsed` no título e no `.panel-body` que vem logo depois. Um painel com dois títulos
// vira duas seções (PanelSection), cada uma com o seu corpo; o markup fica o mesmo da V3.
export function PanelSection({ title, children }: { title: string; children?: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const c = collapsed ? ' collapsed' : ''
  return (
    <>
      <div className={'panel-title pt-collapsible' + c} onClick={() => setCollapsed((v) => !v)}>
        <span className="pt-caret">▾</span>
        {title}
      </div>
      <div className={'panel-body' + c}>{children}</div>
    </>
  )
}

interface PanelProps {
  title?: string
  className?: string // classes além de `panel` (mb8, mt12, panel-purple...)
  style?: CSSProperties
  children?: ReactNode
}

// Sem `title` é só o `.panel` (como a barra de resumo da V3, que não tem título).
export default function Panel({ title, className, style, children }: PanelProps) {
  return (
    <div className={className ? `panel ${className}` : 'panel'} style={style}>
      {title === undefined ? children : <PanelSection title={title}>{children}</PanelSection>}
    </div>
  )
}
