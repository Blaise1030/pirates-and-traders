import type { LegacyEntry } from '../../engine/types'
import { endingLabel } from '../../engine/GameEngine'

export function TitleScreen(props: {
  hasSave: boolean
  legacy: LegacyEntry[]
  onNew: () => void
  onContinue: () => void
  onLegacy: () => void
}) {
  return (
    <section class="screen">
      <div class="title-hero">
        <div class="brand">
          Pirates
          <span>& Traders</span>
        </div>
        <p class="lede">
          Sail the Caribbean as trader, pirate, or officer. There is no win — only the life you leave
          behind.
        </p>
      </div>
      <div class="stack">
        <button class="btn btn-primary" onClick={props.onNew}>
          New Captain
        </button>
        <button class="btn" disabled={!props.hasSave} onClick={props.onContinue}>
          Continue Voyage
        </button>
        <button class="btn btn-ghost" onClick={props.onLegacy}>
          Legacy Ledger ({props.legacy.length})
        </button>
      </div>
      <p class="muted small">Turn-based · Offline saves · Golden Age, 1715</p>
    </section>
  )
}

export function LegacyScreen(props: { legacy: LegacyEntry[]; onBack: () => void }) {
  return (
    <section class="screen">
      <h1 class="brand" style={{ 'font-size': '2rem', animation: 'none' }}>
        Legacy Ledger
      </h1>
      <p class="lede">Captains who went before. Memorials persist.</p>
      <div class="stack">
        {props.legacy.length === 0 ? (
          <div class="panel muted">No legends yet. Die gloriously — or poorly.</div>
        ) : (
          props.legacy.map((e) => (
            <div class="panel">
              <strong>{e.name}</strong>
              <div class="muted small">
                {endingLabel(e.ending)} · Age {e.age} · Fame {e.fame} · {e.gold}g · {e.yearDied}
              </div>
              <div class="small">{e.notable}</div>
            </div>
          ))
        )}
      </div>
      <button class="btn" onClick={props.onBack}>
        Back
      </button>
    </section>
  )
}
