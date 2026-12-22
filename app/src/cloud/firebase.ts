import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInWithCredential, type Auth } from 'firebase/auth'
import {
  connectDatabaseEmulator,
  get,
  getDatabase,
  goOffline,
  goOnline,
  ref,
  set,
  type Database,
} from 'firebase/database'
import type { Sheet } from '../sheet/types'

// V3 FB_CFG (:5674). Mesmo projeto e mesmo banco da V3.
export const FB_CFG = {
  apiKey: 'AIzaSyBczjpKaMPwxwnEZ74SbU4VHMZcs65wA84',
  authDomain: 'intitulations.firebaseapp.com',
  databaseURL: 'https://intitulations-default-rtdb.firebaseio.com',
  projectId: 'intitulations',
}

export const EMULATORS = import.meta.env.VITE_EMULATORS === '1'

// Só existe com VITE_EMULATORS=1 (build de teste): o e2e lê e edita a ficha por aqui, porque as abas
// ainda não têm campos. Nunca vai para o build normal.
export interface ArcTestApi {
  ready: boolean
  sheet(): Sheet
  update(patch: Partial<Sheet>): void
  signIn(sub: string): Promise<void>
  uid(): string | null
  goOffline(): void
  goOnline(): void
  dbGet(path: string): Promise<unknown>
  dbSet(path: string, value: unknown): Promise<void>
}
declare global {
  interface Window {
    __arc?: ArcTestApi
  }
}

let inst: { auth: Auth; db: Database } | null = null

export function initFirebase(): { auth: Auth; db: Database } {
  if (inst) return inst
  const app = initializeApp(FB_CFG)
  const auth = getAuth(app)
  const db = getDatabase(app)
  if (EMULATORS) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectDatabaseEmulator(db, '127.0.0.1', 9000)
    window.__arc = {
      ready: false,
      sheet: () => {
        throw new Error('ficha ainda não montada')
      },
      update: () => {
        throw new Error('ficha ainda não montada')
      },
      signIn: async (sub) => {
        const cred = GoogleAuthProvider.credential(
          JSON.stringify({ sub, email: sub + '@example.com', email_verified: true }),
        )
        await signInWithCredential(auth, cred)
      },
      uid: () => auth.currentUser?.uid ?? null,
      goOffline: () => goOffline(db),
      goOnline: () => goOnline(db),
      dbGet: async (path) => (await get(ref(db, path))).val(),
      dbSet: (path, value) => set(ref(db, path), value),
    }
  }
  inst = { auth, db }
  return inst
}
