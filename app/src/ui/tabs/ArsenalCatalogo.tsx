// Catálogo do Doc (ARSENAL): Armas, Implantes, Itens e Artefatos, no visual da aba Regras (V3 buildArsenal :4885).
// Só a referência de regras; os "?" aparecem como estão, pois são revelados ao longo da campanha.
import { useState, type ReactNode } from 'react'
import { str, type ArsenalCategory, type ArsenalData, type ArsenalItem } from '../../logic/arsenal'
import { useRules } from '../../rules/RulesContext'

const Intro = ({ lines }: { lines?: unknown[] }) => (
  <>
    {(lines || []).map((t, i) => (
      <div className="reg-cell-desc" style={{ color: 'var(--txt)', marginBottom: 6 }} key={i}>{str(t)}</div>
    ))}
  </>
)

const Sub = ({ children }: { children: string }) => <div className="lbl" style={{ margin: '14px 0 6px' }}>{children}</div>

const Cell = ({ title, children }: { title: unknown; children?: ReactNode }) => (
  <div className="reg-cell">
    <div className="reg-cell-title">{str(title)}</div>
    <div className="reg-cell-desc">{children}</div>
  </div>
)

// grade só existe com células; `cols` é o nº de colunas da V3 (omitido = o padrão do CSS)
const Grid = ({ cols, children }: { cols?: number; children: ReactNode[] }) =>
  children.length ? (
    <div className="reg-grid" style={cols ? { gridTemplateColumns: `repeat(${cols},1fr)` } : undefined}>{children}</div>
  ) : null

const Nd = ({ x }: { x: ArsenalItem }) => (
  <div>
    <b>{str(x.name)}</b>
    {x.desc ? ': ' + str(x.desc) : ''}
  </div>
)

function Secao({ title, children }: { title: string; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  return (
    <div className={'reg-section panel mt12' + (collapsed ? ' collapsed' : '')}>
      <div className="reg-head" onClick={() => setCollapsed((v) => !v)}>
        <span className="reg-caret">▾</span>
        {title}
      </div>
      <div className="reg-body">{children}</div>
    </div>
  )
}

const cats = (c?: ArsenalCategory[]) => c || []

export default function ArsenalCatalogo() {
  const { ARSENAL } = useRules()
  if (!ARSENAL) {
    return (
      <div id="arsenalWrap">
        <div className="empty-msg mt12">Catálogo ainda não publicado (Doc → Ponte ARC → Publicar).</div>
      </div>
    )
  }
  const { armas: A = {}, implantes: I = {}, itens: T = {}, artefatos: R = {} } = ARSENAL as ArsenalData
  return (
    <div id="arsenalWrap">
      <Secao title="ARMAS">
        {(A.grupos || []).map((g, gi) => (
          <div key={gi}>
            <Sub>{str(g.nome).toUpperCase()}</Sub>
            {(g.tracos || []).map((tr, ti) => (
              <div key={ti}>
                <Sub>{str(tr.titulo)}</Sub>
                <Grid cols={Math.min(5, (tr.itens || []).length)}>
                  {(tr.itens || []).map((x, xi) => <Cell key={xi} title={x.name}>{str(x.desc)}</Cell>)}
                </Grid>
              </div>
            ))}
          </div>
        ))}
      </Secao>
      <Secao title="IMPLANTES">
        <Intro lines={I.intro} />
        {(I.qualidades || []).length ? (
          <>
            <Sub>Qualidade dos implantes</Sub>
            <Grid>{(I.qualidades || []).map((x, i) => <Cell key={i} title={x.name}>{str(x.desc)}</Cell>)}</Grid>
          </>
        ) : null}
        {/* Blindagens têm a "Descrição." direto na categoria; as demais, uma por parte do corpo. */}
        {cats(I.categorias).map((c, i) => (
          <div key={i}>
            <Sub>{str(c.nome) + (c.desc ? ' — ' + str(c.desc) : '')}</Sub>
            <Grid>
              {[
                ...(c.uso ? [<Cell key="uso" title={c.nome}>{str(c.uso)}</Cell>] : []),
                ...(c.partes || []).map((p, pi) => <Cell key={pi} title={p.nome}>{str(p.desc)}</Cell>),
              ]}
            </Grid>
          </div>
        ))}
      </Secao>
      <Secao title="ITENS">
        <Intro lines={T.intro} />
        <Grid>
          {cats(T.categorias).map((c, i) => (
            <Cell key={i} title={c.nome}>{(c.itens || []).map((x, xi) => <Nd key={xi} x={x} />)}</Cell>
          ))}
        </Grid>
      </Secao>
      <Secao title="ARTEFATOS">
        <Intro lines={R.intro} />
        <Grid>
          {cats(R.categorias).map((c, i) => (
            <Cell key={i} title={c.nome}>
              {str(c.desc)}
              {c.uso ? <div className="reg-note" style={{ fontStyle: 'normal' }}>{str(c.uso)}</div> : null}
            </Cell>
          ))}
        </Grid>
      </Secao>
    </div>
  )
}
