import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { DEFAULT_SHEET } from '../../sheet/defaults'
import type { Sheet, Title } from '../../sheet/types'
import { Providers } from '../../test/providers'
import legado from '../../test/fixtures/legado.json'

function seed(over: Partial<Sheet> = {}) {
  localStorage.setItem('arc_v1', JSON.stringify({ ...DEFAULT_SHEET, ...over }))
}
const saved = () => JSON.parse(localStorage.getItem('arc_v1') || 'null') as Sheet
const root = document.documentElement

function renderApp() {
  return render(
    <Providers>
      <App />
    </Providers>,
  )
}
const $ = (c: ParentNode, sel: string) => c.querySelector(sel) as HTMLElement
const $$ = (c: ParentNode, sel: string) => Array.from(c.querySelectorAll(sel)) as HTMLElement[]

const skill = (n: number) => ({ name: `Skill ${n}`, action: 'Passiva', cost: '', desc: '' })
const title = (name: string, rank: Title['rank'], done: boolean, over: Partial<Title> = {}): Title => ({
  name,
  rank,
  skills: [skill(1)],
  quests: [{ desc: 'Missão', total: 1, cur: done ? 1 : 0 }],
  ...over,
})
// Rank C pronto para subir: 4 títulos, 3 concluídos, nível 4
const readyC = () =>
  seed({
    rank: 'C',
    nivel: 4,
    titles: [title('Alfa', 'C', true), title('Beta', 'C', true), title('Gama', 'C', true), title('Delta', 'C', false)],
  })

const reduceMotion = (on: boolean) =>
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: on,
    media: q,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }))

beforeEach(() => {
  localStorage.clear()
  reduceMotion(true)
  delete root.dataset.rank
  delete root.dataset.evo
  root.classList.remove('evo-tools')
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.querySelectorAll('.ru, .arc-dlg').forEach((e) => e.remove())
})

describe('tema pelo Rank', () => {
  it('a ficha legado (Rank S, evo 0) põe data-rank=S e nenhum data-evo', () => {
    localStorage.setItem('arc_v1', JSON.stringify(legado))
    renderApp()
    expect(root.dataset.rank).toBe('S')
    expect(root.dataset.evo).toBeUndefined()
    expect($(document.body, '#rankDisplay').textContent).toBe('S')
    expect($(document.body, '#rankDisplay').className).toBe('rank-S')
  })

  it('um título de Rank S com evolução põe data-evo, e com outro Rank não', () => {
    seed({ rank: 'S', titles: [title('A', 'S', false, { evo: 2, skills: [1, 2, 3, 4, 5].map(skill) })] })
    const { unmount } = renderApp()
    expect(root.dataset.evo).toBe('2')
    unmount()
    seed({ rank: 'A', titles: [title('A', 'A', false, { evo: 2 })] })
    renderApp()
    expect(root.dataset.evo).toBeUndefined()
  })
})

describe('Rank Up', () => {
  it('com movimento reduzido, confirmar C→B aplica applyRankUp e troca data-rank para B', async () => {
    readyC()
    renderApp()
    expect(root.dataset.rank).toBe('C')
    const btn = screen.getByRole('button', { name: '▲ RANK UP → B' }) as HTMLButtonElement
    expect(btn.disabled).toBe(false)
    expect($(document.body, '#rankUpInfo').textContent).toContain('PRÓXIMO RANK (B): 3/3 concluídos · 4/4 títulos')
    await userEvent.click(btn)
    const panel = $(document.body, '#rankUpPanel')
    expect(panel.hidden).toBe(false)
    expect(panel.textContent).toContain('RANK UP C → B')
    expect(panel.textContent).toContain('Descartados (incompletos): Delta')
    expect(panel.textContent).toContain('Sobem para Rank B: Alfa, Beta, Gama')
    await userEvent.click(within(panel).getByRole('button', { name: 'CONFIRMAR RANK UP' }))
    expect(saved().rank).toBe('B')
    expect(saved().titles.map((t) => t.name)).toEqual(['Alfa', 'Beta', 'Gama'])
    expect(saved().titles.every((t) => t.rank === 'B' && t.skills.length === 2)).toBe(true)
    expect(saved().titles[0].quests).toEqual([{ desc: '', total: 0, cur: 0 }])
    await waitFor(() => expect(root.dataset.rank).toBe('B'))
    expect($(document.body, '#rankUpPanel').hidden).toBe(true)
    expect($(document.body, '#rankDisplay').textContent).toBe('B')
    expect($(document.body, '.ru .ru-letter').textContent).toBe('B')
  })

  it('o botão fica desligado sem o conjunto pronto e some em Rank S', () => {
    seed({ rank: 'C', nivel: 3, titles: [title('Alfa', 'C', true)] })
    const { unmount } = renderApp()
    expect((screen.getByRole('button', { name: '▲ RANK UP → B' }) as HTMLButtonElement).disabled).toBe(true)
    unmount()
    localStorage.setItem('arc_v1', JSON.stringify(legado))
    renderApp()
    expect($(document.body, '#rankUpBtn').style.display).toBe('none')
    expect($(document.body, '#rankUpInfo').textContent).toBe('Rank máximo alcançado.')
  })

  it('com mais concluídos do que o novo Rank comporta, pede qual descartar', async () => {
    seed({
      rank: 'B',
      nivel: 9,
      titles: [title('Um', 'B', true), title('Dois', 'B', true), title('Tres', 'B', true)],
    })
    renderApp()
    await userEvent.click(screen.getByRole('button', { name: '▲ RANK UP → A' }))
    const panel = $(document.body, '#rankUpPanel')
    expect(panel.textContent).toContain('ESCOLHA 1 PARA DESCARTAR')
    const radios = $$(panel, 'input[name=rankDiscard]') as HTMLInputElement[]
    expect(radios).toHaveLength(3)
    expect(radios[0].type).toBe('radio')
    // sem escolher, o Rank Up não vai
    await userEvent.click(within(panel).getByRole('button', { name: 'CONFIRMAR RANK UP' }))
    expect(await screen.findByRole('dialog', { name: 'Não foi possível subir de Rank' })).toBeTruthy()
    expect(saved().rank).toBe('B')
    await userEvent.click(screen.getByRole('button', { name: 'OK' }))
    await userEvent.click(radios[1])
    await userEvent.click(within(panel).getByRole('button', { name: 'CONFIRMAR RANK UP' }))
    expect(saved().rank).toBe('A')
    expect(saved().titles.map((t) => t.name)).toEqual(['Um', 'Tres'])
  })

  it('desfazer o rank-up volta ao estado anterior', async () => {
    readyC()
    renderApp()
    const before = saved()
    await userEvent.click(screen.getByRole('button', { name: '▲ RANK UP → B' }))
    await userEvent.click(within($(document.body, '#rankUpPanel')).getByRole('button', { name: 'CONFIRMAR RANK UP' }))
    expect(saved().rank).toBe('B')
    await userEvent.click(screen.getByRole('button', { name: 'DESFAZER RANK UP' }))
    expect(saved().rank).toBe('C')
    expect(saved().titles).toEqual(before.titles)
    expect(saved().artifactTitles).toEqual(before.artifactTitles)
    expect(screen.queryByRole('button', { name: 'DESFAZER RANK UP' })).toBeNull()
    await waitFor(() => expect(root.dataset.rank).toBe('C'))
  })

  it('sem movimento reduzido a cor antiga fica até o impacto e a animação tem o nome sem HTML', async () => {
    reduceMotion(false)
    seed({ rank: 'S', titles: [title('<img src=x onerror=alert(1)>', 'S', false, { skills: [1, 2, 3, 4, 5].map(skill) })] })
    renderApp()
    root.classList.add('evo-tools')
    const sel = $(document.body, '.evo-tool select') as HTMLSelectElement
    await userEvent.selectOptions(sel, '1')
    const dlg = await screen.findByRole('dialog', { name: 'Evolução' })
    await userEvent.type($(dlg, 'input'), 'Forma <b>nova</b>')
    await userEvent.click(within(dlg).getByRole('button', { name: 'CONFIRMAR' }))
    const ru = $(document.body, '.ru')
    expect(ru).toBeTruthy()
    expect(ru.dataset.tier).toBe('4')
    // o impacto só vem em ~1900 ms: o tema ainda é o antigo
    expect(root.dataset.evo).toBeUndefined()
    const sub = $(ru, '.ru-sub b')
    expect(sub.textContent).toBe('Forma <b>nova</b>')
    expect($$(ru, '.ru-sub b *')).toHaveLength(0)
    expect(ru.querySelector('img')).toBeNull()
  })

  it('desmontar no meio da animação remove o painel e libera o tema', async () => {
    reduceMotion(false)
    readyC()
    const { unmount } = renderApp()
    await userEvent.click(screen.getByRole('button', { name: '▲ RANK UP → B' }))
    await userEvent.click(within($(document.body, '#rankUpPanel')).getByRole('button', { name: 'CONFIRMAR RANK UP' }))
    expect($(document.body, '.ru')).toBeTruthy()
    expect(root.dataset.rank).toBe('C') // segura a cor antiga até o impacto
    unmount()
    expect(document.querySelector('.ru')).toBeNull()
    expect(root.dataset.rank).toBe('B')
  })
})

describe('Evolução e ferramentas do Mestre', () => {
  it('Ctrl+Alt+E alterna o seletor de evolução e Ctrl+Alt+M a barra de Rank do Mestre', async () => {
    localStorage.setItem('arc_v1', JSON.stringify(legado))
    renderApp()
    expect(root.classList.contains('evo-tools')).toBe(false)
    expect($$(document.body, '.evo-tool')).toHaveLength(1)
    fireEvent.keyDown(window, { code: 'KeyE', ctrlKey: true, altKey: true })
    expect(root.classList.contains('evo-tools')).toBe(true)
    fireEvent.keyDown(window, { code: 'KeyE', ctrlKey: true, altKey: true })
    expect(root.classList.contains('evo-tools')).toBe(false)
    expect($(document.body, '#gmRankBar').style.display).toBe('none')
    fireEvent.keyDown(window, { code: 'KeyM', ctrlKey: true, altKey: true })
    expect($(document.body, '#gmRankBar').style.display).toBe('flex')
    fireEvent.keyDown(window, { code: 'KeyE' }) // sem as teclas modificadoras não faz nada
    expect(root.classList.contains('evo-tools')).toBe(false)
  })

  it('evoluir pede o nome da forma sem nome e grava evoNames; voltar não pergunta', async () => {
    reduceMotion(true)
    seed({ rank: 'S', titles: [title('Base', 'S', false, { skills: [1, 2, 3, 4, 5].map(skill) })] })
    renderApp()
    const sel = () => $(document.body, '.evo-tool select') as HTMLSelectElement
    await userEvent.selectOptions(sel(), '1')
    const dlg = await screen.findByRole('dialog', { name: 'Evolução' })
    expect(dlg.textContent).toContain('"Base" se torna outro Título.')
    await userEvent.type($(dlg, 'input'), 'Evoluído')
    await userEvent.click(within(dlg).getByRole('button', { name: 'CONFIRMAR' }))
    await waitFor(() => expect(saved().titles[0].name).toBe('Evoluído'))
    expect(saved().titles[0].evo).toBe(1)
    expect(saved().titles[0].evoNames).toEqual({ 0: 'Base' })
    await waitFor(() => expect(root.dataset.evo).toBe('1'))
    expect($(document.body, '#titlesWrap .title-card').className).toContain('evo-1')
    // a forma Evolução mostra 4 skills; a quinta continua guardada
    expect($$(document.body, '#titlesWrap .skill-card')).toHaveLength(4)
    expect(saved().titles[0].skills).toHaveLength(5)
    // voltar à forma base: o nome já existe, sem diálogo, e sem animação
    document.querySelector('.ru')?.remove()
    await userEvent.selectOptions(sel(), '0')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(saved().titles[0].name).toBe('Base')
    expect(saved().titles[0].evoNames).toEqual({ 0: 'Base', 1: 'Evoluído' })
    expect(saved().titles[0].evo).toBe(0)
    expect(document.querySelector('.ru')).toBeNull()
    expect(root.dataset.evo).toBeUndefined()
  })

  it('cancelar o diálogo de evolução mantém a forma e o seletor volta', async () => {
    seed({ rank: 'S', titles: [title('Base', 'S', false, { skills: [1, 2, 3, 4, 5].map(skill) })] })
    renderApp()
    const sel = $(document.body, '.evo-tool select') as HTMLSelectElement
    await userEvent.selectOptions(sel, '2')
    await screen.findByRole('dialog', { name: 'Super Evolução' })
    await userEvent.click(screen.getByRole('button', { name: 'CANCELAR' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(sel.value).toBe('0')
    expect(saved().titles[0].name).toBe('Base')
    expect(saved().titles[0].evo ?? 0).toBe(0)
  })

  it('o seletor do Mestre muda o Rank; ir para Z toca a animação e Z não tem evolução', async () => {
    reduceMotion(true)
    seed({ rank: 'A', titles: [title('Alfa', 'A', false)] })
    renderApp()
    fireEvent.keyDown(window, { code: 'KeyM', ctrlKey: true, altKey: true })
    await userEvent.selectOptions($(document.body, '#charRank'), 'Z')
    expect(saved().rank).toBe('Z')
    await waitFor(() => expect(root.dataset.rank).toBe('Z'))
    expect($(document.body, '.ru .ru-kicker').textContent).toBe('TÍTULO ABDICADO')
    expect($(document.body, '#rankUpInfo').textContent).toBe('Amaldiçoado — sem Rank Up.')
    expect($(document.body, '#titleCountDisp').textContent).toBe('1/1 títulos')
    // correção silenciosa: de Z para C não toca animação
    document.querySelector('.ru')?.remove()
    await userEvent.selectOptions($(document.body, '#charRank'), 'C')
    expect(saved().rank).toBe('C')
    expect(document.querySelector('.ru')).toBeNull()
  })
})

describe('Títulos', () => {
  it('adicionar título pede o nome, cria as skills do Rank e respeita o limite', async () => {
    seed({ rank: 'A', titles: [title('Um', 'A', false, { skills: [1, 2, 3].map(skill) })] })
    renderApp()
    expect($(document.body, '#titleCountDisp').textContent).toBe('1/2 títulos')
    await userEvent.click(screen.getByRole('button', { name: '+ ADICIONAR TÍTULO' }))
    const dlg = await screen.findByRole('dialog', { name: 'Adicionar Título' })
    expect(dlg.textContent).toContain('Rank A · 2/2 títulos')
    await userEvent.type($(dlg, 'input'), 'Novo')
    await userEvent.click(within(dlg).getByRole('button', { name: 'ADICIONAR' }))
    await waitFor(() => expect(saved().titles).toHaveLength(2))
    expect(saved().titles[1]).toEqual({
      name: 'Novo',
      rank: 'A',
      skills: [1, 2, 3].map(skill),
      quests: [{ desc: '', total: 0, cur: 0 }],
    })
    const add = screen.getByRole('button', { name: '+ ADICIONAR TÍTULO' }) as HTMLButtonElement
    expect(add.disabled).toBe(true)
    expect(add.title).toBe('Máximo de 2 títulos para Rank A')
  })

  it('digitar no nome da skill e na missão mantém o foco; remover do meio mantém os valores certos', async () => {
    seed({
      rank: 'C',
      titles: [
        title('Um', 'C', false),
        title('Dois', 'C', false, { quests: [{ desc: 'a', total: 3, cur: 1 }, { desc: 'b', total: 5, cur: 2 }, { desc: 'c', total: 7, cur: 3 }] }),
        title('Tres', 'C', false),
      ],
    })
    renderApp()
    const cards = () => $$(document.body, '#titlesWrap .title-card')
    const nameInp = $(cards()[1], '.skill-card input:not(.cost-inp)') as HTMLInputElement
    await userEvent.click(nameInp)
    await userEvent.type(nameInp, 'xyz')
    expect(document.activeElement).toBe($(cards()[1], '.skill-card input:not(.cost-inp)'))
    expect(saved().titles[1].skills[0].name).toBe('Skill 1xyz')
    const desc = $(cards()[1], '.quest-row input:not([type=number])') as HTMLInputElement
    await userEvent.click(desc)
    await userEvent.type(desc, 'QWE')
    expect(document.activeElement).toBe($(cards()[1], '.quest-row input:not([type=number])'))
    expect(saved().titles[1].quests[0].desc).toBe('aQWE')
    // remover a missão do meio
    const quests = () => $$(cards()[1], '.quest-row')
    await userEvent.click($(quests()[1], '.w-rem'))
    expect(quests()).toHaveLength(2)
    expect(saved().titles[1].quests.map((q) => q.total)).toEqual([3, 7])
    expect(($(quests()[1], '.quest-tot') as HTMLInputElement).value).toBe('7')
    expect(($(quests()[1], '.quest-cur') as HTMLInputElement).value).toBe('3')
    expect(($(quests()[1], 'input') as HTMLInputElement).value).toBe('c')
    // remover o título do meio
    await userEvent.click($(cards()[1], '.w-rem'))
    expect(cards().map((c) => $(c, '.title-name').textContent)).toEqual(['Um', 'Tres'])
    expect(saved().titles.map((t) => t.name)).toEqual(['Um', 'Tres'])
    expect(($(cards()[1], '.skill-card input:not(.cost-inp)') as HTMLInputElement).value).toBe('Skill 1')
    // + MISSÃO
    await userEvent.click($(cards()[0], '.dashed-btn'))
    expect(saved().titles[0].quests).toHaveLength(2)
  })

  it('progresso e conclusão: a missão concluída alimenta o Rank Up', async () => {
    seed({ rank: 'C', nivel: 4, titles: [title('Um', 'C', false), title('Dois', 'C', true), title('Tres', 'C', true), title('Quatro', 'C', false)] })
    renderApp()
    expect($(document.body, '#rankUpInfo').textContent).toContain('2/3 concluídos')
    const cur = $($$(document.body, '#titlesWrap .title-card')[0], '.quest-cur') as HTMLInputElement
    await userEvent.clear(cur)
    await userEvent.type(cur, '1')
    expect(saved().titles[0].quests[0].cur).toBe(1)
    expect($(document.body, '#rankUpInfo').textContent).toContain('3/3 concluídos')
    expect((screen.getByRole('button', { name: '▲ RANK UP → B' }) as HTMLButtonElement).disabled).toBe(false)
    const bar = $($$(document.body, '#titlesWrap .title-card')[0], '.progress-fill') as HTMLElement
    expect(bar.style.width).toBe('100%')
  })

  it('a barra de nível mostra a promoção; o nome do título é texto, nunca HTML', async () => {
    seed({ rank: 'C', nivel: 2, titles: [title('<img src=x onerror=alert(1)> & "q"', 'C', false)] })
    renderApp()
    expect($(document.body, '#rankLevelBar').textContent).toContain('PROMOÇÃO PARA RANK B — NÍVEL')
    expect($(document.body, '#rankLevelBar').textContent).toContain('2/4')
    expect(($(document.body, '#rankLevelBar .progress-fill') as HTMLElement).style.width).toBe('50%')
    expect($(document.body, '#titlesWrap .title-name').textContent).toBe('<img src=x onerror=alert(1)> & "q"')
    expect(document.querySelector('#titlesWrap img')).toBeNull()
  })

  it('tipo da skill: Passiva desliga o custo; editar skill grava na ficha', async () => {
    seed({ rank: 'C', titles: [title('Um', 'C', false)] })
    renderApp()
    const card = $(document.body, '#titlesWrap .skill-card')
    const cost = $(card, '.cost-inp') as HTMLInputElement
    expect(cost.disabled).toBe(true)
    await userEvent.selectOptions($(card, '.action-sel'), 'Padrão')
    expect(cost.disabled).toBe(false)
    await userEvent.type(cost, '2S')
    await userEvent.type($(card, 'textarea'), 'Texto')
    expect(saved().titles[0].skills[0]).toEqual({ name: 'Skill 1', action: 'Padrão', cost: '2S', desc: 'Texto' })
  })
})

describe('Títulos de Artefato Mítico', () => {
  it('seguem o Rank, ganham as skills dele e não contam para o limite', async () => {
    seed({ rank: 'B', artifactTitles: [{ name: 'Relíquia', skills: [skill(1)] }], titles: [] })
    renderApp()
    const card = $(document.body, '#artifactTitlesWrap .title-card')
    expect(card.textContent).toContain('ARTEFATO MÍTICO · RANK B')
    expect($(card, '.title-name').textContent).toBe('Relíquia')
    expect($$(card, '.skill-card')).toHaveLength(2)
    expect($(document.body, '#titleCountDisp').textContent).toBe('0/3 títulos')
    await userEvent.click(screen.getByRole('button', { name: '+ TÍTULO DE ARTEFATO' }))
    const dlg = await screen.findByRole('dialog', { name: 'Título de Artefato' })
    expect(dlg.textContent).toContain('Segue o Rank atual (B) e não conta para o limite de títulos.')
    await userEvent.type($(dlg, 'input'), 'Outra')
    await userEvent.click(within(dlg).getByRole('button', { name: 'ADICIONAR' }))
    await waitFor(() => expect(saved().artifactTitles).toHaveLength(2))
    await waitFor(() => expect(saved().artifactTitles[1].skills).toHaveLength(2))
    // remover o primeiro mantém os valores certos
    await userEvent.click($($$(document.body, '#artifactTitlesWrap .title-card')[0], '.w-rem'))
    expect(saved().artifactTitles.map((t) => t.name)).toEqual(['Outra'])
    expect($(document.body, '#artifactTitlesWrap .title-name').textContent).toBe('Outra')
  })

  it('sem artefatos mostra a mensagem vazia da V3', () => {
    seed({ rank: 'C' })
    renderApp()
    expect($(document.body, '#artifactTitlesWrap').textContent).toBe('Nenhum título de Artefato Mítico.')
    expect($(document.body, '#titlesWrap').textContent).toBe('Nenhum título. Clique em "+ Adicionar Título".')
  })

  it('o artefato ganha a marca da evolução do personagem', () => {
    seed({
      rank: 'S',
      titles: [title('Titulo', 'S', false, { evo: 1, skills: [1, 2, 3, 4, 5].map(skill) })],
      artifactTitles: [{ name: 'Rel', skills: [1, 2, 3, 4, 5].map(skill) }],
    })
    renderApp()
    expect($(document.body, '#artifactTitlesWrap .title-card').className).toContain('evo-1')
  })
})

describe('Painel do Rank Up', () => {
  it('cancelar fecha o painel', async () => {
    readyC()
    renderApp()
    await userEvent.click(screen.getByRole('button', { name: '▲ RANK UP → B' }))
    expect($(document.body, '#rankUpPanel').hidden).toBe(false)
    await userEvent.click(within($(document.body, '#rankUpPanel')).getByRole('button', { name: 'CANCELAR' }))
    expect($(document.body, '#rankUpPanel').hidden).toBe(true)
    expect(saved().rank).toBe('C')
  })
})
