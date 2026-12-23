import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useCampaign } from './campaign/useCampaign'
import { useCloud } from './cloud/cloud'
import EmulatorHook from './cloud/EmulatorHook'
import { EMULATORS } from './cloud/firebase'
import { downloadChar } from './logic/download'
import { loadSheet } from './sheet/defaults'
import { persist } from './sheet/persist'
import { useSheet } from './sheet/store'
import CampaignBar from './ui/CampaignBar'
import { arcDialog } from './ui/Dialog'
import { applyTheme, fillEmbers } from './ui/rankTheme'
import Arsenal from './ui/tabs/Arsenal'
import Classes from './ui/tabs/Classes'
import Ficha from './ui/tabs/Ficha'
import Notas from './ui/tabs/Notas'
import Personagem from './ui/tabs/Personagem'
import Regras from './ui/tabs/Regras'
import Titulos from './ui/tabs/Titulos'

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
  const { s, replace } = useSheet()
  const cloud = useCloud()
  const campaign = useCampaign()
  const [saved, setSaved] = useState(false)
  const [imported, setImported] = useState(false)
  const timers = useRef<number[]>([])
  // V3 updateHeader (:4045): o tema do ARC segue o Rank e a Evolução da ficha
  useEffect(() => applyTheme(s), [s])
  useEffect(fillEmbers, [])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const flash = (set: (v: boolean) => void) => {
    set(true)
    timers.current.push(window.setTimeout(() => set(false), 2000))
  }

  // V3 saveData (:3931)
  const save = () => {
    persist(JSON.stringify(s))
    campaign.pushOnSave()
    flash(setSaved)
  }

  // V3 importChar (:3955)
  const importChar = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      JSON.parse(text)
      replace(loadSheet(text))
      flash(setImported)
    } catch {
      void arcDialog({
        tag: '[ IMPORTAR ]',
        title: 'Arquivo inválido',
        sub: 'Não foi possível importar: o arquivo está inválido ou corrompido.',
        cancel: null,
      })
    }
    input.value = '' // permite reimportar o mesmo arquivo
  }

  return (
    <>
    <div className="wrap">
      {EMULATORS && <EmulatorHook />}
      <header>
        <div className="evo-sheen" aria-hidden="true"></div>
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
        <div className="hdr-right">
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <div className={'sync-dot ' + cloud.state} id="cloudDot"></div>
            <span id="cloudLbl" role="status" style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 17 }}>
              {cloud.label}
            </span>
          </div>
          <button
            className="btn btn-gold btn-sm"
            id="cloudBtn"
            style={cloud.ready ? undefined : { display: 'none' }}
            title={cloud.title}
            onClick={cloud.click}
          >
            {cloud.button}
          </button>
          <button
            className="btn btn-gold btn-sm"
            title="Baixar personagem como arquivo .json"
            onClick={() => downloadChar(JSON.stringify(s, null, 2))}
          >
            [ EXPORTAR ]
          </button>
          <label
            className="btn btn-blue btn-sm"
            style={{ cursor: 'pointer', ...(imported ? { borderColor: 'var(--green)', color: 'var(--green)' } : {}) }}
            title="Carregar personagem de um arquivo .json"
          >
            [ IMPORTAR ]
            <input type="file" accept=".json" onChange={importChar} style={{ display: 'none' }} />
          </label>
          <button className={saved ? 'btn btn-blue btn-sm saved' : 'btn btn-blue btn-sm'} id="saveBtn" onClick={save}>
            {saved ? '[ SALVO ✓ ]' : '[ SALVAR ]'}
          </button>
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
    </div>

    {/* fora de .wrap, como na V3 (:3223-3262): .wrap cria um contexto de empilhamento que prenderia a barra fixa e o modal */}
    <CampaignBar campaign={campaign} />
    </>
  )
}
