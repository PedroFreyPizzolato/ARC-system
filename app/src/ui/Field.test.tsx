import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { coerceNum, NumField } from './Field'

describe('coerceNum', () => {
  it('`+texto || padrão`: vazio e 0 viram o padrão', () => {
    expect(coerceNum('', 10)).toBe(10)
    expect(coerceNum('0', 10)).toBe(10)
    expect(coerceNum('7', 10)).toBe(7)
    expect(coerceNum('-3', 10)).toBe(-3)
  })
  it('keepZero: 0 fica, só vazio vira o padrão', () => {
    expect(coerceNum('0', 100, true)).toBe(0)
    expect(coerceNum('', 100, true)).toBe(100)
    expect(coerceNum('42', 100, true)).toBe(42)
  })
})

function Host({ initial = 10, keepZero = false }: { initial?: number; keepZero?: boolean }) {
  const [v, setV] = useState(initial)
  return (
    <>
      <NumField aria-label="campo" value={v} fallback={10} keepZero={keepZero} onValue={setV} />
      <output data-testid="sheet">{v}</output>
    </>
  )
}

describe('NumField', () => {
  it('mostra o valor da ficha sem foco', () => {
    render(<Host initial={0} keepZero />)
    expect((screen.getByLabelText('campo') as HTMLInputElement).value).toBe('0')
  })

  it('com foco mostra o que foi digitado e grava o valor convertido; ao sair mostra o da ficha', async () => {
    render(<Host />)
    const input = screen.getByLabelText('campo') as HTMLInputElement
    await userEvent.clear(input)
    expect(input.value).toBe('') // continua vazio enquanto digita
    expect(screen.getByTestId('sheet').textContent).toBe('10') // mas a ficha já tem o padrão
    await userEvent.type(input, '25')
    expect(input.value).toBe('25')
    expect(screen.getByTestId('sheet').textContent).toBe('25')
    await userEvent.clear(input)
    await userEvent.tab()
    expect(input.value).toBe('10')
  })

  it('digitar não tira o foco nem troca o elemento', async () => {
    render(<Host />)
    const input = screen.getByLabelText('campo')
    await userEvent.click(input)
    await userEvent.keyboard('123')
    expect(document.activeElement).toBe(input)
    expect(screen.getByLabelText('campo')).toBe(input)
  })
})
