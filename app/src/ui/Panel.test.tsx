import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Panel, { PanelSection } from './Panel'

describe('Panel', () => {
  it('título com caret e corpo, como a V3 monta', () => {
    const { container } = render(
      <Panel title="STATUS" className="mt12">
        <p>conteúdo</p>
      </Panel>,
    )
    const panel = container.querySelector('.panel.mt12')!
    const title = panel.querySelector('.panel-title')!
    expect(title.className).toBe('panel-title pt-collapsible')
    expect(title.querySelector('.pt-caret')!.textContent).toBe('▾')
    expect(title.textContent).toBe('▾STATUS')
    expect(title.nextElementSibling!.className).toBe('panel-body')
    expect(title.nextElementSibling!.textContent).toBe('conteúdo')
  })

  it('clicar no título colapsa o título e o corpo; clicar de novo reabre', async () => {
    const { container } = render(<Panel title="X">dentro</Panel>)
    const title = container.querySelector('.panel-title')!
    const body = container.querySelector('.panel-body')!
    await userEvent.click(title)
    expect(title.classList.contains('collapsed')).toBe(true)
    expect(body.classList.contains('collapsed')).toBe(true)
    await userEvent.click(title)
    expect(title.classList.contains('collapsed')).toBe(false)
    expect(body.classList.contains('collapsed')).toBe(false)
  })

  it('painel com dois títulos colapsa cada seção sozinha', async () => {
    const { container } = render(
      <Panel>
        <PanelSection title="A">a</PanelSection>
        <PanelSection title="B">b</PanelSection>
      </Panel>,
    )
    const [ta, tb] = Array.from(container.querySelectorAll('.panel-title'))
    await userEvent.click(ta)
    expect(ta.classList.contains('collapsed')).toBe(true)
    expect(tb.classList.contains('collapsed')).toBe(false)
    expect(container.querySelectorAll('.panel-body.collapsed')).toHaveLength(1)
  })

  it('sem título não ganha título nem corpo', () => {
    const { container } = render(<Panel className="mb8">resumo</Panel>)
    expect(container.querySelector('.panel-title')).toBeNull()
    expect(container.querySelector('.panel-body')).toBeNull()
    expect(container.querySelector('.panel.mb8')!.textContent).toBe('resumo')
  })
})
