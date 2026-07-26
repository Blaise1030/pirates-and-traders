import { SHIP_BY_ID } from '../../content'
import type { GameEngine } from '../../engine/GameEngine'
import type { GameState } from '../../engine/types'

export function CombatScreen(props: { state: GameState; engine: GameEngine }) {
  const c = () => props.state.combat!
  const foeClass = () => SHIP_BY_ID[c().foeShipClassId]

  return (
    <section class="screen">
      <div class="panel">
        <h2 style={{ margin: 0 }}>Battle</h2>
        <p class="muted">
          {c().foeName} · {foeClass()?.name}
        </p>
        <div class="stack">
          <div>
            <div class="small muted">Enemy hull</div>
            <div class="bar danger">
              <i style={{ width: `${(c().foeHull / c().foeHullMax) * 100}%` }} />
            </div>
          </div>
          <div>
            <div class="small muted">Your hull</div>
            <div class="bar">
              <i
                style={{
                  width: `${(props.state.ship.hull / props.state.ship.hullMax) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div class="panel combat-log">
        {c().log.map((line) => (
          <div>{line}</div>
        ))}
      </div>

      <div class="stack">
        <button class="btn btn-primary" onClick={() => props.engine.combat('fire')}>
          Fire cannons
        </button>
        <button class="btn" onClick={() => props.engine.combat('board')}>
          Board
        </button>
        <button class="btn" onClick={() => props.engine.combat('flee')}>
          Flee
        </button>
        <button class="btn" onClick={() => props.engine.combat('parley')}>
          Parley / bribe
        </button>
        <button class="btn" onClick={() => props.engine.combat('special')}>
          Special shot (uses gunpowder)
        </button>
      </div>
    </section>
  )
}
