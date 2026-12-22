// Aba NOTAS: inventário, relações e anotações. Markup, ids e classes da V3 (ARC_System_V3.html :3142-3172).
import { useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import { ACTIONS_LIST } from '../../rules/embedded'
import { useSheet } from '../../sheet/store'
import type { InventoryItem, Relation } from '../../sheet/types'
import { StrNumField } from '../Field'
import Panel from '../Panel'

const INV_TYPES = ['Arma', 'Utilizável', 'Armadura', 'Munição', 'Implante', 'Artefato', 'Outro']
const REL_TYPES = ['Aliado', 'Neutro', 'Inimigo', 'Desconhecido', 'Rival', 'Mentor', 'Dependente']

// Um valor salvo fora da lista continua selecionável (diferença nº 2): entra como opção extra.
function Select({ value, list, onValue, style, field }: {
  value: string; list: string[]; onValue: (v: string) => void; style: { fontSize: number }; field: string
}) {
  const opts = value && !list.includes(value) ? [value, ...list] : list
  return (
    <select className="inp" data-f={field} value={value} style={style} onChange={(e) => onValue(e.target.value)}>
      {opts.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  )
}

// As linhas não têm id próprio: a chave é a posição. Os campos são todos controlados pela ficha, então remover
// uma linha do meio só reescreve o que cada posição mostra e o foco de quem digita não é recriado.
function Inventario() {
  const { s, update } = useSheet()
  const rows = s.inventory || []
  const setRow = (i: number, patch: Partial<InventoryItem>) =>
    update((d) => ({ ...d, inventory: d.inventory.map((r, j) => (j === i ? { ...r, ...patch } : r)) }))
  // a V3 cria a linha vazia, mas os selects mostram a 1ª opção e o autosave lê esse valor de volta
  const add = () =>
    update((d) => ({ ...d, inventory: [...d.inventory, { name: '', type: INV_TYPES[0], dmg: '', action: ACTIONS_LIST[0], qty: '1', desc: '' }] }))
  const remove = (i: number) => update((d) => ({ ...d, inventory: d.inventory.filter((_, j) => j !== i) }))
  return (
    <Panel title="INVENTÁRIO">
      <div id="inventoryWrap">
        {rows.length === 0 ? (
          <div className="empty-msg">Inventário vazio.</div>
        ) : (
          rows.map((item, i) => (
            <div className="inv-card inv-entry" key={i}>
              <div className="inv-grid">
                <input className="inp" data-f="name" value={item.name} placeholder="Nome do item" onChange={(e) => setRow(i, { name: e.target.value })} />
                <Select field="type" value={item.type} list={INV_TYPES} style={{ fontSize: 18 }} onValue={(v) => setRow(i, { type: v })} />
                <input className="inp" data-f="dmg" value={item.dmg} placeholder="Dano" onChange={(e) => setRow(i, { dmg: e.target.value })} />
                <Select field="action" value={item.action} list={ACTIONS_LIST} style={{ fontSize: 18 }} onValue={(v) => setRow(i, { action: v })} />
                <StrNumField className="inp" data-f="qty" value={item.qty} placeholder="Qtd" min={1} onValue={(v) => setRow(i, { qty: v })} />
              </div>
              <textarea className="inp inv-desc" data-f="desc" value={item.desc} placeholder="Descrição, efeitos, notas..." rows={2} onChange={(e) => setRow(i, { desc: e.target.value })} />
              <button className="w-rem mt4" onClick={() => remove(i)}>REMOVER</button>
            </div>
          ))
        )}
      </div>
      <button className="dashed-btn" onClick={add}>+ ADICIONAR ITEM</button>
    </Panel>
  )
}

function Relacoes() {
  const { s, update } = useSheet()
  const rows = s.relations || []
  const setRow = (i: number, patch: Partial<Relation>) =>
    update((d) => ({ ...d, relations: d.relations.map((r, j) => (j === i ? { ...r, ...patch } : r)) }))
  const add = () => update((d) => ({ ...d, relations: [...d.relations, { name: '', rel: REL_TYPES[0], desc: '' }] }))
  const remove = (i: number) => update((d) => ({ ...d, relations: d.relations.filter((_, j) => j !== i) }))
  return (
    <Panel title="RELAÇÕES">
      <div id="relationsWrap">
        {rows.length === 0 ? (
          <div className="empty-msg">Nenhuma relação registrada.</div>
        ) : (
          rows.map((r, i) => (
            <div className="relation-card rel-entry" key={i}>
              <input className="inp" data-f="name" value={r.name} placeholder="Nome" onChange={(e) => setRow(i, { name: e.target.value })} />
              <Select field="rel" value={r.rel} list={REL_TYPES} style={{ fontSize: 18 }} onValue={(v) => setRow(i, { rel: v })} />
              <input className="inp" data-f="desc" value={r.desc} placeholder="Descrição" onChange={(e) => setRow(i, { desc: e.target.value })} />
              <button className="w-rem" onClick={() => remove(i)}>✕</button>
            </div>
          ))
        )}
      </div>
      <button className="dashed-btn" onClick={add}>+ ADICIONAR RELAÇÃO</button>
    </Panel>
  )
}

function Anotacoes() {
  const { s, update } = useSheet()
  const ref = useRef<HTMLTextAreaElement>(null)
  const caret = useRef<number | null>(null)
  const setNotes = (notes: string) => update((d) => ({ ...d, notes }))

  // O textarea é controlado: ao trocar o texto o navegador manda o cursor para o fim. Depois do render
  // devolvemos o cursor para onde a V3 o deixava (setSelectionRange logo após mudar o valor).
  useLayoutEffect(() => {
    if (caret.current !== null && ref.current) {
      ref.current.setSelectionRange(caret.current, caret.current)
      caret.current = null
    }
  }, [s.notes])

  // V3 setupNotesFormat (:5453): Enter continua a lista ("- " ou "N. ") e, numa linha de marcador vazia, remove o marcador.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter') return
    const ta = e.currentTarget
    const txt = ta.value
    const pos = ta.selectionStart
    const lineStart = txt.lastIndexOf('\n', pos - 1) + 1
    const line = txt.substring(lineStart, pos)
    const bullet = line.match(/^(\s*)-\s(.+)/)
    const numbered = line.match(/^(\s*)(\d+)\.\s(.+)/)
    const emptyBullet = line.match(/^(\s*)-\s*$/)
    const emptyNum = line.match(/^(\s*)\d+\.\s*$/)
    if (emptyBullet || emptyNum) {
      e.preventDefault()
      caret.current = lineStart
      setNotes(txt.substring(0, lineStart) + txt.substring(pos))
      return
    }
    let prefix = ''
    if (bullet) prefix = bullet[1] + '- '
    else if (numbered) prefix = numbered[1] + (+numbered[2] + 1) + '. '
    if (prefix) {
      e.preventDefault()
      caret.current = pos + 1 + prefix.length
      setNotes(txt.substring(0, pos) + '\n' + prefix + txt.substring(pos))
    }
  }

  return (
    <Panel title="ANOTAÇÕES" style={{ flex: 1 }}>
      <div style={{ fontFamily: "'Share Tech Mono',monospace", fontSize: 16, color: 'var(--txt-d)', marginBottom: 8, letterSpacing: 1 }}>
        — lista de marcadores · 1. lista numerada (auto-formata ao pressionar Enter)
      </div>
      <textarea
        className="notes-ta" id="notesMain" ref={ref} value={s.notes} placeholder="Escreva suas anotações aqui..."
        onChange={(e) => setNotes(e.target.value)} onKeyDown={onKeyDown}
      />
    </Panel>
  )
}

export default function Notas() {
  return (
    <div className="g2" style={{ gap: 14 }}>
      <div className="col">
        <Inventario />
        <Relacoes />
      </div>
      <div className="col">
        <Anotacoes />
      </div>
    </div>
  )
}
