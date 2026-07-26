import { For, Show, createSignal } from 'solid-js'
import { GOODS, NATION_BY_ID, PORT_BY_ID, TRAIT_BY_ID } from '../../content'
import type { GameEngine } from '../../engine/GameEngine'
import type { GameState } from '../../engine/types'
import { HexMap } from '../components/HexMap'
import { LogFeed } from '../components/LogFeed'

type Tab = 'market' | 'shipyard' | 'tavern' | 'governor' | 'church' | 'crew' | 'quests' | 'captain'

export function PortScreen(props: { state: GameState; engine: GameEngine }) {
  const [tab, setTab] = createSignal<Tab>('market')
  const port = () => PORT_BY_ID[(props.state.location as { portId: string }).portId]!

  return (
    <section class="screen" style={{ padding: '12px' }}>
      <div class="panel">
        <h2 style={{ margin: 0 }}>{port().name}</h2>
        <p class="muted small" style={{ margin: '4px 0 0' }}>
          {NATION_BY_ID[port().nation].adjective} port
          {port().hasBlackMarket ? ' · Black market' : ''}
        </p>
      </div>

      <HexMap
        player={{ q: port().q, r: port().r }}
        portId={port().id}
      />

      <div class="tabs">
        {(
          [
            ['market', 'Market'],
            ['shipyard', 'Shipyard'],
            ['tavern', 'Tavern'],
            ['governor', 'Governor'],
            ['church', 'Church'],
            ['crew', 'Crew'],
            ['quests', 'Quests'],
            ['captain', 'Captain'],
          ] as const
        ).map(([id, label]) => (
          <button class={`tab ${tab() === id ? 'active' : ''}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      <Show when={tab() === 'market'}>
        <div class="panel">
          <div class="market-row muted small" style={{ 'font-weight': 700 }}>
            <span>Good</span>
            <span>Buy</span>
            <span>Sell</span>
            <span />
            <span />
          </div>
          <For each={GOODS}>
            {(g) => {
              const stock = () => props.state.portStocks[port().id]?.[g.id] ?? 0
              const have = () => props.state.ship.cargo[g.id] ?? 0
              return (
                <div class="market-row">
                  <span>
                    {g.name}
                    {g.contraband ? ' *' : ''}
                    <div class="muted small">
                      stock {stock()} · hold {have()}
                    </div>
                  </span>
                  <span>{props.engine.priceAt(g.id, 'buy')}g</span>
                  <span>{props.engine.priceAt(g.id, 'sell')}g</span>
                  <button class="btn" style={{ padding: '6px 10px' }} onClick={() => props.engine.buy(g.id, 1)}>
                    Buy
                  </button>
                  <button class="btn" style={{ padding: '6px 10px' }} onClick={() => props.engine.sell(g.id, 1)}>
                    Sell
                  </button>
                </div>
              )
            }}
          </For>
        </div>
      </Show>

      <Show when={tab() === 'shipyard'}>
        <div class="panel stack">
          <p class="muted small">
            Hull {props.state.ship.hull}/{props.state.ship.hullMax} · Repairs cost weeks.
          </p>
          <button class="btn" onClick={() => props.engine.repair(1)}>
            Repair (1 week)
          </button>
          <button class="btn" onClick={() => props.engine.buySupplies(20, 20)}>
            Buy supplies (+20 food/water)
          </button>
        </div>
      </Show>

      <Show when={tab() === 'tavern'}>
        <div class="panel stack">
          <p class="muted small">Rumour, hirelings, and wet courage.</p>
          <button class="btn" onClick={() => props.engine.hireOfficer()}>
            Hire officer (40g)
          </button>
          <button class="btn" onClick={() => props.engine.waitInPort()}>
            Spend a week carousing
          </button>
          <label class="row" style={{ 'align-items': 'center' }}>
            <input
              type="checkbox"
              checked={props.state.sharePlunder}
              onChange={(e) => props.engine.setSharePlunder(e.currentTarget.checked)}
            />
            Share of plunder (morale boost)
          </label>
        </div>
      </Show>

      <Show when={tab() === 'governor'}>
        <div class="panel stack">
          <p class="muted small">
            Reputation here:{' '}
            {props.state.captain.reputation[port().nation]} · Notoriety{' '}
            {props.state.captain.notoriety}
          </p>
          <button class="btn" onClick={() => props.engine.openQuestInteract()}>
            Ask about work / advance quest
          </button>
          <button class="btn" onClick={() => props.engine.waitInPort()}>
            Wait on audience (1 week)
          </button>
        </div>
      </Show>

      <Show when={tab() === 'church'}>
        <div class="panel stack">
          <p class="muted small">Pardons and intercession — for a price.</p>
          <button class="btn" onClick={() => props.engine.seekPardon()}>
            Seek pardon
          </button>
        </div>
      </Show>

      <Show when={tab() === 'crew'}>
        <div class="panel stack">
          <p class="muted small">
            Crew {props.state.ship.crew}/{props.state.ship.crewMax}
          </p>
          <button class="btn" onClick={() => props.engine.recruit(5)}>
            Recruit 5 sailors
          </button>
          <For each={props.state.officers}>
            {(o) => (
              <div class="pill">
                {o.name} · {o.role} · loyalty {o.loyalty}
              </div>
            )}
          </For>
        </div>
      </Show>

      <Show when={tab() === 'quests'}>
        <div class="panel stack">
          <Show
            when={props.state.activeQuests.length}
            fallback={<p class="muted">No active quests. Ask the governor or wait for offers.</p>}
          >
            <For each={props.state.activeQuests}>
              {(q) => <div class="pill">{q.questId} · step {q.step}</div>}
            </For>
          </Show>
          <p class="muted small">
            Completed: {props.state.completedQuestIds.join(', ') || 'none'}
          </p>
          <button class="btn btn-primary" onClick={() => props.engine.openQuestInteract()}>
            Advance / seek quest
          </button>
        </div>
      </Show>

      <Show when={tab() === 'captain'}>
        <div class="panel stack">
          <strong>
            {props.state.captain.name}, {props.state.captain.age}
          </strong>
          <div class="row">
            <For each={props.state.captain.traitIds}>
              {(id) => <span class="pill trait">{TRAIT_BY_ID[id]?.name ?? id}</span>}
            </For>
          </div>
          <div class="small muted">
            Nav {props.state.captain.skills.navigation} · Gun {props.state.captain.skills.gunnery} ·
            Board {props.state.captain.skills.boarding} · Commerce {props.state.captain.skills.commerce}{' '}
            · Dipl {props.state.captain.skills.diplomacy} · Lead{' '}
            {props.state.captain.skills.leadership}
          </div>
          <button class="btn" onClick={() => void props.engine.save()}>
            Manual save
          </button>
        </div>
      </Show>

      <button class="btn btn-primary" onClick={() => props.engine.setSail()}>
        Set Sail
      </button>

      <LogFeed entries={props.state.log} />
    </section>
  )
}
