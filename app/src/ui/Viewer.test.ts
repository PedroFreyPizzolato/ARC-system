import { expect, it } from 'vitest'
import { viewerPath } from './Viewer'

it('viewerPath só aceita SALA/pid', () => {
  expect(viewerPath('INTITULATIONS/player_1')).toBe('arc_campaign_sheets/INTITULATIONS/player_1')
  for (const bad of ['', 'SALA', 'SALA/', 'a/b/c', 'a/../b', 'SA.LA/p', 'SALA/p#1']) expect(viewerPath(bad)).toBeNull()
})
