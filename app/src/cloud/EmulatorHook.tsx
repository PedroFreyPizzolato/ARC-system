import { useEffect, useRef } from 'react'
import { useSheet } from '../sheet/store'
import { useCloud } from './cloud'

// Só montado com VITE_EMULATORS=1: liga a ficha ao window.__arc que o e2e usa (ver firebase.ts).
export default function EmulatorHook() {
  const { s, update } = useSheet()
  const { ready } = useCloud()
  const cur = useRef(s)
  cur.current = s
  useEffect(() => {
    const api = window.__arc
    if (!api) return
    api.sheet = () => cur.current
    api.update = (patch) => update((d) => ({ ...d, ...patch }))
  }, [update])
  useEffect(() => {
    if (window.__arc) window.__arc.ready = ready
  }, [ready])
  return null
}
