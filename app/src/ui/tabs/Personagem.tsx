// Aba PERSONAGEM. Markup, ids e classes da V3 (ARC_System_V3.html :2961-3049).
import { useRef, type ChangeEvent } from 'react'
import { useSheet } from '../../sheet/store'
import type { Sheet } from '../../sheet/types'
import { StrNumField } from '../Field'
import Panel from '../Panel'

type TextKey = 'fullName' | 'gender' | 'hair' | 'eyes' | 'skin' | 'marks' | 'personality' | 'dream' | 'bonds' | 'qualities' | 'flaws'
type NumKey = 'age' | 'height' | 'weight'

function Identidade() {
  const { s, update } = useSheet()
  const fileRef = useRef<HTMLInputElement>(null)
  const set = (patch: Partial<Sheet>) => update((d) => ({ ...d, ...patch }))

  const text = (id: string, label: string, k: TextKey) => (
    <div className="field">
      <span className="lbl">{label}</span>
      <input className="inp" id={id} value={s[k]} onChange={(e) => set({ [k]: e.target.value })} />
    </div>
  )
  const num = (id: string, label: string, k: NumKey) => (
    <div className="field">
      <span className="lbl">{label}</span>
      <StrNumField className="inp" id={id} value={s[k]} onValue={(v) => set({ [k]: v })} />
    </div>
  )

  // V3 handlePhoto (:5402). A redução de foto grande (shrinkPhoto) acontece no SheetProvider, em qualquer
  // caminho que troque `s.photo` (diferença nº 12), então aqui só lemos o arquivo.
  const onPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => set({ photo: String(reader.result) })
    reader.readAsDataURL(file)
  }

  return (
    <Panel title="IDENTIDADE">
      <div style={{ display: 'flex', gap: 16 }}>
        <div className="photo-box" id="photoBox" onClick={() => fileRef.current?.click()}>
          {s.photo ? (
            <img id="charPhoto" src={s.photo} alt="Foto do personagem" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div className="photo-placeholder" id="photoPlaceholder">
              📷<br />CLIQUE<br />PARA<br />UPLOAD
            </div>
          )}
        </div>
        <input type="file" id="photoInput" accept="image/*" style={{ display: 'none' }} ref={fileRef} onChange={onPhoto} />
        <div className="col" style={{ flex: 1, gap: 8 }}>
          <div className="g2" style={{ gap: 8 }}>
            {text('fullName', 'NOME COMPLETO', 'fullName')}
            {text('genero', 'GÊNERO', 'gender')}
            {num('idade', 'IDADE', 'age')}
            {num('altura', 'ALTURA (cm)', 'height')}
            {num('peso', 'PESO (kg)', 'weight')}
          </div>
          <div className="g3" style={{ gap: 8 }}>
            {text('cabelo', 'CABELO', 'hair')}
            {text('olhos', 'OLHOS', 'eyes')}
            {text('pele', 'PELE', 'skin')}
          </div>
          {text('marcas', 'MARCAS / CICATRIZES / MANCHAS', 'marks')}
        </div>
      </div>
    </Panel>
  )
}

function Personalidade() {
  const { s, update } = useSheet()
  const area = (id: string, label: string, k: TextKey, rows: number) => (
    <div className="field">
      <span className="lbl">{label}</span>
      <textarea className="inp" id={id} rows={rows} value={s[k]} onChange={(e) => update((d) => ({ ...d, [k]: e.target.value }))} />
    </div>
  )
  return (
    <Panel title="PERSONALIDADE">
      <div className="col" style={{ gap: 10 }}>
        {area('personalidade', 'TRAÇOS DE PERSONALIDADE', 'personality', 3)}
        {area('sonho', 'MAIOR SONHO / AMBIÇÃO', 'dream', 2)}
        {area('ligacoes', 'LIGAÇÕES (pessoas, lugares, ideais)', 'bonds', 2)}
        <div className="g2" style={{ gap: 10 }}>
          {area('qualidades', 'QUALIDADES', 'qualities', 2)}
          {area('defeitos', 'DEFEITOS', 'flaws', 2)}
        </div>
      </div>
    </Panel>
  )
}

// Os detalhes de Natureza, Implantes e Atributos (V3 updateNaturezaPanel :4402, updateImplantDetail :4742,
// updateAttrSkillDetail :4552) usam o cartão de skill da aba Classes e entram na Task 11: até lá os
// painéis mostram a mensagem vazia da V3.
export default function Personagem() {
  return (
    <div className="g2" style={{ gap: 14 }}>
      <div className="col">
        <Identidade />
        <Personalidade />
      </div>
      <div className="col">
        <Panel title="NATUREZA" className="panel-purple">
          <div id="naturezaDetail">
            <div className="empty-msg">Selecione uma natureza na aba Ficha.</div>
          </div>
        </Panel>
        <Panel title="IMPLANTES DETALHADOS" className="panel-purple">
          <div id="implDetailWrap">
            <div className="empty-msg">Adicione implantes na aba Arsenal para detalhar aqui.</div>
          </div>
        </Panel>
        <Panel title="ATRIBUTOS — SKILLS SELECIONADAS">
          <div id="attrSkillDetail">
            <div className="empty-msg">Distribua pontos nos atributos na aba Ficha para ver as skills disponíveis.</div>
          </div>
        </Panel>
      </div>
    </div>
  )
}
