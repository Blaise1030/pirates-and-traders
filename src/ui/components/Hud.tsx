import type { GameState } from '../../engine/types'
import { dateLabel } from '../../engine/GameEngine'
import { cargoUsed } from '../../engine/effects'

export function Hud(props: { state: GameState }) {
  const s = props.state
  const cargo = cargoUsed(s.ship.cargo)
  return (
    <header class="hud">
      <div class="hud-item">
        <span class="k">Gold</span>
        <span class="v">{s.gold}</span>
      </div>
      <div class="hud-item">
        <span class="k">Fame</span>
        <span class="v">{s.captain.fame}</span>
      </div>
      <div class="hud-item">
        <span class="k">Morale</span>
        <span class="v">{s.morale}</span>
      </div>
      <div class="hud-item">
        <span class="k">Hull</span>
        <span class="v">
          {s.ship.hull}/{s.ship.hullMax}
        </span>
      </div>
      <div class="hud-item">
        <span class="k">Food/Water</span>
        <span class="v">
          {s.ship.food}/{s.ship.water}
        </span>
      </div>
      <div class="hud-item">
        <span class="k">Cargo</span>
        <span class="v">
          {cargo}/{s.ship.cargoMax}
        </span>
      </div>
      <div class="hud-item">
        <span class="k">Move</span>
        <span class="v">
          {s.ship.movementLeft}/{s.ship.movementMax}
        </span>
      </div>
      <div class="hud-item">
        <span class="k">Date</span>
        <span class="v">{dateLabel(s)}</span>
      </div>
    </header>
  )
}
