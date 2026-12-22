// Único ponto que grava a ficha no aparelho (V3 :3803 persist). Antes de startPersist não grava
// nada: a tela ainda está em branco e sobrescreveria a ficha salva.
export const SAVE_KEY = 'arc_v1'

type PersistListener = (ok: boolean, json: string) => void
const listeners = new Set<PersistListener>()
let ready = false
let lastJson: string | null = null

// A nuvem (Task 6) se inscreve aqui; ok=false quando o localStorage recusou a gravação.
export function onPersist(cb: PersistListener): () => void {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

// `json` é a ficha recém-carregada: só edições a partir daqui contam como mudança (V3 :3797).
export function startPersist(json: string): void {
  ready = true
  lastJson = json
}

export function stopPersist(): void {
  ready = false
  lastJson = null
}

export function persist(json: string): void {
  if (!ready || json === lastJson) return
  lastJson = json
  let ok = true
  try {
    localStorage.setItem(SAVE_KEY, json)
  } catch {
    ok = false
  }
  // um ouvinte que falha não pode impedir os outros nem quebrar a edição
  listeners.forEach((cb) => {
    try {
      cb(ok, json)
    } catch (e) {
      console.error('Ouvinte de persist falhou:', e)
    }
  })
}
