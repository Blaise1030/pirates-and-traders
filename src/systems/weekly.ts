import { NATIONS } from '../content/nations'
import { traitModifiers } from '../content/traits'
import { applyEffects, pushLog } from '../engine/effects'
import type { Rng } from '../engine/rng'
import type { GameState, NationId } from '../engine/types'
import { weeklyMarketTick } from './economy'

export function advanceWeek(state: GameState, rng: Rng, reason: string): void {
  state.week += 1
  state.monthIndex = (state.monthIndex + 1) % 52
  if (state.monthIndex === 0) {
    state.year += 1
    state.captain.age += 1
    pushLog(state, `Another year — you turn ${state.captain.age}.`, 'story')
  }

  const mods = traitModifiers(state.captain.traitIds)
  const crew = Math.max(1, state.ship.crew)
  const foodDrain = Math.max(1, Math.round(crew * 0.35 * mods.supplyDrainMul))
  const waterDrain = Math.max(1, Math.round(crew * 0.4 * mods.supplyDrainMul))
  state.ship.food = Math.max(0, state.ship.food - foodDrain)
  state.ship.water = Math.max(0, state.ship.water - waterDrain)

  const wage = Math.max(1, Math.round(crew * 0.8 * mods.wageMul))
  if (state.gold >= wage) {
    state.gold -= wage
  } else {
    state.gold = 0
    state.morale -= 12
    pushLog(state, 'Wages go unpaid. The crew mutters.', 'bad')
  }

  let moraleDelta = mods.moraleDrift
  if (state.sharePlunder) moraleDelta += 2
  if (state.ship.food === 0 || state.ship.water === 0) moraleDelta -= 15
  if (state.location.kind === 'port') moraleDelta += 1
  if (reason === 'sail') state.weeksAtSea += 1
  else state.weeksAtSea = 0
  if (state.weeksAtSea > 6) moraleDelta -= 2

  state.morale = Math.max(0, Math.min(100, state.morale + moraleDelta))

  // Officers drift
  for (const officer of state.officers) {
    if (state.morale < 30) officer.loyalty -= rng.int(1, 4)
    else if (state.morale > 70) officer.loyalty = Math.min(100, officer.loyalty + 1)
  }

  weeklyMarketTick(state)
  maybeFlipWars(state, rng)
  checkCatastrophes(state, rng)

  state.ship.movementLeft = state.ship.movementMax
}

function maybeFlipWars(state: GameState, rng: Rng): void {
  if (!rng.chance(0.08)) return
  const a = rng.pick(NATIONS).id
  let b = rng.pick(NATIONS).id
  if (a === b) return
  const existing = state.wars.find(
    (w) => (w.a === a && w.b === b) || (w.a === b && w.b === a),
  )
  if (existing) {
    state.wars = state.wars.filter((w) => w !== existing)
    pushLog(state, `${label(a)} and ${label(b)} make uneasy peace.`, 'story')
  } else {
    state.wars.push({ a, b })
    pushLog(state, `War drums: ${label(a)} against ${label(b)}.`, 'story')
  }
}

function label(id: NationId): string {
  return NATIONS.find((n) => n.id === id)?.name ?? id
}

function checkCatastrophes(state: GameState, rng: Rng): void {
  if (state.captain.age >= 80) {
    applyEffects(state, [
      { op: 'end', kind: 'old_age' },
      { op: 'log', text: 'Age claims you in your cabin. The sea keeps your stories.', tone: 'story' },
    ])
    return
  }

  if (state.ship.food === 0 && state.ship.water === 0 && state.morale <= 10) {
    applyEffects(state, [
      { op: 'end', kind: 'starvation' },
      { op: 'log', text: 'Empty casks. Empty eyes. The voyage ends.', tone: 'bad' },
    ])
    return
  }

  if (state.morale <= 5) {
    const leadership = state.captain.skills.leadership + (state.sharePlunder ? 2 : 0)
    if (!rng.chance(0.25 + leadership * 0.05)) {
      applyEffects(state, [
        { op: 'end', kind: 'mutiny' },
        { op: 'log', text: 'Mutiny. The articles are torn and so are you.', tone: 'bad' },
      ])
      return
    }
    pushLog(state, 'You stare down a near-mutiny. Barely.', 'bad')
    state.morale = 15
  }

  // Betrayal
  const traitor = state.officers.find((o) => o.loyalty < 20)
  if (traitor && rng.chance(0.35)) {
    state.officers = state.officers.filter((o) => o.id !== traitor.id)
    state.gold = Math.max(0, state.gold - 40)
    state.morale -= 8
    pushLog(state, `${traitor.name} betrays you and vanishes with coin.`, 'bad')
  }
}
