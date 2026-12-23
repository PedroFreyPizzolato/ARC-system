import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { arcDialog } from './Dialog'

type Opts = Parameters<typeof arcDialog>[0]

// abre o diálogo e devolve a Promise, já com o React tendo desenhado
async function open(opts: Opts) {
  let p!: ReturnType<typeof arcDialog>
  await act(async () => {
    p = arcDialog(opts)
  })
  return { p }
}

const settled = (p: Promise<unknown>) => {
  let done = false
  void p.then(() => (done = true))
  return () => done
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('arcDialog', () => {
  it('OK sem input devolve true e remove o diálogo', async () => {
    const { p: p } = await open({ tag: '[ TESTE ]', title: 'Título', sub: 'Subtítulo' })
    expect(screen.getByRole('dialog', { name: 'Título' })).toBeTruthy()
    expect(document.querySelector('.fb-modal-tag')!.textContent).toBe('[ TESTE ]')
    expect(document.querySelector('.fb-modal-sub')!.textContent).toBe('Subtítulo')
    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'OK' }))
    })
    await expect(p).resolves.toBe(true)
    expect(document.querySelector('.arc-dlg')).toBeNull()
  })

  it('usa a tag padrão, o z-index 600 e as classes da V3', async () => {
    await open({ title: 'X' })
    const ov = document.querySelector('.fb-modal-ov.arc-dlg') as HTMLElement
    expect(ov.style.zIndex).toBe('600')
    expect(document.querySelector('.fb-modal-tag')!.textContent).toBe('[ ARC ]')
    expect(document.querySelector('.fb-modal-sub')).toBeNull()
    expect(document.querySelector('.fb-acts .sync-btn.arc-dlg-ok')!.classList.contains('red')).toBe(false)
  })

  it('danger deixa o OK vermelho', async () => {
    await open({ title: 'X', danger: true })
    expect(document.querySelector('.arc-dlg-ok')!.classList.contains('red')).toBe(true)
  })

  it('CANCELAR devolve false; cancel: null não mostra o botão', async () => {
    const { p: p } = await open({ title: 'X' })
    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'CANCELAR' }))
    })
    await expect(p).resolves.toBe(false)

    await open({ title: 'Y', cancel: null })
    expect(screen.queryByRole('button', { name: 'CANCELAR' })).toBeNull()
  })

  it('textos personalizados de OK e cancelar', async () => {
    await open({ title: 'X', ok: 'APAGAR', cancel: 'VOLTAR' })
    expect(screen.getByRole('button', { name: 'APAGAR' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'VOLTAR' })).toBeTruthy()
  })

  it('Esc devolve null', async () => {
    const { p: p } = await open({ title: 'X' })
    await act(async () => {
      await userEvent.keyboard('{Escape}')
    })
    await expect(p).resolves.toBeNull()
    expect(document.querySelector('.arc-dlg')).toBeNull()
  })

  it('mousedown no fundo devolve null; dentro da caixa não fecha', async () => {
    const { p: p } = await open({ title: 'X' })
    const done = settled(p)
    fireEvent.mouseDown(document.querySelector('.fb-modal')!)
    await act(async () => {})
    expect(done()).toBe(false)
    await act(async () => {
      fireEvent.mouseDown(document.querySelector('.fb-modal-ov')!)
    })
    await expect(p).resolves.toBeNull()
  })

  it('o foco volta para o elemento anterior ao fechar', async () => {
    const btn = document.createElement('button')
    document.body.appendChild(btn)
    btn.focus()
    const { p: p } = await open({ title: 'X' })
    expect(document.activeElement).not.toBe(btn)
    await act(async () => {
      await userEvent.keyboard('{Escape}')
    })
    await p
    expect(document.activeElement).toBe(btn)
  })

  it('com input: foca o campo, mostra rótulo, placeholder e valor inicial', async () => {
    await open({ title: 'X', input: { label: 'NOME', placeholder: 'Digite', value: 'Ana' } })
    const inp = document.querySelector('input') as HTMLInputElement
    expect(document.activeElement).toBe(inp)
    expect(inp.value).toBe('Ana')
    expect(inp.placeholder).toBe('Digite')
    expect(document.querySelector('.fb-lbl')!.textContent).toBe('NOME')
    expect(inp.maxLength).toBe(60)
  })

  it('com input: vazio mostra "Preencha este campo." e não fecha; digitar limpa o erro', async () => {
    const { p: p } = await open({ title: 'X', input: { label: 'NOME' } })
    const done = settled(p)
    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'OK' }))
    })
    expect(document.querySelector('.arc-dlg-err')!.textContent).toBe('Preencha este campo.')
    expect(done()).toBe(false)
    expect(document.activeElement).toBe(document.querySelector('input'))
    await act(async () => {
      await userEvent.keyboard('a')
    })
    expect(document.querySelector('.arc-dlg-err')!.textContent).toBe('')
  })

  it('com input: só espaços conta como vazio; texto devolve aparado (OK e Enter)', async () => {
    const { p: p } = await open({ title: 'X', input: { label: 'NOME' } })
    const done = settled(p)
    await act(async () => {
      await userEvent.keyboard('   {Enter}')
    })
    expect(done()).toBe(false)
    expect(document.querySelector('.arc-dlg-err')!.textContent).toBe('Preencha este campo.')
    await act(async () => {
      await userEvent.keyboard('  Maria  {Enter}')
    })
    await expect(p).resolves.toBe('Maria')

    const { p: p2 } = await open({ title: 'Y', input: { label: 'NOME', value: ' Zé ' } })
    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'OK' }))
    })
    await expect(p2).resolves.toBe('Zé')
  })

  it('Enter com o foco num botão não envia o formulário (só aciona o botão)', async () => {
    const { p: p } = await open({ title: 'X', input: { label: 'NOME', value: 'a' } })
    const done = settled(p)
    screen.getByRole('button', { name: 'CANCELAR' }).focus()
    await act(async () => {
      await userEvent.keyboard('{Enter}')
    })
    await expect(p).resolves.toBe(false)
    expect(done()).toBe(true)
  })

  it('Tab fica preso dentro da caixa', async () => {
    await open({ title: 'X', input: { label: 'NOME' } })
    const inp = document.querySelector('input') as HTMLInputElement
    const ok = screen.getByRole('button', { name: 'OK' })
    expect(document.activeElement).toBe(inp)
    ok.focus()
    await act(async () => {
      await userEvent.tab()
    })
    expect(document.activeElement).toBe(inp)
    await act(async () => {
      await userEvent.tab({ shift: true })
    })
    expect(document.activeElement).toBe(ok)
  })

  it('o texto vai como texto, nunca como HTML', async () => {
    await open({ title: '<img src=x onerror=alert(1)>', sub: 'a <b>b</b> & c' })
    expect(document.querySelector('.arc-dlg img')).toBeNull()
    expect(document.querySelector('.arc-dlg b')).toBeNull()
    expect(document.querySelector('.fb-modal-title')!.textContent).toBe('<img src=x onerror=alert(1)>')
    expect(document.querySelector('.fb-modal-sub')!.textContent).toBe('a <b>b</b> & c')
  })
})
