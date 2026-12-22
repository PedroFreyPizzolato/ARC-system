import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { SheetProvider } from './sheet/store'
import { DEFAULT_SHEET, loadSheet } from './sheet/defaults'
import * as download from './logic/download'
import legadoText from './test/fixtures/legado.json?raw'

const LABELS = ['FICHA', 'PERSONAGEM', 'TÍTULOS', 'CLASSES', 'ARSENAL', 'REGRAS', 'NOTAS']

const renderApp = () =>
  render(
    <SheetProvider>
      <App />
    </SheetProvider>,
  )

const jsonFile = (text: string, name = 'ficha.json') => new File([text], name, { type: 'application/json' })
const importInput = (container: HTMLElement) => container.querySelector('input[type=file]') as HTMLInputElement

beforeEach(() => localStorage.clear())
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  document.body.querySelectorAll('.arc-dlg').forEach((e) => e.remove())
})

describe('App', () => {
  it('mostra o cabeçalho e as 7 abas na ordem', () => {
    const { container } = renderApp()
    expect(screen.getByText('ARC V3')).toBeTruthy()
    expect(screen.getByText('NOVO PERSONAGEM')).toBeTruthy()
    const buttons = Array.from(container.querySelectorAll('.tabs button'))
    expect(buttons.map((b) => b.textContent)).toEqual(LABELS)
    expect(buttons[0].classList.contains('active')).toBe(true)
  })

  it('clicar em TÍTULOS ativa o botão e o conteúdo #tab-titulos', async () => {
    const { container } = renderApp()
    await userEvent.click(screen.getByRole('button', { name: 'TÍTULOS' }))
    expect(screen.getByRole('button', { name: 'TÍTULOS' }).classList.contains('active')).toBe(true)
    expect(container.querySelector('#tab-titulos')!.classList.contains('active')).toBe(true)
    expect(container.querySelector('#tab-ficha')!.classList.contains('active')).toBe(false)
    expect(screen.getByRole('button', { name: 'FICHA' }).classList.contains('active')).toBe(false)
  })
})

describe('nuvem no cabeçalho', () => {
  it('sem o SDK iniciado: só neste aparelho e botão de login escondido', () => {
    const { container } = renderApp()
    expect(container.querySelector('#cloudLbl')!.textContent).toBe('SÓ NESTE APARELHO')
    expect(container.querySelector('#cloudDot')!.className).toBe('sync-dot off')
    const btn = container.querySelector('#cloudBtn') as HTMLElement
    expect(btn.style.display).toBe('none')
    expect(btn.textContent).toBe('[ ENTRAR COM GOOGLE ]')
  })
})

describe('cabeçalho', () => {
  it('ficha nova mostra os padrões da V3 (updateHeader)', () => {
    const { container } = renderApp()
    expect(container.querySelector('#hdrName')!.textContent).toBe('NOVO PERSONAGEM')
    expect(container.querySelector('#hdrMeta')!.textContent).toBe('NV.0 · — · — · RANK C')
  })

  it('mostra nome em maiúsculas e NV · natureza · classe · RANK da ficha salva', () => {
    localStorage.setItem('arc_v1', legadoText)
    const { container } = renderApp()
    const s = loadSheet(legadoText)
    expect(container.querySelector('#hdrName')!.textContent).toBe((s.name || 'NOVO PERSONAGEM').toUpperCase())
    expect(container.querySelector('#hdrMeta')!.textContent).toBe('NV.20 · Brutamontes · Sobrevivente · RANK S')
  })
})

describe('IMPORTAR', () => {
  it('substitui o estado pelo mesmo resultado de loadSheet e grava', async () => {
    const { container } = renderApp()
    await act(async () => {
      await userEvent.upload(importInput(container), jsonFile(legadoText))
    })
    await waitFor(() => expect(container.querySelector('#hdrMeta')!.textContent).toContain('RANK S'))
    expect(container.querySelector('#hdrMeta')!.textContent).toBe('NV.20 · Brutamontes · Sobrevivente · RANK S')
    expect(localStorage.getItem('arc_v1')).toBe(JSON.stringify(loadSheet(legadoText)))
  })

  it('zera o input depois de importar, para poder importar o mesmo arquivo de novo', async () => {
    const { container } = renderApp()
    const input = importInput(container)
    const setValue = vi.fn()
    Object.defineProperty(input, 'value', { configurable: true, get: () => '', set: setValue })
    await act(async () => {
      fireEvent.change(input, { target: { files: [jsonFile(legadoText)] } })
    })
    await waitFor(() => expect(setValue).toHaveBeenCalledWith(''))
  })

  it('arquivo inválido abre o diálogo "Arquivo inválido" e não mexe na ficha', async () => {
    localStorage.setItem('arc_v1', JSON.stringify({ ...DEFAULT_SHEET, name: 'Antes' }))
    const alertSpy = vi.fn()
    vi.stubGlobal('alert', alertSpy)
    const { container } = renderApp()
    await act(async () => {
      await userEvent.upload(importInput(container), jsonFile('isto não é json {'))
    })
    const dlg = await screen.findByRole('dialog', { name: 'Arquivo inválido' })
    expect(dlg).toBeTruthy()
    expect(document.querySelector('.fb-modal-tag')!.textContent).toBe('[ IMPORTAR ]')
    expect(document.querySelector('.fb-modal-sub')!.textContent).toBe(
      'Não foi possível importar: o arquivo está inválido ou corrompido.',
    )
    expect(screen.queryByRole('button', { name: 'CANCELAR' })).toBeNull()
    expect(container.querySelector('#hdrName')!.textContent).toBe('ANTES')
    expect(alertSpy).not.toHaveBeenCalled()
    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'OK' }))
    })
    expect(document.querySelector('.arc-dlg')).toBeNull()
    vi.unstubAllGlobals()
  })
})

describe('EXPORTAR', () => {
  it('baixa a ficha atual em JSON com 2 espaços', async () => {
    localStorage.setItem('arc_v1', legadoText)
    const spy = vi.spyOn(download, 'downloadChar').mockImplementation(() => {})
    renderApp()
    await userEvent.click(screen.getByRole('button', { name: /EXPORTAR/ }))
    expect(spy).toHaveBeenCalledWith(JSON.stringify(loadSheet(legadoText), null, 2))
  })
})

describe('SALVAR', () => {
  it('mostra [ SALVO ✓ ] por 2 s e volta para [ SALVAR ]', () => {
    vi.useFakeTimers()
    renderApp()
    const btn = screen.getByRole('button', { name: /SALVAR/ })
    expect(btn.textContent).toBe('[ SALVAR ]')
    fireEvent.click(btn)
    expect(btn.textContent).toBe('[ SALVO ✓ ]')
    expect(btn.classList.contains('saved')).toBe(true)
    act(() => vi.advanceTimersByTime(1999))
    expect(btn.textContent).toBe('[ SALVO ✓ ]')
    act(() => vi.advanceTimersByTime(1))
    expect(btn.textContent).toBe('[ SALVAR ]')
    expect(btn.classList.contains('saved')).toBe(false)
  })

  it('faz a gravação (sem duplicar quando nada mudou)', async () => {
    const { container } = renderApp()
    await act(async () => {
      await userEvent.upload(importInput(container), jsonFile(legadoText))
    })
    await waitFor(() => expect(localStorage.getItem('arc_v1')).not.toBeNull())
    const spy = vi.spyOn(Storage.prototype, 'setItem')
    await userEvent.click(screen.getByRole('button', { name: /SALVAR/ }))
    expect(spy).not.toHaveBeenCalled() // mesmo JSON já gravado (V3 lastJson)
    expect(localStorage.getItem('arc_v1')).toBe(JSON.stringify(loadSheet(legadoText)))
  })
})
