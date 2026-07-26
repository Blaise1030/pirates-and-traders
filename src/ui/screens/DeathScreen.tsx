import { endingLabel } from '../../engine/GameEngine'
import type { GameState } from '../../engine/types'

export function DeathScreen(props: { state: GameState; onDone: () => void }) {
  const s = props.state
  return (
    <section class="screen">
      <div class="title-hero" style={{ 'min-height': '40dvh' }}>
        <div class="brand" style={{ 'font-size': '2.4rem' }}>
          The End
          <span>{endingLabel(s.ending!)}</span>
        </div>
        <p class="lede">
          {s.captain.name} · Age {s.captain.age} · Fame {s.captain.fame} · {s.gold}g · Week{' '}
          {s.week}, {s.year}
        </p>
      </div>
      <div class="panel">
        <p class="muted" style={{ margin: 0 }}>
          Your adventure ends. A legacy entry will be written to the ledger.
        </p>
      </div>
      <button class="btn btn-primary" onClick={props.onDone}>
        Record Legacy
      </button>
    </section>
  )
}
