import { Atributos, Pericias, Resumo } from './FichaAtributos'
import { Acoes, Armadura, ExtrasCombate, Vitais } from './FichaCombate'

// Conteúdo de #tab-ficha, na ordem da V3 (:2465-2956). Efeitos, testes de morte e DoTs entram na Task 9.
export default function Ficha() {
  return (
    <>
      <Resumo />
      <div className="g2" style={{ gap: 14 }}>
        <div className="col">
          <Vitais />
          <Armadura />
          <ExtrasCombate />
        </div>
        <div className="col">
          <Acoes />
        </div>
      </div>
      <Atributos />
      <Pericias />
    </>
  )
}
