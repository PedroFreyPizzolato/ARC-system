import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { DUR_BROKEN } from '../../logic/durability'
import { EMBEDDED_RULES } from '../../rules/embedded'
import { RulesContext } from '../../rules/RulesContext'
import { DEFAULT_SHEET } from '../../sheet/defaults'
import { SheetProvider } from '../../sheet/store'
import type { Sheet } from '../../sheet/types'
import { Providers } from '../../test/providers'
import legado from '../../test/fixtures/legado.json'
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
const val = (c: HTMLElement, sel: string) => ($(c, sel) as HTMLInputElement).value

const weapon = (name: string, over: Record<string, string> = {}) => ({
  name, dmg: '1d6', crit: '20', kind: '', arquetipo: '', identidade: '', perfil: '',
  category: 'Normal', type: 'Balístico', durCur: '', durMax: '', ...over,
})
const implant = (name: string, over: Record<string, string> = {}) => ({
  name, qual: '', membro: '', eff: '', durCur: '', durMax: '', ...over,
})

beforeEach(() => localStorage.clear())

describe('Classes', () => {
  it('a ficha legado mostra os dois espaços da multiclasse e guarda os quatro ao editar', async () => {
    localStorage.setItem('arc_v1', JSON.stringify(legado))
    const { container } = renderApp()
    const mc = $$(container, '#multiclasseWrap .mc-entry')
    expect(mc).toHaveLength(2)
    expect(val(mc[0], '[data-f=cls]')).toBe('Predador')
    expect(val(mc[0], '[data-f=sk]')).toBe('1')
    expect(val(mc[1], '[data-f=cls]')).toBe('Batedor Cinético')
    expect(val(mc[1], '[data-f=sk]')).toBe('2')
    expect(mc[0].textContent).toContain('SLOT 1 — CLASSE')
    // o cartão da skill escolhida aparece embaixo do espaço
    const nome = $(mc[0], '.sk-name').textContent
    expect(nome).toBeTruthy()
    await userEvent.selectOptions($(mc[0], '[data-f=sk]'), '0')
    expect(saved().multiclass).toHaveLength(4)
    expect(saved().multiclass[0]).toEqual({ cls: 'Predador', sk: 0 })
    expect(saved().multiclass[2]).toEqual({ cls: 'Explorador', sk: 3 })
    expect(saved().multiclass[3]).toEqual({ cls: 'Combatente', sk: 4 })
  })

  it('trocar a classe de uma multiclasse zera a skill escolhida', async () => {
    seed({ multiclass: [{ cls: 'Combatente', sk: 2 }, { cls: '', sk: -1 }] })
    const { container } = renderApp()
    const slot = () => $$(container, '#multiclasseWrap .mc-entry')[0]
    expect(val(slot(), '[data-f=sk]')).toBe('2')
    expect($(slot(), '.skill-card')).toBeTruthy()
    await userEvent.selectOptions($(slot(), '[data-f=cls]'), 'Sobrevivente')
    expect(saved().multiclass[0]).toEqual({ cls: 'Sobrevivente', sk: -1 })
    expect(val(slot(), '[data-f=sk]')).toBe('-1')
    expect($(slot(), '.skill-card')).toBeNull()
    await userEvent.selectOptions($(slot(), '[data-f=sk]'), '1')
    expect(saved().multiclass[0]).toEqual({ cls: 'Sobrevivente', sk: 1 })
    expect($(slot(), '.sk-name').textContent).toBe('Improvisador Nato')
  })

  it('marcar uma skill adquirida grava classSkillAcquired["Classe:Skill"]', async () => {
    seed({ classeGeralSel: 'Sobrevivente' })
    const { container } = renderApp()
    const cards = $$(container, '#classeGeralSkills .skill-card')
    expect(cards).toHaveLength(6) // 5 skills + ultimate
    expect(cards[5].className).toContain('ultimate')
    const box = $(cards[1], 'input[type=checkbox]') as HTMLInputElement
    expect(box.checked).toBe(false)
    await userEvent.click(box)
    expect(saved().classSkillAcquired['Sobrevivente:Improvisador Nato']).toBe(true)
    expect($$(container, '#classeGeralSkills .skill-card')[1].className).toContain('selected')
    await userEvent.click(box)
    expect(saved().classSkillAcquired['Sobrevivente:Improvisador Nato']).toBe(false)
    expect($$(container, '#classeGeralSkills .skill-card')[1].className).not.toContain('selected')
  })

  it('V3: a classe geral da aba Classes e a do resumo são independentes; "— SELECIONAR —" não limpa', async () => {
    const { container } = renderApp()
    expect($(container, '#classeGeralSkills').textContent).toBe('Selecione uma classe.')
    await userEvent.selectOptions($(container, '#classeGeralSel'), 'Tático')
    expect(saved().classeGeralSel).toBe('Tático')
    expect(saved().classe).toBe('') // a aba Classes não mexe na classe do resumo
    expect(val(container, '#charClasse')).toBe('')
    await userEvent.selectOptions($(container, '#charClasse'), 'Combatente')
    expect(saved()).toMatchObject({ classe: 'Combatente', classeGeralSel: 'Tático' })
    expect(val(container, '#classeGeralSel')).toBe('Tático')
    // escolher o item vazio mantém a escolha salva (a V3 volta ao valor salvo)
    await userEvent.selectOptions($(container, '#classeGeralSel'), '')
    expect(saved().classeGeralSel).toBe('Tático')
    expect(val(container, '#classeGeralSel')).toBe('Tático')
    expect($$(container, '#classeGeralSkills .skill-card').length).toBeGreaterThan(1)
  })

  it('V3: a classe específica da aba Classes grava só classeEspSel; a do resumo grava classeEsp e classeEspSel', async () => {
    seed({ natureza: 'Velocista' })
    const { container } = renderApp()
    expect($(container, '#classeEspSkills').textContent).toBe('Selecione uma classe específica.')
    const opts = $$(container, '#classeEspSel option').map((o) => o.textContent)
    expect(opts).toEqual(['— SELECIONAR —', 'Batedor Cinético', 'Predador'])
    await userEvent.selectOptions($(container, '#classeEspSel'), 'Predador')
    expect(saved()).toMatchObject({ classeEsp: '', classeEspSel: 'Predador' })
    expect($$(container, '#classeEspSkills .skill-card').length).toBeGreaterThan(1)
    await userEvent.selectOptions($(container, '#charClasseEsp'), 'Batedor Cinético')
    expect(saved()).toMatchObject({ classeEsp: 'Batedor Cinético', classeEspSel: 'Batedor Cinético' })
    expect(val(container, '#classeEspSel')).toBe('Batedor Cinético')
    // do resumo, "—" limpa os dois (V3 :2507)
    await userEvent.selectOptions($(container, '#charClasseEsp'), '')
    expect(saved()).toMatchObject({ classeEsp: '', classeEspSel: '' })
    expect($(container, '#classeEspSkills').textContent).toBe('Selecione uma classe específica.')
    // na aba Classes o item vazio não limpa a escolha salva
    await userEvent.selectOptions($(container, '#classeEspSel'), 'Predador')
    await userEvent.selectOptions($(container, '#classeEspSel'), '')
    expect(saved().classeEspSel).toBe('Predador')
  })

  it('trocar de classe renova o cartão da ULTIMATE (ação e custo da skill nova)', async () => {
    seed({ classeGeralSel: 'Sobrevivente' })
    const { container } = renderApp()
    const ult = () => $(container, '#classeGeralSkills .skill-card.ultimate')
    const data = EMBEDDED_RULES.CLASS_DATA
    expect((ult().querySelector('.action-sel') as HTMLSelectElement).value).toBe(data.Sobrevivente.ultimate.action)
    // o usuário mexe no cartão da classe A
    await userEvent.selectOptions($(ult(), '.action-sel'), 'Livre')
    await userEvent.selectOptions($(container, '#classeGeralSel'), 'Combatente')
    const u = data.Combatente.ultimate
    expect($(ult(), '.sk-name').textContent).toBe(u.name)
    expect((ult().querySelector('.action-sel') as HTMLSelectElement).value).toBe(u.action)
    expect((ult().querySelector('.cost-inp') as HTMLInputElement).value).toBe(u.cost || '')
  })

  it('trocar a natureza renova o cartão da habilidade única', async () => {
    seed({ natureza: 'Brutamontes' })
    const { container } = renderApp()
    const card = () => $(container, '#naturezaDetail .skill-card')
    await userEvent.selectOptions($(card(), '.action-sel'), 'Livre')
    await userEvent.selectOptions($(container, '#charNatureza'), 'Guerreiro')
    const h = EMBEDDED_RULES.NATURE_DATA.Guerreiro.habUnica
    expect($(card(), '.sk-name').textContent).toBe(h.name)
    expect((card().querySelector('.action-sel') as HTMLSelectElement).value).toBe(h.action)
    expect((card().querySelector('.cost-inp') as HTMLInputElement).value).toBe(h.cost || '')
  })

  it('trocar a escolha de subatributo no mesmo nível renova o cartão', async () => {
    seed({ corpo: 1, corpoPicks: ['forca'] })
    const { container } = renderApp()
    const card = () => $(container, '#attrSkillDetail .skill-card')
    await userEvent.selectOptions($(card(), '.action-sel'), 'Livre')
    const vigor = $$(container, '#corpoPicks .pick-btn').find((b) => b.textContent?.startsWith('Vigor')) as HTMLElement
    await userEvent.click(vigor)
    const sk = EMBEDDED_RULES.SUBATTR_SKILLS.vigor[0]
    expect($(card(), '.sk-name').textContent).toBe(sk.name)
    expect((card().querySelector('.action-sel') as HTMLSelectElement).value).toBe(sk.action)
    expect((card().querySelector('.cost-inp') as HTMLInputElement).value).toBe(sk.cost || '')
  })

  it('o cartão de skill: Passiva desabilita e limpa o custo; a ação é editável sem gravar na ficha', async () => {
    seed({ classeGeralSel: 'Sobrevivente' })
    const { container } = renderApp()
    const card = $$(container, '#classeGeralSkills .skill-card')[1] // Improvisador Nato: Completa, 5S
    const action = $(card, '.action-sel') as HTMLSelectElement
    const cost = $(card, '.cost-inp') as HTMLInputElement
    expect(action.value).toBe('Completa')
    expect(cost.value).toBe('5S')
    expect(cost.disabled).toBe(false)
    const before = JSON.stringify(saved())
    await userEvent.selectOptions(action, 'Passiva')
    expect(cost.disabled).toBe(true)
    expect(cost.value).toBe('')
    expect(cost.style.opacity).toBe('0.3')
    await userEvent.selectOptions(action, 'Bônus')
    expect(cost.disabled).toBe(false)
    expect(cost.style.opacity).toBe('1')
    expect(JSON.stringify(saved())).toBe(before)
    // a passiva da ficha já abre desabilitada
    const first = $$(container, '#classeGeralSkills .skill-card')[0]
    expect(($(first, '.cost-inp') as HTMLInputElement).disabled).toBe(true)
  })

  it('o texto das regras aparece como texto, nunca como HTML', () => {
    const rules = {
      ...EMBEDDED_RULES,
      CLASS_DATA: {
        ...EMBEDDED_RULES.CLASS_DATA,
        Sobrevivente: {
          ...EMBEDDED_RULES.CLASS_DATA.Sobrevivente,
          skills: [{ name: 'A <b>x</b> & "y"', action: 'Livre', cost: '1S', desc: '<img src=x onerror=alert(1)>' }],
        },
      },
    }
    seed({ classeGeralSel: 'Sobrevivente' })
    const { container } = render(
      <RulesContext.Provider value={rules}>
        <SheetProvider>
          <App />
        </SheetProvider>
      </RulesContext.Provider>,
    )
    expect($(container, '#classeGeralSkills .sk-name').textContent).toBe('A <b>x</b> & "y"')
    expect($(container, '#classeGeralSkills .sk-desc').textContent).toBe('<img src=x onerror=alert(1)>')
    expect(container.querySelector('#classeGeralSkills img')).toBeNull()
  })
})

describe('Arsenal: armas', () => {
  it('a ficha legado: arma com durabilidade 0/2 mostra o texto de quebrada', () => {
    localStorage.setItem('arc_v1', JSON.stringify({ ...legado, weapons: [weapon('Faca', { durCur: '0', durMax: '2' })] }))
    const { container } = renderApp()
    const pen = $(container, '#weaponsWrap .weapon-entry .dur-pen')
    expect(pen.textContent).toBe(DUR_BROKEN)
    expect(pen.className).toContain('broken')
  })

  it('durabilidade faltando mostra a penalidade e atualiza ao digitar', async () => {
    seed({ weapons: [weapon('Faca', { durCur: '3', durMax: '5' })] })
    const { container } = renderApp()
    const pen = () => $(container, '#weaponsWrap .dur-pen')
    expect(pen().textContent).toBe('-20% de dano total e -2 no acerto')
    expect(pen().className).not.toContain('broken')
    const cur = $(container, '#weaponsWrap [data-f=durCur]')
    await userEvent.clear(cur)
    await userEvent.type(cur, '0')
    expect(pen().textContent).toBe(DUR_BROKEN)
    expect(saved().weapons[0].durCur).toBe('0')
  })

  it('+ ARMA cria a linha padrão e digitar vários caracteres mantém o foco', async () => {
    const { container } = renderApp()
    await userEvent.click(screen.getByRole('button', { name: '+ ARMA' }))
    expect(saved().weapons).toEqual([weapon('', { durCur: '', durMax: '' })])
    const name = $(container, '#weaponsWrap [data-f=name]') as HTMLInputElement
    await userEvent.click(name)
    await userEvent.keyboard('Espada "Rubra"')
    expect(document.activeElement).toBe(name)
    expect(saved().weapons[0].name).toBe('Espada "Rubra"')
  })

  it('remover a arma do meio deixa as outras com os valores certos', async () => {
    seed({ weapons: [weapon('A', { dmg: 'da' }), weapon('B', { dmg: 'db' }), weapon('C', { dmg: 'dc', kind: 'Corpo a corpo' })] })
    const { container } = renderApp()
    const rows = $$(container, '#weaponsWrap .weapon-entry')
    await userEvent.click(within(rows[1]).getByRole('button', { name: '✕' }))
    const left = $$(container, '#weaponsWrap .weapon-entry')
    expect(left.map((r) => val(r, '[data-f=name]'))).toEqual(['A', 'C'])
    expect(left.map((r) => val(r, '[data-f=dmg]'))).toEqual(['da', 'dc'])
    expect(left.map((r) => r.getAttribute('data-kind'))).toEqual(['', 'Corpo a corpo'])
    expect(saved().weapons.map((w) => w.name)).toEqual(['A', 'C'])
  })

  it('o tipo da arma troca o data-kind; valor fora da lista continua selecionado', async () => {
    seed({ weapons: [weapon('A', { type: 'Plasma' })] })
    const { container } = renderApp()
    const entry = $(container, '#weaponsWrap .weapon-entry')
    await userEvent.selectOptions($(entry, '[data-f=kind]'), 'À distância')
    expect(entry.getAttribute('data-kind')).toBe('À distância')
    expect(saved().weapons[0].kind).toBe('À distância')
    expect(val(entry, '[data-f=type]')).toBe('Plasma')
  })

  it('apagar o CRIT grava 20 como a V3, mas o campo deixa digitar', async () => {
    seed({ weapons: [weapon('A', { crit: '19' })] })
    const { container } = renderApp()
    const crit = $(container, '#weaponsWrap [data-f=crit]') as HTMLInputElement
    await userEvent.clear(crit)
    expect(crit.value).toBe('')
    expect(saved().weapons[0].crit).toBe('20')
    await userEvent.type(crit, '18')
    expect(document.activeElement).toBe(crit)
    expect(saved().weapons[0].crit).toBe('18')
  })

  it('arquétipo, identidade e perfil vêm do catálogo publicado', async () => {
    const arsenal = {
      armas: {
        grupos: [
          { nome: 'Corpo a corpo', tracos: [{ titulo: 'Arquétipos', itens: [{ name: 'Lâmina', desc: 'd' }, { name: '?', desc: '' }] }] },
          { nome: 'À distância', tracos: [
            { titulo: 'Identidades táticas', itens: [{ name: 'Atirador', desc: '' }] },
            { titulo: 'Perfis de disparo', itens: [{ name: 'Rajada', desc: '' }] },
          ] },
        ],
      },
    }
    seed({ weapons: [weapon('A', { arquetipo: 'Antigo' })] })
    const { container } = render(
      <RulesContext.Provider value={{ ...EMBEDDED_RULES, ARSENAL: arsenal }}>
        <SheetProvider>
          <App />
        </SheetProvider>
      </RulesContext.Provider>,
    )
    const opts = (f: string) => $$(container, `#weaponsWrap [data-f=${f}] option`).map((o) => o.textContent)
    expect(opts('arquetipo')).toEqual(['Antigo', '—', 'Lâmina'])
    expect(opts('identidade')).toEqual(['—', 'Atirador'])
    expect(opts('perfil')).toEqual(['—', 'Rajada'])
  })
})

describe('Arsenal: implantes e artefatos', () => {
  it('implante: adicionar na seção, digitar mantém o foco, DUR e remover a do meio', async () => {
    seed({ implSup: [implant('A', { eff: 'ea' }), implant('B', { eff: 'eb', durCur: '0', durMax: '3' }), implant('C', { eff: 'ec', qual: 'Ótimo', membro: 'Torso' })] })
    const { container } = renderApp()
    const rows = () => $$(container, '#implSupWrap .impl-slot')
    expect($(rows()[1], '.dur-pen').textContent).toBe(DUR_BROKEN)
    await userEvent.click(within(rows()[1]).getByRole('button', { name: '✕' }))
    expect(rows().map((r) => val(r, '.impl-name'))).toEqual(['A', 'C'])
    expect(rows().map((r) => val(r, '.impl-eff'))).toEqual(['ea', 'ec'])
    expect(rows().map((r) => val(r, '.impl-qual'))).toEqual(['', 'Ótimo'])
    expect(rows().map((r) => val(r, '.impl-membro'))).toEqual(['', 'Torso'])
    expect(saved().implSup.map((i) => i.name)).toEqual(['A', 'C'])

    await userEvent.click(screen.getByRole('button', { name: '+ SUPERIOR' }))
    expect(saved().implSup[2]).toEqual(implant(''))
    const name = $(rows()[2], '.impl-name') as HTMLInputElement
    await userEvent.click(name)
    await userEvent.keyboard('Braço')
    expect(document.activeElement).toBe(name)
    expect(saved().implSup[2].name).toBe('Braço')
  })

  it('blindagem não tem membro e as 4 seções têm o seu botão', async () => {
    const { container } = renderApp()
    await userEvent.click(screen.getByRole('button', { name: '+ BLINDAGEM' }))
    await userEvent.click(screen.getByRole('button', { name: '+ INFERIOR' }))
    await userEvent.click(screen.getByRole('button', { name: '+ INTERNO' }))
    expect(saved().implBli).toHaveLength(1)
    expect(saved().implInf).toHaveLength(1)
    expect(saved().implInt).toHaveLength(1)
    expect($(container, '#implBliWrap .impl-membro')).toBeNull()
    expect($(container, '#implIntWrap .impl-membro')).toBeTruthy()
    const dur = $(container, '#implBliWrap [data-f=durCur]')
    await userEvent.type(dur, '1')
    await userEvent.type($(container, '#implBliWrap [data-f=durMax]'), '4')
    expect($(container, '#implBliWrap .dur-pen').textContent).toBe('30% de chance de falhar ao ativar')
  })

  it('artefato: adicionar, decifrar, texto literal e remover', async () => {
    localStorage.setItem('arc_v1', JSON.stringify({ ...aspas, artifacts: [
      { name: 'A "x"', cat: 'Mítico', decifrado: false, desc: '<b>d</b>' },
      { name: 'B', cat: 'Divino', decifrado: true, desc: 'db' },
    ] }))
    const { container } = renderApp()
    const rows = () => $$(container, '#artifactsWrap .artifact-entry')
    expect(val(rows()[0], '[data-f=name]')).toBe('A "x"')
    expect(val(rows()[0], '[data-f=desc]')).toBe('<b>d</b>')
    expect(($(rows()[1], '[data-f=decifrado]') as HTMLInputElement).checked).toBe(true)
    await userEvent.click($(rows()[0], '[data-f=decifrado]'))
    expect(saved().artifacts[0].decifrado).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: '+ ARTEFATO' }))
    expect(saved().artifacts[2]).toEqual({ name: '', cat: '', decifrado: false, desc: '' })
    await userEvent.click(within(rows()[0]).getByRole('button', { name: '✕' }))
    expect(rows().map((r) => val(r, '[data-f=name]'))).toEqual(['B', ''])
  })
})

describe('Arsenal: catálogo', () => {
  it('sem ARSENAL mostra a mensagem de catálogo não publicado', () => {
    const { container } = renderApp()
    expect($(container, '#arsenalWrap').textContent).toBe('Catálogo ainda não publicado (Doc → Ponte ARC → Publicar).')
  })

  it('com ARSENAL mostra as 4 seções como texto e dá para recolher', async () => {
    const arsenal = {
      armas: { grupos: [{ nome: 'Corpo a corpo', tracos: [{ titulo: 'Arquétipos', itens: [{ name: 'Lâmina <b>', desc: 'corta & fere' }] }] }] },
      implantes: {
        intro: ['Intro implantes'], qualidades: [{ name: 'Ruim', desc: 'q' }],
        categorias: [{ nome: 'Superiores', desc: 'Força', partes: [{ nome: 'Braços', desc: 'forte' }] }],
      },
      itens: { intro: ['Intro itens'], categorias: [{ nome: 'Cura', itens: [{ name: 'Kit', desc: 'cura 1' }, { name: 'Faixa' }] }] },
      artefatos: { intro: [], categorias: [{ nome: 'Mítico', desc: 'raro', uso: 'só um' }] },
    }
    const { container } = render(
      <RulesContext.Provider value={{ ...EMBEDDED_RULES, ARSENAL: arsenal }}>
        <SheetProvider>
          <App />
        </SheetProvider>
      </RulesContext.Provider>,
    )
    const wrap = $(container, '#arsenalWrap')
    expect($$(wrap, '.reg-section .reg-head').map((h) => h.textContent)).toEqual(['▾ARMAS', '▾IMPLANTES', '▾ITENS', '▾ARTEFATOS'])
    expect(wrap.textContent).toContain('CORPO A CORPO')
    expect(wrap.textContent).toContain('Lâmina <b>')
    expect(wrap.textContent).toContain('corta & fere')
    expect(wrap.textContent).toContain('Superiores — Força')
    expect(wrap.textContent).toContain('Kit: cura 1')
    expect(wrap.textContent).toContain('Faixa')
    expect(wrap.textContent).toContain('só um')
    expect(wrap.querySelector('b')).not.toBeNull() // o <b> do nome da linha de itens (Kit)
    expect(Array.from(wrap.querySelectorAll('b')).every((b) => ['Kit', 'Faixa'].includes(b.textContent ?? ''))).toBe(true)
    const sec = $(wrap, '.reg-section')
    await userEvent.click($(sec, '.reg-head'))
    expect(sec.className).toContain('collapsed')
  })
})

describe('Personagem: painéis de detalhe', () => {
  it('NATUREZA mostra buff, debuff, a habilidade única e HP/STA', async () => {
    const { container } = renderApp()
    expect($(container, '#naturezaDetail').textContent).toBe('Selecione uma natureza na aba Ficha.')
    await userEvent.selectOptions($(container, '#charNatureza'), 'Brutamontes')
    const d = $(container, '#naturezaDetail')
    expect($(d, '.nature-badge').textContent).toBe('BRUTAMONTES')
    const nd = EMBEDDED_RULES.NATURE_DATA.Brutamontes
    const rows = $$(d, '.info-row')
    expect(rows[0].textContent).toBe('BUFF' + nd.buff)
    expect(rows[1].textContent).toBe('DEBUFF' + nd.debuff)
    expect($(d, '.sk-name').textContent).toBe(nd.habUnica.name)
    expect($(d, '.skill-card input[type=checkbox]')).toBeNull() // sem chave de classe: sem caixa de "adquirida"
    expect(d.textContent).toContain('HP: ' + nd.hp)
    expect(d.textContent).toContain('STA: ' + nd.sta)
  })

  it('IMPLANTES DETALHADOS lista cada nome uma vez, com a descrição, e ignora os sem nome', () => {
    seed({
      implBli: [implant('Placa', { eff: 'blinda' }), implant('')],
      implSup: [implant('Placa', { eff: 'repetida' }), implant('Garra <i>', { eff: 'e & "z"' })],
      implSUP: [implant('Antigo', { eff: 'legado' })],
    })
    const { container } = renderApp()
    const w = $(container, '#implDetailWrap')
    const slots = $$(w, '.impl-slot')
    // as chaves antigas (implSUP) vêm antes, depois Blindagem, Superior, Inferior, Interno
    expect(slots.map((r) => $(r, '.impl-lbl').textContent)).toEqual(['Antigo', 'Placa', 'Garra <i>'])
    expect(slots.map((r) => ($(r, 'textarea') as HTMLTextAreaElement).value)).toEqual(['legado', 'blinda', 'e & "z"'])
    expect(w.querySelector('i')).toBeNull()
  })

  it('IMPLANTES DETALHADOS grava o texto em `detail` e ele volta ao reabrir a ficha', async () => {
    seed({ implBli: [implant('Placa', { eff: 'blinda' })] })
    const a = renderApp()
    const box = () => $(a.container, '#implDetailWrap textarea') as HTMLTextAreaElement
    expect(box().value).toBe('blinda') // sem `detail`, mostra a descrição, como a V3
    await userEvent.clear(box())
    await userEvent.type(box(), 'tier 3')
    expect(saved().implBli[0]).toMatchObject({ eff: 'blinda', detail: 'tier 3' })
    expect(box().value).toBe('tier 3')
    a.unmount()
    const b = renderApp()
    expect(($(b.container, '#implDetailWrap textarea') as HTMLTextAreaElement).value).toBe('tier 3')
    expect(val(b.container, '#implBliWrap .impl-eff')).toBe('blinda') // a descrição do Arsenal não muda
  })

  it('IMPLANTES DETALHADOS: dois implantes com o mesmo nome recebem o mesmo detalhe', async () => {
    seed({
      implBli: [implant('Placa', { eff: 'a' })],
      implSup: [implant('Placa', { eff: 'b' }), implant('Outro', { eff: 'c' })],
      implSUP: [implant('Placa', { eff: 'legado' })],
    })
    const { container } = renderApp()
    const box = $(container, '#implDetailWrap textarea') as HTMLTextAreaElement
    await userEvent.type(box, 'x')
    const s = saved()
    expect(s.implBli[0].detail).toBe('legadox') // 1ª caixa mostra a descrição do 1º da lista (implSUP)
    expect(s.implSup[0].detail).toBe('legadox')
    expect((s.implSUP as { detail?: string }[])[0].detail).toBe('legadox')
    expect('detail' in s.implSup[1]).toBe(false) // outro nome: intacto
  })

  it('editar o implante no Arsenal mantém o `detail`', async () => {
    seed({ implSup: [implant('Garra', { detail: 'meu texto' })] })
    const { container } = renderApp()
    await userEvent.type($(container, '#implSupWrap .impl-name'), 'X')
    await userEvent.type($(container, '#implSupWrap .impl-eff'), 'Y')
    expect(saved().implSup[0]).toMatchObject({ name: 'GarraX', eff: 'Y', detail: 'meu texto' })
  })

  it('IMPLANTES DETALHADOS vazio mostra a mensagem', () => {
    const { container } = renderApp()
    expect($(container, '#implDetailWrap').textContent).toBe('Adicione implantes na aba Arsenal para detalhar aqui.')
  })

  it('ATRIBUTOS — SKILLS SELECIONADAS mostra o cartão de cada escolha com o seu nível', () => {
    seed({
      corpo: 2, corpoPicks: ['forca', null], mente: 1, mentePicks: ['habilidade'], alma: 1, almaPicks: ['conexao'],
    })
    const { container } = renderApp()
    const w = $(container, '#attrSkillDetail')
    const badges = $$(w, '.badge')
    expect(badges.map((b) => b.textContent)).toEqual(['Força Nv.1', 'Habilidade Nv.1', 'Conexão Nv.1'])
    expect(badges.map((b) => b.className)).toEqual(['badge badge-blue', 'badge badge-purple', 'badge badge-gold'])
    expect($$(w, '.skill-card .sk-name')[0].textContent).toBe(EMBEDDED_RULES.SUBATTR_SKILLS.forca[0].name)
    expect($$(w, '.skill-card .sk-name')[2].textContent).toBe(EMBEDDED_RULES.SUBATTR_SKILLS_ALMA.conexao[0].name)
  })

  it('ATRIBUTOS — SKILLS SELECIONADAS: sem pontos e só com escolhas vazias', () => {
    const a = renderApp()
    expect($(a.container, '#attrSkillDetail').textContent).toBe('Distribua pontos nos atributos na aba Ficha.')
    a.unmount()
    localStorage.clear()
    seed({ corpo: 1, corpoPicks: [null] })
    const b = renderApp()
    expect($(b.container, '#attrSkillDetail').textContent).toBe('Selecione subatributos na aba Ficha.')
  })

  it('a ficha legado (escolhas null e nível além da lista) abre os três painéis sem erro', () => {
    localStorage.setItem('arc_v1', JSON.stringify(legado))
    const { container } = renderApp()
    expect($(container, '#naturezaDetail .nature-badge').textContent).toBe('BRUTAMONTES')
    expect($$(container, '#attrSkillDetail .badge').length).toBeGreaterThan(0)
  })
})
