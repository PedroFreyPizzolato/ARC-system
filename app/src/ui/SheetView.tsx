// O que é da ficha em si (nome no cabeçalho, abas e tema), usado pelo app do jogador e pela visão do Mestre (Viewer).
import { useEffect, useState } from 'react'
import { useSheet } from '../sheet/store'
import { applyTheme, fillEmbers } from './rankTheme'
import Arsenal from './tabs/Arsenal'
import Classes from './tabs/Classes'
import Ficha from './tabs/Ficha'
import Notas from './tabs/Notas'
import Personagem from './tabs/Personagem'
import Regras from './tabs/Regras'
import Titulos from './tabs/Titulos'

const TABS = [
  { id: 'ficha', label: 'FICHA' },
  { id: 'personagem', label: 'PERSONAGEM' },
  { id: 'titulos', label: 'TÍTULOS' },
  { id: 'classes', label: 'CLASSES' },
  { id: 'arsenal', label: 'ARSENAL' },
  { id: 'regras', label: 'REGRAS' },
  { id: 'notas', label: 'NOTAS' },
] as const

type TabId = (typeof TABS)[number]['id']

export function HeaderChar() {
  const { s } = useSheet()
  return (
    <div className="hdr-left">
      <div className="hdr-logo">ARC V3</div>
      <div className="hdr-sep"></div>
      <div className="hdr-char">
        <div className="hdr-name" id="hdrName">{(s.name || 'NOVO PERSONAGEM').toUpperCase()}</div>
        {/* V3 updateHeader (:4036) */}
        <div className="hdr-meta" id="hdrMeta">
          {`NV.${s.nivel || 0} · ${s.natureza || '—'} · ${s.classe || '—'} · RANK ${s.rank || 'C'}`}
        </div>
      </div>
    </div>
  )
}

// readOnly: trava campos e botões; as abas e os painéis recolhíveis continuam funcionando
export function SheetTabs({ readOnly = false }: { readOnly?: boolean }) {
  const [tab, setTab] = useState<TabId>('ficha')
  const { s } = useSheet()
  // V3 updateHeader (:4045): o tema do ARC segue o Rank e a Evolução da ficha
  useEffect(() => applyTheme(s), [s])
  useEffect(fillEmbers, [])

  return (
    <>
      <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={t.id === tab ? 'tab active' : 'tab'}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <fieldset className="sheet-fs" disabled={readOnly}>
        {TABS.map((t) => (
          <div
            key={t.id}
            id={`tab-${t.id}`}
            className={t.id === tab ? 'tab-content active' : 'tab-content'}
          >
            {t.id === 'ficha' && <Ficha />}
            {t.id === 'personagem' && <Personagem />}
            {t.id === 'titulos' && <Titulos />}
            {t.id === 'classes' && <Classes />}
            {t.id === 'arsenal' && <Arsenal />}
            {t.id === 'regras' && <Regras />}
            {t.id === 'notas' && <Notas />}
          </div>
        ))}
      </fieldset>
    </>
  )
}
