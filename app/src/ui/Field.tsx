import { useState, type InputHTMLAttributes } from 'react'

// V3 collectState (:3845): o campo numérico guarda `+valor || padrão` a cada tecla, mas continua mostrando
// o que a pessoa digitou. `keepZero` é para os campos em que 0 vale (sanCur, ações e fala): só campo vazio
// ou inválido vira o padrão (diferença nº 4).
export function coerceNum(text: string, fallback: number, keepZero = false): number {
  if (keepZero) return text === '' || Number.isNaN(+text) ? fallback : +text
  return +text || fallback
}

type Native = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'defaultValue'>

interface NumFieldProps extends Native {
  value: number
  onValue: (n: number) => void
  fallback?: number
  keepZero?: boolean
}

// Enquanto o campo tem foco ele mostra o texto cru (“-”, “1.”, vazio) e grava o valor já convertido na
// ficha; ao sair do foco volta a mostrar o valor da ficha. É isso que mantém o foco e o cursor ao digitar,
// porque o valor da ficha nunca sobrescreve o que está sendo digitado.
export function NumField({ value, onValue, fallback = 0, keepZero = false, onFocus, onBlur, ...rest }: NumFieldProps) {
  const [raw, setRaw] = useState<string | null>(null) // null: sem foco
  return (
    <input
      {...rest}
      type="number"
      value={raw ?? String(value)}
      onFocus={(e) => {
        setRaw(String(value))
        onFocus?.(e)
      }}
      onChange={(e) => {
        setRaw(e.target.value)
        onValue(coerceNum(e.target.value, fallback, keepZero))
      }}
      onBlur={(e) => {
        setRaw(null)
        onBlur?.(e)
      }}
    />
  )
}
