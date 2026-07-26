import type { LogEntry } from '../../engine/types'

export function LogFeed(props: { entries: LogEntry[] }) {
  return (
    <div class="panel">
      <h3>Ship's Log</h3>
      <div class="log-feed">
        {props.entries.slice(0, 12).map((e) => (
          <div class={`log-item ${e.tone ?? 'neutral'}`} >
            <span class="muted small">W{e.week}</span> {e.text}
          </div>
        ))}
      </div>
    </div>
  )
}
