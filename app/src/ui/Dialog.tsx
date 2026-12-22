import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'

// Modal do ARC no lugar de alert/prompt/confirm (V3 :5208, mesmo visual do modal do Firebase).
// Devolve uma Promise: o texto digitado (com input), true (OK sem input), false (botão cancelar),
// ou null (Esc, clique fora). Chamável de fora do React: monta uma raiz própria no body e a desmonta ao fechar.
export interface ArcDialogOptions {
  tag?: string
  title: string
  sub?: string
  input?: { label: string; placeholder?: string; value?: string } | null
  ok?: string
  cancel?: string | null
  danger?: boolean
}
type Result = boolean | string | null

function DialogView({
  tag = '[ ARC ]',
  title,
  sub = '',
  input = null,
  ok = 'OK',
  cancel = 'CANCELAR',
  danger = false,
  onClose,
}: ArcDialogOptions & { onClose: (v: Result) => void }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const inpRef = useRef<HTMLInputElement>(null)
  const okRef = useRef<HTMLButtonElement>(null)
  const [value, setValue] = useState(input?.value || '')
  const [err, setErr] = useState('')
  // o listener de teclado é global e criado uma vez: lê sempre a versão mais recente do submit
  const submitRef = useRef(() => {})

  useLayoutEffect(() => {
    ;(inpRef.current || okRef.current)!.focus()
  }, [])

  submitRef.current = () => {
    if (!input) return onClose(true)
    const v = value.trim()
    if (!v) {
      setErr('Preencha este campo.')
      inpRef.current!.focus()
      return
    }
    onClose(v)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose(null)
      } else if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') {
        e.preventDefault()
        submitRef.current()
      } else if (e.key === 'Tab') {
        // mantém o foco dentro da modal
        const f = boxRef.current!.querySelectorAll<HTMLElement>('input,button')
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    addEventListener('keydown', onKey, true)
    return () => removeEventListener('keydown', onKey, true)
  }, [onClose])

  return (
    <div
      className="fb-modal-ov arc-dlg"
      style={{ zIndex: 600 }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose(null)
      }}
    >
      <div className="fb-modal" role="dialog" aria-modal="true" aria-label={title} ref={boxRef}>
        <div className="fb-modal-tag">{tag}</div>
        <div className="fb-modal-title">{title}</div>
        {sub && (
          <div className="fb-modal-sub" style={{ whiteSpace: 'pre-line' }}>
            {sub}
          </div>
        )}
        {input && (
          <div className="fb-field">
            <span className="fb-lbl">{input.label}</span>
            <input
              className="fb-inp"
              maxLength={60}
              placeholder={input.placeholder || ''}
              value={value}
              ref={inpRef}
              onChange={(e) => {
                setValue(e.target.value)
                setErr('')
              }}
            />
            <span className="arc-dlg-err">{err}</span>
          </div>
        )}
        <div className="fb-acts">
          {cancel && (
            <button
              className="sync-btn arc-dlg-cancel"
              style={{ borderColor: 'rgba(255,255,255,.18)', color: 'rgba(255,255,255,.4)' }}
              onClick={() => onClose(false)}
            >
              {cancel}
            </button>
          )}
          <button
            className={'sync-btn arc-dlg-ok' + (danger ? ' red' : '')}
            ref={okRef}
            onClick={() => submitRef.current()}
          >
            {ok}
          </button>
        </div>
      </div>
    </div>
  )
}

export function arcDialog(opts: ArcDialogOptions): Promise<Result> {
  return new Promise((resolve) => {
    const prev = document.activeElement as HTMLElement | null
    const host = document.createElement('div')
    document.body.appendChild(host)
    const root = createRoot(host)
    let closed = false
    const close = (v: Result) => {
      if (closed) return
      closed = true
      root.unmount()
      host.remove()
      prev?.focus?.()
      resolve(v)
    }
    root.render(<DialogView {...opts} onClose={close} />)
  })
}
