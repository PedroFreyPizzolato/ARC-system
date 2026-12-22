// Painéis de detalhe da aba PERSONAGEM: NATUREZA (V3 updateNaturezaPanel :4402), IMPLANTES DETALHADOS
// (updateImplantDetail :4741) e ATRIBUTOS — SKILLS SELECIONADAS (updateAttrSkillDetail :4551).
import { useRules } from '../../rules/RulesContext'
import { SUB_LABEL, SUB_LABEL_ALMA } from '../../rules/embedded'
import { useSheet } from '../../sheet/store'
import type { Implant } from '../../sheet/types'
import Panel from '../Panel'
import SkillCard from './SkillCard'

const MONO = "'Share Tech Mono',monospace"

export function Natureza() {
  const { s } = useSheet()
  const { NATURE_DATA } = useRules()
  const nd = NATURE_DATA[s.natureza]
  return (
    <Panel title="NATUREZA" className="panel-purple">
      <div id="naturezaDetail">
        {!nd ? (
          <div className="empty-msg">Selecione uma natureza na aba Ficha.</div>
        ) : (
          <>
            <div className="nature-badge mb8">{s.natureza.toUpperCase()}</div>
            <div className="info-row"><span className="info-key">BUFF</span><span style={{ color: 'var(--green)', fontSize: 'var(--fs-sm)' }}>{nd.buff}</span></div>
            <div className="info-row"><span className="info-key">DEBUFF</span><span style={{ color: 'var(--red)', fontSize: 'var(--fs-sm)' }}>{nd.debuff}</span></div>
            <div className="sep"></div>
            <SkillCard key={s.natureza} sk={nd.habUnica} />
            <div className="sep"></div>
            <div style={{ fontFamily: MONO, fontSize: 16, color: 'var(--txt-d)', letterSpacing: 1 }}>HP: {nd.hp}</div>
            <div style={{ fontFamily: MONO, fontSize: 16, color: 'var(--txt-d)', letterSpacing: 1, marginTop: 4 }}>STA: {nd.sta}</div>
          </>
        )}
      </div>
    </Panel>
  )
}

// Chaves de implantes de versões antigas da ficha (implSUP, implINF, implINT) também entram, antes das atuais.
const IMPL_KEYS = ['implSUP', 'implINF', 'implINT', 'implBli', 'implSup', 'implInf', 'implInt']
function allImplants(s: Record<string, unknown>): Implant[] {
  return IMPL_KEYS.flatMap((k) => (Array.isArray(s[k]) ? (s[k] as Implant[]) : []))
}

export function ImplantesDetalhados() {
  const { s, update } = useSheet()
  const seen = new Set<string>()
  const unique = allImplants(s).filter((im) => {
    if (!im || !im.name || seen.has(im.name)) return false
    seen.add(im.name)
    return true
  })
  const setDetail = (name: string, detail: string) =>
    update((d) => {
      const next: Record<string, unknown> = { ...d }
      for (const k of IMPL_KEYS) {
        const rows = d[k]
        if (Array.isArray(rows)) next[k] = rows.map((im: Implant) => (im && im.name === name ? { ...im, detail } : im))
      }
      return next as typeof d
    })
  return (
    <Panel title="IMPLANTES DETALHADOS" className="panel-purple">
      <div id="implDetailWrap">
        {unique.length === 0 ? (
          <div className="empty-msg">Adicione implantes na aba Arsenal para detalhar aqui.</div>
        ) : (
          unique.map((im) => (
            <div className="impl-slot" style={{ gridTemplateColumns: '1fr', marginBottom: 6 }} key={im.name}>
              <div><span className="impl-lbl">{im.name}</span></div>
              {/* a V3 não gravava esta caixa (diferença nº 24); aqui o texto vai em `detail` de todo implante com este nome */}
              <textarea
                className="inp mt4" value={typeof im.detail === 'string' ? im.detail : im.eff}
                onChange={(e) => setDetail(im.name, e.target.value)}
                placeholder="Detalhes, bônus, tier..." style={{ minHeight: 50 }}
              />
            </div>
          ))
        )}
      </div>
    </Panel>
  )
}

export function SkillsSelecionadas() {
  const { s } = useSheet()
  const { SUBATTR_SKILLS, SUBATTR_SKILLS_ALMA } = useRules()
  const corpo = s.corpoPicks || []
  const mente = s.mentePicks || []
  const alma = s.almaPicks || []
  const picks = [
    ...corpo.map((sub, i) => ({ attr: 'corpo', level: i + 1, sub })),
    ...mente.map((sub, i) => ({ attr: 'mente', level: i + 1, sub })),
    ...alma.map((sub, i) => ({ attr: 'alma', level: i + 1, sub })),
  ]
  const cards = picks.flatMap(({ attr, level, sub }) => {
    if (!sub) return []
    const isAlma = attr === 'alma'
    const sk = (isAlma ? SUBATTR_SKILLS_ALMA : SUBATTR_SKILLS)[sub]?.[level - 1]
    if (!sk) return []
    const label = isAlma ? SUB_LABEL_ALMA[sub] : SUB_LABEL[sub]
    const badge = isAlma ? 'badge-gold' : attr === 'corpo' ? 'badge-blue' : 'badge-purple'
    return [
      <div style={{ marginBottom: 4 }} key={attr + level}>
        <span className={'badge ' + badge} style={{ marginBottom: 6, display: 'inline-block' }}>{label} Nv.{level}</span>
        <SkillCard key={sub + ':' + sk.name} sk={sk} />
      </div>,
    ]
  })
  return (
    <Panel title="ATRIBUTOS — SKILLS SELECIONADAS">
      <div id="attrSkillDetail">
        {corpo.length + mente.length + alma.length === 0 ? (
          <div className="empty-msg">Distribua pontos nos atributos na aba Ficha.</div>
        ) : cards.length === 0 ? (
          <div className="empty-msg">Selecione subatributos na aba Ficha.</div>
        ) : (
          cards
        )}
      </div>
    </Panel>
  )
}
