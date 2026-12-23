// V3 cloudDecide (:5509): função pura que escolhe o que fazer ao conciliar a ficha local com a da nuvem.
export interface CloudMeta {
  uid: string | null
  rev: number
  dirty: boolean
}
export type CloudAction = 'none' | 'push' | 'load' | 'ask' | 'askNew'

export function cloudDecide(
  uid: string,
  meta: CloudMeta | null,
  hasLocal: boolean,
  remoteRev: number,
): CloudAction {
  const mine = !!meta && meta.uid === uid
  const foreign = !!meta && !!meta.uid && !mine // a ficha local é de outra conta Google
  if (!remoteRev) return !hasLocal ? 'none' : foreign ? 'askNew' : 'push'
  if (!hasLocal) return 'load'
  if (mine && meta.rev === remoteRev) return meta.dirty ? 'push' : 'none'
  if ((mine || foreign) && !meta.dirty) return 'load'
  return 'ask'
}
