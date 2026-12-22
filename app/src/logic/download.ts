// V3 :3943. Baixa o JSON como arc_{nome}.json.
export function downloadChar(json: string, suffix?: string): void {
  let name = 'personagem'
  try {
    name = JSON.parse(json).name || name
  } catch {
    /* JSON inválido: fica o nome padrão */
  }
  name = name.replace(/\s+/g, '_').toLowerCase() + (suffix ? '_' + suffix : '')
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `arc_${name}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
