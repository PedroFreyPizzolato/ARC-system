import { expect, it } from 'vitest'
import { viewerPath, viewerSheet } from './Viewer'

it('viewerPath só aceita SALA/pid', () => {
  expect(viewerPath('INTITULATIONS/player_1')).toBe('arc_campaign_sheets/INTITULATIONS/player_1')
  for (const bad of ['', 'SALA', 'SALA/', 'a/b/c', 'a/../b', 'SA.LA/p', 'SALA/p#1']) expect(viewerPath(bad)).toBeNull()
})

it('viewerSheet só mostra foto embutida na ficha', () => {
  const photo = (p: unknown) => viewerSheet(JSON.stringify({ name: 'Ana', photo: p })).photo
  expect(photo('data:image/webp;base64,AAAA')).toBe('data:image/webp;base64,AAAA')
  for (const bad of ['https://mal.example/x.png', '//mal.example/x.png', { a: 1 }, null]) expect(photo(bad)).toBe('')
})
