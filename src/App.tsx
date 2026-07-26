import { Show, createMemo, createSignal, onCleanup, onMount } from 'solid-js'
import { GameEngine } from './engine/GameEngine'
import { loadGame } from './engine/save'
import { ChoiceModal } from './ui/components/ChoiceModal'
import { Hud } from './ui/components/Hud'
import { CombatScreen } from './ui/screens/CombatScreen'
import { CreateCaptain } from './ui/screens/CreateCaptain'
import { DeathScreen } from './ui/screens/DeathScreen'
import { PortScreen } from './ui/screens/PortScreen'
import { SeaScreen } from './ui/screens/SeaScreen'
import { LegacyScreen, TitleScreen } from './ui/screens/TitleScreen'
import './styles/game.css'

type Screen = 'title' | 'create' | 'play' | 'legacy'

export default function App() {
  const engine = new GameEngine()
  const [tick, setTick] = createSignal(0)
  const [screen, setScreen] = createSignal<Screen>('title')
  const [hasSave, setHasSave] = createSignal(false)
  const [ready, setReady] = createSignal(false)

  const bump = () => setTick((n) => n + 1)
  const state = createMemo(() => {
    tick()
    return engine.getState()
  })
  const legacy = createMemo(() => {
    tick()
    return engine.getLegacy()
  })

  onMount(() => {
    const unsub = engine.subscribe(bump)
    onCleanup(unsub)
    void (async () => {
      await engine.init()
      const saved = await loadGame()
      setHasSave(!!saved && !saved.ending)
      setReady(true)
      if (engine.getState() && !engine.getState()?.ending) setScreen('play')
    })()
  })

  return (
    <div class="app-shell">
      <Show when={ready()} fallback={<section class="screen">Loading chart…</section>}>
        <Show when={screen() === 'title'}>
          <TitleScreen
            hasSave={hasSave()}
            legacy={legacy()}
            onNew={() => setScreen('create')}
            onContinue={() => {
              void engine.continueGame().then((ok) => {
                if (ok) setScreen('play')
              })
            }}
            onLegacy={() => setScreen('legacy')}
          />
        </Show>

        <Show when={screen() === 'create'}>
          <CreateCaptain
            onBack={() => setScreen('title')}
            onCreate={(input) => {
              engine.createCaptain(input)
              setHasSave(true)
              setScreen('play')
            }}
          />
        </Show>

        <Show when={screen() === 'legacy'}>
          <LegacyScreen legacy={legacy()} onBack={() => setScreen('title')} />
        </Show>

        <Show when={screen() === 'play' && state()}>
          <Show when={state()!.ending} fallback={
            <>
              <Hud state={state()!} />
              <Show when={state()!.combat}>
                <CombatScreen state={state()!} engine={engine} />
              </Show>
              <Show when={!state()!.combat && state()!.location.kind === 'port'}>
                <PortScreen state={state()!} engine={engine} />
              </Show>
              <Show when={!state()!.combat && state()!.location.kind === 'sea'}>
                <SeaScreen state={state()!} engine={engine} />
              </Show>
              <Show when={state()!.pendingChoice}>
                <ChoiceModal
                  choice={state()!.pendingChoice!}
                  onChoose={(id) => engine.resolveChoice(id)}
                />
              </Show>
            </>
          }>
            <DeathScreen
              state={state()!}
              onDone={() => {
                void engine.acknowledgeDeath().then(() => {
                  setHasSave(false)
                  setScreen('legacy')
                })
              }}
            />
          </Show>
        </Show>
      </Show>
    </div>
  )
}
