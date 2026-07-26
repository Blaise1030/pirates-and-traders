import { DIRECTION_LABELS, portAt } from '../../content'
import type { GameEngine } from '../../engine/GameEngine'
import type { GameState } from '../../engine/types'
import { HexMap } from '../components/HexMap'
import { LogFeed } from '../components/LogFeed'

export function SeaScreen(props: { state: GameState; engine: GameEngine }) {
  const hex = () => (props.state.location as { hex: { q: number; r: number } }).hex
  const nearbyPort = () => portAt(hex().q, hex().r)

  return (
    <section class="screen" style={{ padding: '12px' }}>
      <div class="panel">
        <h2 style={{ margin: 0 }}>At Sea</h2>
        <p class="muted small" style={{ margin: '4px 0 0' }}>
          Hex {hex().q},{hex().r}
          {nearbyPort() ? ` · Off ${nearbyPort()!.name}` : ''}
        </p>
      </div>

      <HexMap player={hex()} />

      <div class="row" style={{ 'justify-content': 'space-between', 'align-items': 'start' }}>
        <div class="compass">
          <div />
          <button class="btn" onClick={() => props.engine.sail('nw')}>
            NW
          </button>
          <button class="btn" onClick={() => props.engine.sail('ne')}>
            NE
          </button>
          <button class="btn" onClick={() => props.engine.sail('w')}>
            W
          </button>
          <button class="btn btn-ghost" disabled>
            ✦
          </button>
          <button class="btn" onClick={() => props.engine.sail('e')}>
            E
          </button>
          <button class="btn" onClick={() => props.engine.sail('sw')}>
            SW
          </button>
          <button class="btn" onClick={() => props.engine.sail('se')}>
            SE
          </button>
          <div />
        </div>
        <div class="stack" style={{ flex: 1 }}>
          <button
            class="btn btn-primary"
            disabled={!nearbyPort()}
            onClick={() => props.engine.dock()}
          >
            Dock{nearbyPort() ? ` at ${nearbyPort()!.name}` : ''}
          </button>
          <button class="btn" onClick={() => props.engine.endWeekAtSea()}>
            End week (rest / drift)
          </button>
          <p class="muted small">
            Moves left: {props.state.ship.movementLeft}. {DIRECTION_LABELS.length} winds to choose.
          </p>
        </div>
      </div>

      <LogFeed entries={props.state.log} />
    </section>
  )
}
