import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { DEFAULT_SHEET } from '../../sheet/defaults'
import type { Sheet } from '../../sheet/types'
import { Providers } from '../../test/providers'

// grava a ficha de partida em arc_v1 (o SheetProvider lê de lá)
function seed(over: Partial<Sheet> = {}) {
  localStorage.setItem('arc_v1', JSON.stringify({ ...DEFAULT_SHEET, ...over }))
}
const saved = () => JSON.parse(localStorage.getItem('arc_v1') || 'null') as Sheet

function renderApp() {
  return render(
    <Providers>
      <App />
    </Providers>,
  )
}
const $ = (c: HTMLElement, sel: string) => c.querySelector(sel) as HTMLElement
const input = (c: HTMLElement, id: string) => c.querySelector('#' + id) as HTMLInputElement

beforeEach(() => localStorage.clear())

describe('Ficha: atributos', () => {
  it('+ no Corpo com 1 ponto livre: corpo 0 → 1 e os pontos livres caem 1', async () => {
    const { container } = renderApp()
    expect($(container, '#attrPtsDisp').textContent).toBe('1')
    expect($(container, '#val-corpo').textContent).toBe('0')
    await userEvent.click(within($(container, '#attrGrid')).getAllByRole('button', { name: '+' })[0])
    expect($(container, '#val-corpo').textContent).toBe('1')
    expect($(container, '#attrPtsDisp').textContent).toBe('0')
    expect(saved().corpo).toBe(1)
    expect(saved().corpoPicks).toEqual([null])
  })

  it('sem ponto livre o + não faz nada; − devolve o ponto e tira a escolha', async () => {
    seed({ corpo: 1, corpoPicks: ['forca'] })
    const { container } = renderApp()
    expect($(container, '#attrPtsDisp').textContent).toBe('0')
    const [plus, minus] = [
      within($(container, '#attrGrid')).getAllByRole('button', { name: '+' })[0],
      within($(container, '#attrGrid')).getAllByRole('button', { name: '−' })[0],
    ]
    await userEvent.click(plus)
    expect($(container, '#val-corpo').textContent).toBe('1')
    await userEvent.click(minus)
    expect($(container, '#val-corpo').textContent).toBe('0')
    expect($(container, '#attrPtsDisp').textContent).toBe('1')
    expect(saved().corpoPicks).toEqual([])
  })

  it('escolher vigor no Nv.1 do Corpo: bônus de Resistência vai de +0 a +3; escolher de novo desfaz', async () => {
    seed({ corpo: 1, corpoPicks: [null] })
    const { container } = renderApp()
    expect($(container, '[id="pbonus_Resistência"]').textContent).toBe('+0')
    const row = $(container, '#corpoPicks .pick-row')
    const vigor = within(row).getAllByRole('button')[1]
    expect(vigor.firstChild!.textContent).toBe('Vigor')
    await userEvent.click(vigor)
    expect($(container, '[id="pbonus_Resistência"]').textContent).toBe('+3')
    expect(vigor.classList.contains('sel')).toBe(true)
    expect(saved().corpoPicks).toEqual(['vigor'])
    expect($(container, '#corpo-derived').textContent).toContain('Vigor: 1 (+0)')
    await userEvent.click(vigor)
    expect($(container, '[id="pbonus_Resistência"]').textContent).toBe('+0')
    expect(saved().corpoPicks).toEqual([null])
  })

  it('perícia treinada leva a base a 1,5× e o extra soma', async () => {
    seed({ corpo: 2, corpoPicks: ['vigor', 'vigor'] })
    const { container } = renderApp()
    expect($(container, '[id="pbonus_Resistência"]').textContent).toBe('+6')
    await userEvent.click(input(container, 'trained_Resistência'))
    expect($(container, '[id="pbonus_Resistência"]').textContent).toBe('+9')
    const extra = input(container, 'extra_Resistência')
    await userEvent.clear(extra)
    await userEvent.type(extra, '2')
    expect($(container, '[id="pbonus_Resistência"]').textContent).toBe('+11')
    expect(saved().periciaExtra['Resistência']).toBe(2)
    expect(saved().periciaTrained['Resistência']).toBe(true)
  })

  it('Alma fica bloqueada até Corpo 7 e Mente 7', () => {
    seed({ corpo: 7, mente: 5, corpoPicks: Array(7).fill(null), mentePicks: Array(5).fill(null) })
    const { container } = renderApp()
    expect($(container, '#almaAttrBlock')).toBeNull()
    expect($(container, '#almaReqText').textContent).toBe('Mente 5/7')
    expect(parseFloat($(container, '#almaLockBar').style.width)).toBeCloseTo(85.714, 2)
  })

  it('Alma liberada mostra o bloco e os pontos de Alma', async () => {
    seed({ nivel: 20, corpo: 7, mente: 7, corpoPicks: Array(7).fill(null), mentePicks: Array(7).fill(null) })
    const { container } = renderApp()
    expect($(container, '#almaLockedBlock')).toBeNull()
    await userEvent.click($(container, '#almaPlus'))
    expect($(container, '#val-alma').textContent).toBe('1')
    expect(saved().alma).toBe(1)
  })

  it('o tooltip do subatributo vem das regras e é texto', () => {
    seed({ corpo: 1, corpoPicks: [null] })
    const { container } = renderApp()
    const tip = $(container, '#corpoPicks .pick-row .pick-btn .pick-desc')
    expect(tip.textContent).toContain('Golpe Fortalecido')
    expect(tip.querySelectorAll('.desc-row')).toHaveLength(3)
  })
})

describe('Ficha: resumo', () => {
  it('nível sobe e desce entre 0 e 20 e mexe nos pontos de atributo', async () => {
    const { container } = renderApp()
    const [minus, plus] = within($(container, '#charNivel').parentElement!).getAllByRole('button')
    await userEvent.click(minus)
    expect($(container, '#charNivel').textContent).toBe('0')
    await userEvent.click(plus)
    await userEvent.click(plus)
    expect($(container, '#charNivel').textContent).toBe('2')
    expect($(container, '#attrPtsDisp').textContent).toBe('3')
    expect($(container, '#hdrMeta').textContent).toContain('NV.2')
  })

  it('natureza Brutamontes baixa a CA base para 8; Classe Específica acompanha a natureza', async () => {
    const { container } = renderApp()
    expect($(container, '#caBase').textContent).toBe('10')
    const nat = $(container, '#charNatureza') as HTMLSelectElement
    await userEvent.selectOptions(nat, 'Brutamontes')
    expect($(container, '#caBase').textContent).toBe('8')
    expect($(container, '#caTotal').textContent).toBe('8')
    expect(saved().natureza).toBe('Brutamontes')
    const esp = $(container, '#charClasseEsp') as HTMLSelectElement
    expect(Array.from(esp.options).map((o) => o.value)).toEqual(['', 'Titã', 'Aniquilador'])
    await userEvent.selectOptions(esp, 'Titã')
    expect(saved().classeEsp).toBe('Titã')
    expect(saved().classeEspSel).toBe('Titã')
  })

  it('Iniciativa é o bônus de Mente', () => {
    seed({ nivel: 6, mente: 4, mentePicks: [null, null, null, null] })
    const { container } = renderApp()
    expect($(container, '#iniciativaDisp').textContent).toBe('+2')
  })

  it('nome com <img onerror> aparece como texto literal no cabeçalho', async () => {
    const { container } = renderApp()
    const name = '<img src=x onerror=alert(1)>'
    await userEvent.click(input(container, 'charName'))
    await userEvent.paste(name)
    expect($(container, '#hdrName').textContent).toBe(name.toUpperCase())
    expect(document.querySelector('img')).toBeNull()
    expect(saved().name).toBe(name)
  })
})

describe('Ficha: combate', () => {
  it('hpCur 0 aparece "0" no campo e a barra fica em 0%', () => {
    seed({ hpCur: 0, hpMax: 10 })
    const { container } = renderApp()
    expect(input(container, 'hpCur').value).toBe('0')
    expect($(container, '#hpBar').style.width).toBe('0%')
  })

  it('a barra de vida acompanha atual/máximo e trava em 100%', () => {
    seed({ hpCur: 5, hpMax: 10, staCur: 20, staMax: 5, sanCur: 50, sanMax: 100 })
    const { container } = renderApp()
    expect($(container, '#hpBar').style.width).toBe('50%')
    expect($(container, '#staBar').style.width).toBe('100%')
    expect($(container, '#sanBar').style.width).toBe('50%')
  })

  it('digitar em hpCur mantém o foco no mesmo elemento e grava o número', async () => {
    seed({ hpCur: 7, hpMax: 10 })
    const { container } = renderApp()
    const hp = input(container, 'hpCur')
    await userEvent.clear(hp)
    expect(hp.value).toBe('')
    expect(saved().hpCur).toBe(0)
    await userEvent.keyboard('12')
    expect(document.activeElement).toBe(hp)
    expect(input(container, 'hpCur')).toBe(hp)
    expect(hp.value).toBe('12')
    expect(saved().hpCur).toBe(12)
    expect($(container, '#hpBar').style.width).toBe('100%')
  })

  it('digitar 0 em hpCur fica 0 (campo, barra e ficha)', async () => {
    seed({ hpCur: 7, hpMax: 10 })
    const { container } = renderApp()
    const hp = input(container, 'hpCur')
    await userEvent.clear(hp)
    await userEvent.type(hp, '0')
    expect(hp.value).toBe('0')
    expect($(container, '#hpBar').style.width).toBe('0%')
    await userEvent.tab()
    expect(hp.value).toBe('0')
    expect(saved().hpCur).toBe(0)
  })

  it('sanCur: vazio vira 100, 0 fica 0; a faixa de sanidade aparece', async () => {
    seed({ sanCur: 100 })
    const { container } = renderApp()
    expect($(container, '#sanTier').textContent).toMatch(/^90\+ · /)
    const san = input(container, 'sanCur')
    await userEvent.clear(san)
    expect(saved().sanCur).toBe(100)
    await userEvent.type(san, '0')
    expect(saved().sanCur).toBe(0)
    expect($(container, '#sanTier').textContent).toMatch(/^0 · Você enlouquece/)
    expect($(container, '#sanBar').style.width).toBe('0%')
  })

  it('CA soma Corpo+Mente e implantes, subtrai a blindagem; CA 0 continua 0', async () => {
    seed({ caArmadura: 10, caImplantes: 0, caOutros: 0 })
    const { container } = renderApp()
    expect($(container, '#caTotal').textContent).toBe('0')
    const impl = input(container, 'caImplantes')
    await userEvent.clear(impl)
    await userEvent.type(impl, '3')
    expect($(container, '#caTotal').textContent).toBe('3')
    expect(saved().caImplantes).toBe(3)
  })

  it('Inspiração vai de 0 a 3', async () => {
    const { container } = renderApp()
    const dots = () => container.querySelectorAll('#piDots .pi-dot.on').length
    const [minus, plus] = within($(container, '#piDots').parentElement!).getAllByRole('button')
    for (let i = 0; i < 5; i++) await userEvent.click(plus)
    expect(dots()).toBe(3)
    expect(saved().pi).toBe(3)
    await userEvent.click(minus)
    expect(dots()).toBe(2)
  })

  it('Cobertura mostra nome e descrição do nível', async () => {
    const { container } = renderApp()
    expect($(container, '#coberturaLabel').textContent).toBe('NENHUMA')
    const plus = within($(container, '#coberturaDots').parentElement!).getAllByRole('button')[1]
    await userEvent.click(plus)
    await userEvent.click(plus)
    expect($(container, '#coberturaLabel').textContent).toBe('PARCIAL')
    expect($(container, '#coberturaDesc').textContent).toBe(
      'Ataques à distância tem -5 no acerto e ataques adjacentes tem uma chance de 15 de falhar',
    )
    expect(saved().cobertura).toBe(2)
  })

  it('Combo em equipe: dano arredonda para cima, acerto para baixo; solo não passa de baixo de 0', async () => {
    const { container } = renderApp()
    const equipe = $(container, '#comboEquipeVal').parentElement!
    const plus = within(equipe).getAllByRole('button')[1]
    await userEvent.click(plus)
    await userEvent.click(plus)
    await userEvent.click(plus)
    expect($(container, '#comboEquipeVal').textContent).toBe('3')
    expect($(container, '#comboEquipeBonus').textContent).toBe('+2 dano / +1 acerto')
    const solo = $(container, '#comboSoloVal').parentElement!
    await userEvent.click(within(solo).getAllByRole('button')[0])
    expect($(container, '#comboSoloVal').textContent).toBe('0')
    await userEvent.click(within(solo).getAllByRole('button')[1])
    expect($(container, '#comboSoloBonus').textContent).toBe('+1 dano / +1 acerto')
  })

  it('Fala e Coringa mostram o valor salvo; − respeita o 0 e ↺ volta ao máximo', async () => {
    seed({ falaMax: 3, falaCur: 0, coringaMax: 2, coringaCur: 1 })
    const { container } = renderApp()
    expect($(container, '#falaVal').textContent).toBe('0') // a V3 sempre abria mostrando 1
    expect($(container, '#coringaVal').textContent).toBe('1')
    const fala = $(container, '#falaVal').parentElement!
    await userEvent.click(within(fala).getAllByRole('button')[0])
    expect($(container, '#falaVal').textContent).toBe('0') // não passa de baixo de 0
    await userEvent.click(within(fala).getByTitle('Resetar'))
    expect($(container, '#falaVal').textContent).toBe('3')
    await userEvent.click(within(fala).getAllByRole('button')[0])
    expect($(container, '#falaVal').textContent).toBe('2')
    const cor = $(container, '#coringaVal').parentElement!
    await userEvent.click(within(cor).getAllByRole('button')[0])
    expect($(container, '#coringaVal').textContent).toBe('0')
    await userEvent.click(within(cor).getByTitle('Resetar'))
    expect($(container, '#coringaVal').textContent).toBe('2')
    expect(saved().coringaCur).toBe(2)
    expect(saved().falaCur).toBe(2)
  })

  it('Fala com máximo 0: ↺ dá 0 / 0 (não 1)', async () => {
    seed({ falaMax: 0, falaCur: 0 })
    const { container } = renderApp()
    const fala = $(container, '#falaVal').parentElement!
    await userEvent.click(within(fala).getByTitle('Resetar'))
    expect($(container, '#falaVal').textContent).toBe('0')
    expect(input(container, 'falaMax').value).toBe('0')
    expect(saved().falaCur).toBe(0)
  })

  it('Ações em 0 ficam 0; campo vazio vira 1', async () => {
    seed({ actPadrao: 1 })
    const { container } = renderApp()
    const p = input(container, 'actPadrao')
    await userEvent.clear(p)
    expect(saved().actPadrao).toBe(1)
    await userEvent.type(p, '0')
    expect(saved().actPadrao).toBe(0)
  })

  it('texto com aspas, < e & fica literal nos campos de texto', async () => {
    const { container } = renderApp()
    const dano = input(container, 'danoFisico')
    await userEvent.clear(dano)
    await userEvent.click(dano)
    await userEvent.paste('Espada "Rubra" <b>&</b>')
    expect(dano.value).toBe('Espada "Rubra" <b>&</b>')
    expect(saved().danoFisico).toBe('Espada "Rubra" <b>&</b>')
    expect(container.querySelector('b')).toBeNull()
  })

  it('clicar no título de um painel o colapsa', async () => {
    const { container } = renderApp()
    const title = screen.getByText('STATUS VITAIS', { exact: false })
    await userEvent.click(title)
    expect(title.classList.contains('collapsed')).toBe(true)
    expect(title.nextElementSibling!.classList.contains('collapsed')).toBe(true)
    expect(container.querySelector('#hpCur')).not.toBeNull() // continua no DOM, só escondido
  })
})
