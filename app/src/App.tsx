import { useState } from 'react'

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

export default function App() {
  const [tab, setTab] = useState<TabId>('ficha')

  return (
    <div className="wrap">
      <header>
        <div className="evo-sheen" aria-hidden="true"></div>
        <div className="hdr-left">
          <div className="hdr-logo">ARC V3</div>
          <div className="hdr-sep"></div>
          <div className="hdr-char">
            <div className="hdr-name" id="hdrName">NOVO PERSONAGEM</div>
          </div>
        </div>
      </header>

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

      {TABS.map((t) => (
        <div
          key={t.id}
          id={`tab-${t.id}`}
          className={t.id === tab ? 'tab-content active' : 'tab-content'}
        />
      ))}
    </div>
  )
}
