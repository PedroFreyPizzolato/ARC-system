import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { EMBEDDED_RULES, REGRAS_ORDER } from '../../rules/embedded'
import { RulesContext } from '../../rules/RulesContext'
import { DEFAULT_SHEET } from '../../sheet/defaults'
import type { Sheet } from '../../sheet/types'
import { Providers } from '../../test/providers'
import aspas from '../../test/fixtures/aspas.json'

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

const item = (name: string, over: Record<string, string> = {}) => ({
  name, type: 'Arma', dmg: '', action: 'Padrão', qty: '1', desc: '', ...over,
})

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

describe('Notas: inventário', () => {
  it('um item com aspas, < e & mostra o texto inteiro e nunca vira HTML', () => {
    localStorage.setItem('arc_v1', JSON.stringify(aspas))
    const { container } = renderApp()
    const rows = $$(container, '#inventoryWrap .inv-entry')
    expect(rows).toHaveLength(2)
    expect((rows[0].querySelector('[data-f=name]') as HTMLInputElement).value).toBe('Espada "Rubra"')
    expect((rows[0].querySelector('[data-f=desc]') as HTMLTextAreaElement).value).toBe(
      'Lâmina com "aspas" e <tags> & ampersand',
    )
    expect((rows[1].querySelector('[data-f=name]') as HTMLInputElement).value).toBe('<img src=x onerror=alert(1)>')
    expect(container.querySelector('#tab-notas img')).toBeNull()
  })

  it('inventário vazio mostra a mensagem; + ADICIONAR ITEM cria a linha padrão', async () => {
    const { container } = renderApp()
    expect($(container, '#inventoryWrap').textContent).toBe('Inventário vazio.')
    await userEvent.click(screen.getByRole('button', { name: '+ ADICIONAR ITEM' }))
    expect(saved().inventory).toEqual([{ name: '', type: 'Arma', dmg: '', action: 'Passiva', qty: '1', desc: '' }])
    expect($$(container, '#inventoryWrap .inv-entry')).toHaveLength(1)
  })

  it('digitar vários caracteres no nome mantém o foco e grava o texto inteiro', async () => {
    seed({ inventory: [item('')] })
    const { container } = renderApp()
    const name = $(container, '#inventoryWrap [data-f=name]') as HTMLInputElement
    await userEvent.click(name)
    await userEvent.keyboard('Adaga')
    expect(document.activeElement).toBe(name)
    expect(name.value).toBe('Adaga')
    expect(saved().inventory[0].name).toBe('Adaga')
    // o mesmo vale para a descrição (textarea) e a quantidade
    const desc = $(container, '#inventoryWrap [data-f=desc]') as HTMLTextAreaElement
    await userEvent.click(desc)
    await userEvent.keyboard('afiada')
    expect(document.activeElement).toBe(desc)
    expect(saved().inventory[0].desc).toBe('afiada')
    const qty = $(container, '#inventoryWrap [data-f=qty]') as HTMLInputElement
    await userEvent.clear(qty)
    await userEvent.keyboard('12')
    expect(document.activeElement).toBe(qty)
    expect(saved().inventory[0].qty).toBe('12')
  })

  it('tipo e ação são selects; trocar grava o valor', async () => {
    seed({ inventory: [item('X')] })
    const { container } = renderApp()
    await userEvent.selectOptions($(container, '#inventoryWrap [data-f=type]'), 'Munição')
    await userEvent.selectOptions($(container, '#inventoryWrap [data-f=action]'), 'Reação')
    expect(saved().inventory[0]).toMatchObject({ type: 'Munição', action: 'Reação' })
  })

  it('REMOVER a linha 2 de 3 deixa as outras duas com os valores certos', async () => {
    seed({
      inventory: [item('A', { desc: 'da' }), item('B', { desc: 'db' }), item('C', { desc: 'dc', type: 'Outro' })],
    })
    const { container } = renderApp()
    const rows = $$(container, '#inventoryWrap .inv-entry')
    await userEvent.click(within(rows[1]).getByRole('button', { name: 'REMOVER' }))
    const left = $$(container, '#inventoryWrap .inv-entry')
    expect(left).toHaveLength(2)
    const field = (r: HTMLElement, f: string) => (r.querySelector(`[data-f=${f}]`) as HTMLInputElement).value
    expect(left.map((r) => field(r, 'name'))).toEqual(['A', 'C'])
    expect(left.map((r) => field(r, 'desc'))).toEqual(['da', 'dc'])
    expect(left.map((r) => field(r, 'type'))).toEqual(['Arma', 'Outro'])
    expect(saved().inventory.map((i) => i.name)).toEqual(['A', 'C'])
  })

  it('valor de tipo fora da lista continua selecionado e salvo', async () => {
    seed({ inventory: [item('X', { type: 'Relíquia' })] })
    const { container } = renderApp()
    expect(($(container, '#inventoryWrap [data-f=type]') as HTMLSelectElement).value).toBe('Relíquia')
    await userEvent.type($(container, '#inventoryWrap [data-f=name]'), 'y')
    expect(saved().inventory[0].type).toBe('Relíquia')
  })
})

describe('Notas: relações', () => {
  it('texto literal, adicionar, digitar mantendo o foco e remover a do meio', async () => {
    seed({
      relations: [
        { name: 'Mestre "Kai"', rel: 'Mentor', desc: '<b>sai</b>' },
        { name: 'B', rel: 'Rival', desc: 'db' },
        { name: 'C', rel: 'Aliado', desc: 'dc' },
      ],
    })
    const { container } = renderApp()
    const rows = () => $$(container, '#relationsWrap .rel-entry')
    const f = (r: HTMLElement, k: string) => (r.querySelector(`[data-f=${k}]`) as HTMLInputElement).value
    expect(f(rows()[0], 'name')).toBe('Mestre "Kai"')
    expect(f(rows()[0], 'desc')).toBe('<b>sai</b>')
    expect(container.querySelector('#tab-notas b')).toBeNull()

    const name = rows()[2].querySelector('[data-f=name]') as HTMLInputElement
    await userEvent.click(name)
    await userEvent.keyboard('123')
    expect(document.activeElement).toBe(name)
    expect(saved().relations[2].name).toBe('C123')

    await userEvent.click(within(rows()[1]).getByRole('button', { name: '✕' }))
    expect(rows().map((r) => f(r, 'name'))).toEqual(['Mestre "Kai"', 'C123'])
    expect(rows().map((r) => f(r, 'rel'))).toEqual(['Mentor', 'Aliado'])
    expect(saved().relations.map((r) => r.desc)).toEqual(['<b>sai</b>', 'dc'])

    await userEvent.click(screen.getByRole('button', { name: '+ ADICIONAR RELAÇÃO' }))
    expect(saved().relations[2]).toEqual({ name: '', rel: 'Aliado', desc: '' })
  })

  it('sem relações mostra a mensagem', () => {
    const { container } = renderApp()
    expect($(container, '#relationsWrap').textContent).toBe('Nenhuma relação registrada.')
  })
})

describe('Notas: anotações', () => {
  async function enter(notes: string, caret = notes.length) {
    seed({ notes })
    const r = renderApp()
    const ta = $(r.container, '#notesMain') as HTMLTextAreaElement
    ta.focus()
    ta.setSelectionRange(caret, caret)
    await userEvent.keyboard('{Enter}')
    return ta
  }

  it('Enter numa linha "- algo" insere "\\n- " e o cursor fica depois do marcador', async () => {
    const ta = await enter('- algo')
    expect(ta.value).toBe('- algo\n- ')
    expect(saved().notes).toBe('- algo\n- ')
    expect(ta.selectionStart).toBe(9)
    expect(ta.selectionEnd).toBe(9)
  })

  it('o cursor cai logo depois do marcador inserido, não no fim do texto', async () => {
    const ta = await enter('- a\n- b', 3)
    expect(ta.value).toBe('- a\n- \n- b')
    expect(ta.selectionStart).toBe(6)
    expect(ta.selectionEnd).toBe(6)
  })

  it('Enter numa linha "- " vazia remove o marcador', async () => {
    const ta = await enter('- a\n- ')
    expect(ta.value).toBe('- a\n')
    expect(saved().notes).toBe('- a\n')
    expect(ta.selectionStart).toBe(4)
  })

  it('lista numerada continua com o número seguinte, mantendo a indentação', async () => {
    const ta = await enter('  2. dois')
    expect(ta.value).toBe('  2. dois\n  3. ')
    expect(ta.selectionStart).toBe(ta.value.length)
  })

  it('Enter numa linha "3. " vazia remove o número', async () => {
    const ta = await enter('1. a\n3. ')
    expect(ta.value).toBe('1. a\n')
  })

  it('Enter numa linha comum faz a quebra normal e digitar mantém o foco', async () => {
    const { container } = renderApp()
    const ta = $(container, '#notesMain') as HTMLTextAreaElement
    await userEvent.click(ta)
    await userEvent.keyboard('olá{Enter}mundo')
    expect(document.activeElement).toBe(ta)
    expect(saved().notes).toBe('olá\nmundo')
  })

  it('texto das notas com aspas e <img> aparece literal', () => {
    localStorage.setItem('arc_v1', JSON.stringify(aspas))
    const { container } = renderApp()
    expect(($(container, '#notesMain') as HTMLTextAreaElement).value).toBe(aspas.notes)
    expect(container.querySelector('#tab-notas img')).toBeNull()
  })
})

describe('Personagem', () => {
  it('campos gravam em fullName, gender, age, height, weight, hair, eyes, skin, marks', { timeout: 30000 }, async () => {
    const { container } = renderApp()
    const fill = async (id: string, text: string) => {
      await userEvent.click($(container, '#' + id))
      await userEvent.keyboard(text)
    }
    await fill('fullName', 'Ana Maria')
    await fill('genero', 'F')
    await fill('idade', '27')
    await fill('altura', '170')
    await fill('peso', '65')
    await fill('cabelo', 'preto')
    await fill('olhos', 'verdes')
    await fill('pele', 'clara')
    await fill('marcas', 'cicatriz')
    expect(document.activeElement).toBe($(container, '#marcas'))
    expect(saved()).toMatchObject({
      fullName: 'Ana Maria', gender: 'F', age: '27', height: '170', weight: '65',
      hair: 'preto', eyes: 'verdes', skin: 'clara', marks: 'cicatriz',
    })
  })

  it('os textos de personalidade gravam nas chaves certas', { timeout: 30000 }, async () => {
    const { container } = renderApp()
    const fill = async (id: string, text: string) => {
      await userEvent.click($(container, '#' + id))
      await userEvent.keyboard(text)
    }
    await fill('personalidade', 'calma')
    await fill('sonho', 'paz')
    await fill('ligacoes', 'irmã')
    await fill('qualidades', 'leal')
    await fill('defeitos', 'teimosa')
    expect(saved()).toMatchObject({ personality: 'calma', dream: 'paz', bonds: 'irmã', qualities: 'leal', flaws: 'teimosa' })
  })

  it('texto com aspas, < e & aparece literal e nunca vira HTML', () => {
    localStorage.setItem('arc_v1', JSON.stringify(aspas))
    const { container } = renderApp()
    expect(($(container, '#fullName') as HTMLInputElement).value).toBe('<img src=x onerror=alert(1)>')
    expect(($(container, '#personalidade') as HTMLTextAreaElement).value).toBe('Diz "oi" & <b>grita</b>')
    expect(container.querySelector('#tab-personagem img')).toBeNull()
    expect(container.querySelector('#tab-personagem b')).toBeNull()
  })

  it('sem foto mostra o espaço para upload; com foto mostra a imagem', () => {
    const { container, unmount } = renderApp()
    expect($(container, '#photoPlaceholder').textContent).toBe('📷CLIQUEPARAUPLOAD')
    expect(container.querySelector('#charPhoto')).toBeNull()
    unmount()
    seed({ photo: 'data:image/png;base64,AAAA' })
    const r = renderApp()
    expect($(r.container, '#charPhoto').getAttribute('src')).toBe('data:image/png;base64,AAAA')
    expect(r.container.querySelector('#photoPlaceholder')).toBeNull()
  })

  it('uma foto acima de 400k é reduzida antes de ficar gravada', async () => {
    const small = 'data:image/webp;base64,pequena'
    class FakeImage {
      width = 2000
      height = 1000
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      set src(_v: string) {
        queueMicrotask(() => this.onload?.())
      }
    }
    vi.stubGlobal('Image', FakeImage)
    const realCreate = document.createElement.bind(document)
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) =>
      tag === 'canvas'
        ? ({ width: 0, height: 0, getContext: () => ({ drawImage() {} }), toDataURL: () => small } as unknown as HTMLCanvasElement)
        : realCreate(tag),
    )
    const writes: string[] = []
    const realSet = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
      if (k === 'arc_v1') writes.push(v)
      return realSet.call(this, k, v)
    })
    const { container } = renderApp()
    const file = new File([new Uint8Array(320000)], 'foto.png', { type: 'image/png' })
    await userEvent.upload($(container, '#photoInput'), file)
    await vi.waitFor(() => expect(saved().photo).toBe(small), { timeout: 5000 })
    await vi.waitFor(() => expect($(container, '#charPhoto').getAttribute('src')).toBe(small), { timeout: 5000 })
    // o localStorage nunca recebe a foto original (só a reduzida)
    expect(writes.length).toBeGreaterThan(0)
    expect(writes.every((w) => w.length < 400000)).toBe(true)
    vi.restoreAllMocks()
  })

  it('uma foto pequena fica como veio', async () => {
    const { container } = renderApp()
    await userEvent.upload($(container, '#photoInput'), new File(['abc'], 'p.png', { type: 'image/png' }))
    await vi.waitFor(() => expect(saved().photo).toMatch(/^data:image\/png;base64,/), { timeout: 5000 })
    // o localStorage é gravado na hora, mas o React desenha a foto depois: esperar a tela, não só o disco
    await vi.waitFor(() => expect(container.querySelector('#charPhoto')?.getAttribute('src')).toBe(saved().photo), { timeout: 5000 })
  })

  it('os painéis de detalhe mostram a mensagem vazia e os painéis são colapsáveis', async () => {
    const { container } = renderApp()
    expect($(container, '#naturezaDetail').textContent).toBe('Selecione uma natureza na aba Ficha.')
    expect($(container, '#implDetailWrap').textContent).toBe('Adicione implantes na aba Arsenal para detalhar aqui.')
    expect($(container, '#attrSkillDetail').textContent).toBe(
      'Distribua pontos nos atributos na aba Ficha.',
    )
    const titles = $$(container, '#tab-personagem .panel-title').map((t) => t.textContent)
    expect(titles).toEqual([
      '▾IDENTIDADE', '▾PERSONALIDADE', '▾NATUREZA', '▾IMPLANTES DETALHADOS', '▾ATRIBUTOS — SKILLS SELECIONADAS',
    ])
    const first = $(container, '#tab-personagem .panel-title')
    await userEvent.click(first)
    expect(first.classList.contains('collapsed')).toBe(true)
  })
})

describe('Regras', () => {
  it('lista as seções de REGRAS_ORDER, na ordem, com o texto das regras', () => {
    const { container } = renderApp()
    const heads = $$(container, '#regrasWrap .reg-head').map((h) => h.textContent)
    expect(heads).toEqual(REGRAS_ORDER.map(([, t]) => '▾' + t))
    const critico = $$(container, '#regrasWrap .reg-section')[0]
    expect(critico.querySelectorAll('.reg-cell').length).toBeGreaterThan(0)
    expect(critico.querySelector('.reg-cell-title')!.textContent!.length).toBeGreaterThan(0)
  })

  it('texto das regras com tags aparece literal (nunca vira HTML)', () => {
    const rules = {
      ...EMBEDDED_RULES,
      SYSTEMS: {
        ...EMBEDDED_RULES.SYSTEMS,
        critico: {
          intro: 'Intro <b>forte</b> & "aspas"',
          items: [{ name: 'Item <i>x</i>', desc: 'Desc <img src=x onerror=alert(1)>', note: 'Nota <u>y</u>' }],
        },
      },
    }
    const { container } = render(
      <Providers>
        <RulesContext.Provider value={rules}>
          <App />
        </RulesContext.Provider>
      </Providers>,
    )
    const sec = $$(container, '#regrasWrap .reg-section')[0]
    expect(sec.textContent).toContain('Intro <b>forte</b> & "aspas"')
    expect(sec.textContent).toContain('Item <i>x</i>')
    expect(sec.textContent).toContain('Desc <img src=x onerror=alert(1)>')
    expect(sec.textContent).toContain('Nota <u>y</u>')
    expect(sec.querySelector('b, i, u, img')).toBeNull()
  })

  it('clicar no título recolhe e reabre a seção', async () => {
    const { container } = renderApp()
    const sec = $$(container, '#regrasWrap .reg-section')[1]
    expect(sec.classList.contains('collapsed')).toBe(false)
    await userEvent.click(sec.querySelector('.reg-head')!)
    expect(sec.classList.contains('collapsed')).toBe(true)
    expect($$(container, '#regrasWrap .reg-section')[0].classList.contains('collapsed')).toBe(false)
    await userEvent.click(sec.querySelector('.reg-head')!)
    expect(sec.classList.contains('collapsed')).toBe(false)
  })
})
