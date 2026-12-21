import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

const LABELS = ['FICHA', 'PERSONAGEM', 'TÍTULOS', 'CLASSES', 'ARSENAL', 'REGRAS', 'NOTAS']

describe('App', () => {
  it('mostra o cabeçalho e as 7 abas na ordem', () => {
    const { container } = render(<App />)
    expect(screen.getByText('ARC V3')).toBeTruthy()
    expect(screen.getByText('NOVO PERSONAGEM')).toBeTruthy()
    const buttons = Array.from(container.querySelectorAll('.tabs button'))
    expect(buttons.map((b) => b.textContent)).toEqual(LABELS)
    expect(buttons[0].classList.contains('active')).toBe(true)
  })

  it('clicar em TÍTULOS ativa o botão e o conteúdo #tab-titulos', async () => {
    const { container } = render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'TÍTULOS' }))
    expect(screen.getByRole('button', { name: 'TÍTULOS' }).classList.contains('active')).toBe(true)
    expect(container.querySelector('#tab-titulos')!.classList.contains('active')).toBe(true)
    expect(container.querySelector('#tab-ficha')!.classList.contains('active')).toBe(false)
    expect(screen.getByRole('button', { name: 'FICHA' }).classList.contains('active')).toBe(false)
  })
})
