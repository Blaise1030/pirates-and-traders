import { createSignal, For } from 'solid-js'
import { BACKGROUNDS, TRAIT_BY_ID } from '../../content'
import type { AppearanceId, CreateCaptainInput, Gender } from '../../engine/types'

export function CreateCaptain(props: {
  onCreate: (input: CreateCaptainInput) => void
  onBack: () => void
}) {
  const [name, setName] = createSignal('Eliza Drake')
  const [gender, setGender] = createSignal<Gender>('female')
  const [appearance, setAppearance] = createSignal<AppearanceId>('dashing')
  const [backgroundId, setBackgroundId] = createSignal(BACKGROUNDS[0]!.id)

  const selected = () => BACKGROUNDS.find((b) => b.id === backgroundId())!

  return (
    <section class="screen">
      <h1 class="brand" style={{ 'font-size': '2rem', animation: 'none' }}>
        Create Captain
      </h1>
      <p class="lede">Backgrounds are soft starts — not locks. Traits will grow with you.</p>

      <div class="stack">
        <div class="field">
          <label for="name">Name</label>
          <input id="name" value={name()} onInput={(e) => setName(e.currentTarget.value)} />
        </div>
        <div class="row">
          <div class="field" style={{ flex: 1 }}>
            <label for="gender">Gender</label>
            <select
              id="gender"
              value={gender()}
              onChange={(e) => setGender(e.currentTarget.value as Gender)}
            >
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div class="field" style={{ flex: 1 }}>
            <label for="look">Appearance</label>
            <select
              id="look"
              value={appearance()}
              onChange={(e) => setAppearance(e.currentTarget.value as AppearanceId)}
            >
              <option value="dashing">Dashing</option>
              <option value="weathered">Weathered</option>
              <option value="scholarly">Scholarly</option>
              <option value="fierce">Fierce</option>
            </select>
          </div>
        </div>

        <div class="panel">
          <h3>Background</h3>
          <div class="stack">
            <For each={BACKGROUNDS}>
              {(bg) => (
                <button
                  class={`btn ${backgroundId() === bg.id ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setBackgroundId(bg.id)}
                  style={{ 'text-align': 'left' }}
                >
                  <strong>{bg.name}</strong>
                  <div class="small muted">{bg.blurb}</div>
                </button>
              )}
            </For>
          </div>
        </div>

        <div class="panel">
          <h3>{selected().name}</h3>
          <p class="muted small">
            Age {selected().startingAge} · {selected().startingGold}g · Ship:{' '}
            {selected().shipName}
          </p>
          <div class="row">
            <For each={selected().traitIds}>
              {(id) => <span class="pill trait">{TRAIT_BY_ID[id]?.name ?? id}</span>}
            </For>
          </div>
        </div>
      </div>

      <div class="row">
        <button class="btn btn-ghost" onClick={props.onBack}>
          Back
        </button>
        <button
          class="btn btn-primary"
          style={{ flex: 1 }}
          onClick={() =>
            props.onCreate({
              name: name(),
              gender: gender(),
              appearance: appearance(),
              backgroundId: backgroundId(),
            })
          }
        >
          Set Sail
        </button>
      </div>
    </section>
  )
}
