import { For, createMemo } from 'solid-js'
import { hexToPoint } from 'honeycomb-grid'
import {
  HEX_SIZE,
  MAP_HEIGHT,
  MAP_WIDTH,
  PORTS,
  Tile,
  createMapGrid,
  terrainAt,
} from '../../content'
import type { Axial } from '../../engine/types'

export function HexMap(props: { player?: Axial; portId?: string }) {
  const grid = createMemo(() => createMapGrid())
  const tiles = createMemo(() => [...grid()])

  const width = MAP_WIDTH * HEX_SIZE * 1.6
  const height = MAP_HEIGHT * HEX_SIZE * 1.35

  const playerPoint = createMemo(() => {
    if (!props.player) return null
    return hexToPoint(new Tile({ q: props.player.q, r: props.player.r }))
  })

  return (
    <div class="map-wrap">
      <svg class="map-svg" viewBox={`-20 -20 ${width} ${height}`} role="img" aria-label="Caribbean hex map">
        <For each={tiles()}>
          {(hex) => {
            const t = terrainAt(hex.q, hex.r)
            const cls =
              t === 'land' ? 'hex-land' : t === 'coast' ? 'hex-coast' : t === 'shoal' ? 'hex-shoal' : 'hex-sea'
            return <polygon class={cls} points={hex.corners.map((c) => `${c.x},${c.y}`).join(' ')} />
          }}
        </For>
        <For each={PORTS}>
          {(port) => {
            const p = hexToPoint(new Tile({ q: port.q, r: port.r }))
            const active = props.portId === port.id
            return (
              <g>
                <circle class="port-dot" cx={p.x} cy={p.y} r={active ? 5 : 3.5} />
                <text class="port-label" x={p.x + 6} y={p.y + 3}>
                  {port.name}
                </text>
              </g>
            )
          }}
        </For>
        {playerPoint() ? (
          <circle class="hex-player" cx={playerPoint()!.x} cy={playerPoint()!.y} r={6} />
        ) : null}
      </svg>
    </div>
  )
}
