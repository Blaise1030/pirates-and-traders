import type { NationId } from '../engine/types'

export interface NationDef {
  id: NationId
  name: string
  adjective: string
  color: string
}

export const NATIONS: NationDef[] = [
  { id: 'spain', name: 'Spain', adjective: 'Spanish', color: '#c9a227' },
  { id: 'britain', name: 'Britain', adjective: 'British', color: '#b33a3a' },
  { id: 'france', name: 'France', adjective: 'French', color: '#3a6fb3' },
  { id: 'netherlands', name: 'Netherlands', adjective: 'Dutch', color: '#d9822b' },
]

export const NATION_BY_ID = Object.fromEntries(NATIONS.map((n) => [n.id, n])) as Record<
  NationId,
  NationDef
>
