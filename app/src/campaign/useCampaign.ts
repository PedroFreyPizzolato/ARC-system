import { ref, set } from 'firebase/database'
import { useEffect, useRef, useState } from 'react'
import { initFirebase } from '../cloud/firebase'
import { useSheet } from '../sheet/store'
import type { Sheet } from '../sheet/types'
import { createCampaign, OFFLINE_VIEW, type Campaign, type CampaignDeps, type SyncView } from './campaign'

export interface CampaignApi {
  view: SyncView
  connect: Campaign['connect']
  disconnect(): void
  saveConfig(): void
  pushOnSave(): void
}

const realSender: CampaignDeps['getSender'] = () => {
  const { db } = initFirebase()
  return (path, value) => set(ref(db, path), value)
}

// `getSender` só existe para os testes trocarem o banco por um falso.
export function useCampaign(getSender: CampaignDeps['getSender'] = realSender): CampaignApi {
  const { update } = useSheet()
  const [view, setView] = useState<SyncView>(OFFLINE_VIEW)
  const ctl = useRef<Campaign | null>(null)
  const senderRef = useRef(getSender)
  senderRef.current = getSender

  useEffect(() => {
    // update() entrega a ficha de agora; devolver a mesma não grava nem renderiza
    const getSheet = (): Sheet => {
      let live: Sheet | undefined
      update((d) => (live = d))
      return live!
    }
    const c = createCampaign({ getSender: () => senderRef.current(), getSheet, onChange: setView })
    ctl.current = c
    c.autoConnect()
    return () => {
      c.dispose() // para o intervalo; no StrictMode a segunda montagem cria outro controlador
      ctl.current = null
    }
  }, [update])

  return {
    view,
    connect: (room, name) => ctl.current?.connect(room, name) ?? null,
    disconnect: () => ctl.current?.disconnect(),
    saveConfig: () => ctl.current?.saveConfig(),
    pushOnSave: () => ctl.current?.pushOnSave(),
  }
}
