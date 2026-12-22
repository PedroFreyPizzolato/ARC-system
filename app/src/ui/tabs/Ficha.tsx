import { Atributos, Pericias, Resumo } from './FichaAtributos'
import { Acoes, Armadura, ExtrasCombate, Vitais } from './FichaCombate'
import { AcoesTabela, Dots, Efeitos, TestesMorte } from './FichaStatus'

// Conteúdo de #tab-ficha, na ordem da V3 (:2465-2956).
export default function Ficha() {
  return (
    <>
      <Resumo />
      <div className="g2" style={{ gap: 14 }}>
        <div className="col">
          <Vitais />
          <Armadura />
          <ExtrasCombate />
          <Efeitos />
        </div>
        <div className="col">
          <Acoes>
            <AcoesTabela />
          </Acoes>
          <TestesMorte />
          <Dots />
        </div>
      </div>
      <Atributos />
      <Pericias />
    </>
  )
}
