import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { DEFAULT_SHEET } from '../../sheet/defaults'
import type { Sheet } from '../../sheet/types'
import { Providers } from '../../test/providers'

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
const $$ = (c: HTMLElement, sel: string) => Array.from(c.querySelectorAll(sel)) as HTMLElement[]

beforeEach(() => localStorage.clear())

describe('Ficha: DoTs', () => {
  it('ligar o Sangramento e clicar no 3º stack grava dotSang', async () => {
    const { container } = renderApp()
    const btn = $(container, '#dotSangBtn')
    expect(btn.textContent).toBe('OFF')
    await userEvent.click(btn)
    expect(btn.textContent).toBe('ON')
    expect($(container, '#dotSang').classList.contains('active')).toBe(true)
    await userEvent.click($$(container, '#sangStacks .pip')[2])
    expect(saved().dotSang).toEqual({ on: true, stacks: 3, dmg: '', dur: '' })
    expect($$(container, '#sangStacks .pip.filled')).toHaveLength(3)
  })

  it('clicar num stack já preenchido esvazia a partir dele; Queimadura tem 2 stacks', async () => {
    seed({ dotSang: { on: true, stacks: 3, dmg: '', dur: '' } })
    const { container } = renderApp()
    await userEvent.click($$(container, '#sangStacks .pip')[1])
    expect(saved().dotSang.stacks).toBe(1)
    expect($$(container, '#queimStacks .pip')).toHaveLength(2)
    await userEvent.click($$(container, '#queimStacks .pip')[1])
    expect(saved().dotQueim.stacks).toBe(2)
  })

  it('dano/duração do DoT e efeito do Envenenamento são gravados', async () => {
    const { container } = renderApp()
    await userEvent.type($(container, '#sangDmg'), '1d6')
    await userEvent.type($(container, '#queimDur'), '3 rodadas')
    await userEvent.click($(container, '#dotEnvBtn'))
    await userEvent.type($(container, '#envEfeito'), 'tontura')
    expect(saved().dotSang.dmg).toBe('1d6')
    expect(saved().dotQueim.dur).toBe('3 rodadas')
    expect(saved().dotEnv).toEqual({ on: true, dmg: '', efeito: 'tontura' })
  })

  it('a descrição de cada DoT vem das regras (SYSTEMS.dot), uma frase por bloco', () => {
    const { container } = renderApp()
    const box = $(container, '#sangDescBox')
    expect(box.textContent).toContain('Você toma dano no começo de seu turno.')
    expect(box.querySelectorAll('div').length).toBeGreaterThanOrEqual(3)
    expect($(container, '#queimDescBox').textContent).toContain('Você toma dano por cada ação que fizer no seu turno.')
    expect($(container, '#envDescBox').textContent).toContain('Você toma dano no início da rodada.')
  })
})

describe('Ficha: efeitos neg/pos', () => {
  it('adicionar efeito e escolher um status negativo mostra a descrição e a duração padrão', async () => {
    const { container } = renderApp()
    await userEvent.click(screen.getByRole('button', { name: '+ ADICIONAR EFEITO' }))
    expect(saved().dotExtras).toEqual([{ effect: '', type: 'neg', dur: '', on: false }])
    const entry = $(container, '.dot-extra-entry')
    expect(entry.classList.contains('neg')).toBe(true)
    const [tipo, efeito] = within(entry).getAllByRole('combobox')
    expect((tipo as HTMLSelectElement).value).toBe('neg')
    await userEvent.selectOptions(efeito, 'Atordoado')
    expect(entry.textContent).toContain('Você não pode agir nem reagir e perde o seu próximo turno.')
    expect(saved().dotExtras[0]).toMatchObject({ effect: 'Atordoado', dur: '1 turno' })
    expect((within(entry).getByDisplayValue('1 turno') as HTMLInputElement).value).toBe('1 turno')
  })

  it('trocar para Pos lista os status positivos; ✕ remove o efeito', async () => {
    seed({ dotExtras: [{ effect: '', type: 'neg', dur: '', on: false }] })
    const { container } = renderApp()
    const entry = $(container, '.dot-extra-entry')
    await userEvent.selectOptions(within(entry).getAllByRole('combobox')[0], 'pos')
    expect(entry.classList.contains('pos')).toBe(true)
    const efeito = within(entry).getAllByRole('combobox')[1] as HTMLSelectElement
    expect(Array.from(efeito.options).map((o) => o.value)).toContain('Fortificado')
    expect(Array.from(efeito.options).map((o) => o.value)).not.toContain('Atordoado')
    expect(saved().dotExtras[0].type).toBe('pos')
    await userEvent.click(within(entry).getByRole('button', { name: '✕' }))
    expect(saved().dotExtras).toEqual([])
    expect($(container, '.dot-extra-entry')).toBeNull()
  })

  it('a duração do efeito é editável e o texto da ficha aparece literal', async () => {
    seed({ dotExtras: [{ effect: '<img src=x onerror=alert(1)>', type: 'neg', dur: 'a "b" <i>', on: false }] })
    const { container } = renderApp()
    const entry = $(container, '.dot-extra-entry')
    const dur = within(entry).getByDisplayValue('a "b" <i>')
    expect(entry.querySelector('img')).toBeNull()
    await userEvent.type(dur, '!')
    expect(saved().dotExtras[0].dur).toBe('a "b" <i>!')
    expect(saved().dotExtras[0].effect).toBe('<img src=x onerror=alert(1)>')
  })
})

describe('Ficha: testes de morte e degradação', () => {
  it('sucessos e falhas vão de 0 a 3', async () => {
    const { container } = renderApp()
    const suc = $(container, '#deathSucVal')
    const [sMinus, sPlus] = within(suc.parentElement!).getAllByRole('button')
    await userEvent.click(sMinus)
    expect(suc.textContent).toBe('0')
    for (let i = 0; i < 5; i++) await userEvent.click(sPlus)
    expect(suc.textContent).toBe('3')
    expect(saved().deathSuc).toBe(3)
    const mort = $(container, '#deathMortVal')
    await userEvent.click(within(mort.parentElement!).getAllByRole('button')[1])
    expect(saved().deathMort).toBe(1)
    expect(mort.textContent).toBe('1')
  })

  it('clicar na degradação alterna degradacao[i] e o rótulo acompanha a última queda', async () => {
    const { container } = renderApp()
    expect($(container, '#degLabel').textContent).toBe('Nenhuma queda')
    await userEvent.click($(container, '#deg2'))
    expect(saved().degradacao).toEqual([false, false, true, false])
    expect($(container, '#deg2').classList.contains('on')).toBe(true)
    expect($(container, '#degLabel').textContent).toBe('3ª — perde membro permanentemente')
    await userEvent.click($(container, '#deg2'))
    expect(saved().degradacao).toEqual([false, false, false, false])
    expect($(container, '#degLabel').textContent).toBe('Nenhuma queda')
    await userEvent.click($(container, '#deg3'))
    expect($(container, '#degLabel').textContent).toBe('4ª — MORTE')
  })
})

describe('Ficha: tabela de ações', () => {
  it('mostra a descrição e a coluna Ofensivas; as abas trocam de coluna', async () => {
    const { container } = renderApp()
    const box = $(container, '#actDescBox')
    expect($(box, '.act-desc-lbl').textContent).toBe('OFENSIVA VS. DEFENSIVA')
    expect($(box, '.reg-cell-desc').textContent).toContain('Caso o atacante não passe da CA do defensor')
    const table = $(container, '#actTableBox')
    const tabs = $$(table, '.act-tab')
    expect(tabs.map((t) => t.textContent)).toEqual(['OFENSIVAS', 'DEFENSIVAS', 'INSPIRADORAS'])
    expect(tabs[0].classList.contains('active')).toBe(true)
    expect(table.textContent).toContain('Atacar')
    expect(table.textContent).not.toContain('Esquivar')
    await userEvent.click(tabs[1])
    expect(tabs[1].classList.contains('active')).toBe(true)
    expect(tabs[0].classList.contains('active')).toBe(false)
    expect(table.textContent).toContain('Esquivar')
    expect(table.textContent).not.toContain('Atacar')
    await userEvent.click(tabs[2])
    expect($$(table, '.act-tab.active').map((t) => t.textContent)).toEqual(['INSPIRADORAS'])
  })
})
