import type { PendingChoice } from '../../engine/types'

export function ChoiceModal(props: {
  choice: PendingChoice
  onChoose: (id: string) => void
}) {
  return (
    <div class="modal-backdrop">
      <div class="modal" role="dialog" aria-modal="true">
        <h2 style={{ 'font-family': 'var(--font-display)', margin: 0 }}>{props.choice.title}</h2>
        <p class="muted" style={{ margin: 0, 'line-height': '1.45' }}>
          {props.choice.body}
        </p>
        <div class="stack">
          {props.choice.options.map((opt) => (
            <button class="btn btn-primary" onClick={() => props.onChoose(opt.id)}>
              {opt.label}
              {opt.hint ? <span class="muted"> — {opt.hint}</span> : null}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
