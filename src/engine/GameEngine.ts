import { BACKGROUND_BY_ID } from '../content/backgrounds'
import { EVENT_BY_ID, EVENTS } from '../content/events'
import { GOODS } from '../content/goods'
import { DIRECTION_LABELS, isPassable, portAt, Tile } from '../content/map'
import { PORT_BY_ID } from '../content/ports'
import { QUEST_BY_ID, QUESTS } from '../content/quests'
import { SHIP_BY_ID } from '../content/ships'
import { TRAIT_BY_ID } from '../content/traits'
import { combatAction, resolvePrize, startEncounter } from '../systems/combat'
import {
  applyTradePressure,
  canFitCargo,
  ensurePortStock,
  goodPrice,
} from '../systems/economy'
import { advanceWeek } from '../systems/weekly'
import { checkCondition } from './conditions'
import { applyEffects, cargoUsed, pushLog } from './effects'
import { Rng } from './rng'
import { appendLegacy, clearSave, loadGame, loadLegacy, saveGame } from './save'
import type {
  CreateCaptainInput,
  EndingKind,
  GameState,
  LegacyEntry,
  NationId,
  Officer,
} from './types'
import { neighborOf } from 'honeycomb-grid'

type Listener = () => void

const OFFICER_NAMES = [
  'Anne Rowe',
  'Diego Salcedo',
  'Molly Finch',
  'Pieter Vos',
  'Jean Marchand',
  'Tom Black',
  'Isabel Cruz',
]

const OFFICER_ROLES = ['Bosun', 'Gunner', 'Quartermaster', 'Navigator', 'Surgeon', 'Cook']

export class GameEngine {
  private state: GameState | null = null
  private rng: Rng | null = null
  private listeners = new Set<Listener>()
  private legacy: LegacyEntry[] = []
  private autosaveTimer: ReturnType<typeof setTimeout> | null = null

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private emit(): void {
    for (const fn of this.listeners) fn()
    this.queueAutosave()
  }

  private queueAutosave(): void {
    if (!this.state || this.state.ending) return
    if (this.autosaveTimer) clearTimeout(this.autosaveTimer)
    this.autosaveTimer = setTimeout(() => {
      void this.save()
    }, 400)
  }

  getState(): GameState | null {
    return this.state
  }

  getLegacy(): LegacyEntry[] {
    return this.legacy
  }

  async init(): Promise<void> {
    this.legacy = await loadLegacy()
    const saved = await loadGame()
    if (saved && !saved.ending) {
      this.state = saved
      this.rng = new Rng(saved.seed + `:w${saved.week}`)
    }
    this.emit()
  }

  async save(): Promise<void> {
    if (!this.state) return
    await saveGame(this.state)
  }

  async continueGame(): Promise<boolean> {
    const saved = await loadGame()
    if (!saved || saved.ending) return false
    this.state = saved
    this.rng = new Rng(saved.seed + `:w${saved.week}`)
    this.emit()
    return true
  }

  createCaptain(input: CreateCaptainInput): void {
    const bg = BACKGROUND_BY_ID[input.backgroundId]
    if (!bg) throw new Error('Unknown background')
    const ship = SHIP_BY_ID[bg.shipClassId]
    if (!ship) throw new Error('Unknown ship')

    const seed = input.seed ?? `pot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    this.rng = new Rng(seed)

    const reputation = {
      spain: 0,
      britain: 0,
      france: 0,
      netherlands: 0,
      ...bg.reputationBias,
    } as Record<NationId, number>

    const state: GameState = {
      version: 1,
      seed,
      week: 1,
      year: 1715,
      monthIndex: 0,
      gold: bg.startingGold,
      morale: 70,
      sharePlunder: bg.id === 'pirate',
      captain: {
        name: input.name.trim() || 'Captain',
        gender: input.gender,
        appearance: input.appearance,
        backgroundId: bg.id,
        age: bg.startingAge,
        skills: { ...bg.skills },
        traitIds: [...bg.traitIds],
        fame: bg.fame ?? 0,
        notoriety: bg.notoriety ?? 0,
        reputation,
      },
      ship: {
        classId: ship.id,
        name: bg.shipName,
        hull: ship.hull,
        hullMax: ship.hull,
        crew: Math.min(bg.crew, ship.crewMax),
        crewMax: ship.crewMax,
        cargo: { ...(bg.cargo ?? {}) },
        cargoMax: ship.cargo,
        cannons: ship.cannons,
        food: bg.food,
        water: bg.water,
        movementMax: ship.movement,
        movementLeft: ship.movement,
      },
      officers: [],
      location: { kind: 'port', portId: bg.startPortId },
      activeQuests: [],
      completedQuestIds: [],
      flags: {},
      portStocks: {},
      marketShocks: [],
      wars: [{ a: 'spain', b: 'britain' }],
      log: [],
      pendingChoice: null,
      combat: null,
      ending: null,
      weeksAtSea: 0,
      rumoursHeard: [],
    }

    ensurePortStock(state, bg.startPortId)
    pushLog(
      state,
      `${state.captain.name} begins in ${PORT_BY_ID[bg.startPortId]?.name ?? 'port'} aboard the ${state.ship.name}.`,
      'story',
    )
    pushLog(state, 'There is no victory — only the life you carve.', 'story')

    this.state = state
    this.offerQuests()
    void clearSave().then(() => this.save())
    this.emit()
  }

  setSharePlunder(on: boolean): void {
    if (!this.state || this.blocked()) return
    this.state.sharePlunder = on
    pushLog(this.state, on ? 'Crew will take a share of plunder.' : 'Fixed wages only.', 'neutral')
    this.emit()
  }

  sail(directionId: string): void {
    const state = this.requireState()
    if (this.blocked()) return
    if (state.location.kind === 'port') {
      pushLog(state, 'Set sail first.', 'neutral')
      this.emit()
      return
    }
    if (state.ship.movementLeft <= 0) {
      pushLog(state, 'No movement left this week — end the week or wait.', 'bad')
      this.emit()
      return
    }

    const dir = DIRECTION_LABELS.find((d) => d.id === directionId)
    if (!dir) return
    const here = new Tile({ q: state.location.hex.q, r: state.location.hex.r })
    const next = neighborOf(here, dir.dir)
    if (!isPassable(next.q, next.r)) {
      pushLog(state, 'That way is land.', 'bad')
      this.emit()
      return
    }

    state.location = { kind: 'sea', hex: { q: next.q, r: next.r } }
    state.ship.movementLeft -= 1

    const port = portAt(next.q, next.r)
    if (port) {
      pushLog(state, `You approach ${port.name}.`, 'neutral')
    }

    this.maybeSeaEvent()
    this.emit()
  }

  endWeekAtSea(): void {
    const state = this.requireState()
    if (this.blocked()) return
    if (state.location.kind !== 'sea') return
    advanceWeek(state, this.requireRng(), 'sail')
    this.maybeSeaEvent(true)
    this.checkForcedEncounter()
    this.emit()
  }

  setSail(): void {
    const state = this.requireState()
    if (this.blocked()) return
    if (state.location.kind !== 'port') return
    const port = PORT_BY_ID[state.location.portId]
    if (!port) return
    state.location = { kind: 'sea', hex: { q: port.q, r: port.r } }
    state.ship.movementLeft = state.ship.movementMax
    pushLog(state, `You cast off from ${port.name}.`, 'neutral')
    this.emit()
  }

  dock(): void {
    const state = this.requireState()
    if (this.blocked()) return
    if (state.location.kind !== 'sea') return
    const port = portAt(state.location.hex.q, state.location.hex.r)
    if (!port) {
      pushLog(state, 'No harbour here.', 'bad')
      this.emit()
      return
    }

    if (this.arrestRisk(port.id)) {
      applyEffects(state, [
        { op: 'end', kind: 'executed' },
        {
          op: 'log',
          text: `Arrested in ${port.name}. The gallows end your adventure.`,
          tone: 'bad',
        },
      ])
      void this.recordLegacy()
      this.emit()
      return
    }

    state.location = { kind: 'port', portId: port.id }
    ensurePortStock(state, port.id)
    pushLog(state, `Docked in ${port.name}.`, 'good')
    if (port.rumour && !state.rumoursHeard.includes(port.id)) {
      state.rumoursHeard.push(port.id)
      pushLog(state, `Rumour: ${port.rumour}`, 'story')
    }
    this.maybePortEvent()
    this.offerQuests()
    this.emit()
  }

  waitInPort(): void {
    const state = this.requireState()
    if (this.blocked()) return
    if (state.location.kind !== 'port') return
    advanceWeek(state, this.requireRng(), 'port')
    pushLog(state, 'A week slips by in port.', 'neutral')
    this.maybePortEvent()
    this.offerQuests()
    this.emit()
  }

  buy(goodId: string, qty: number): void {
    const state = this.requireState()
    if (this.blocked() || state.location.kind !== 'port' || qty <= 0) return
    const portId = state.location.portId
    ensurePortStock(state, portId)
    const stock = state.portStocks[portId]?.[goodId] ?? 0
    const amount = Math.min(qty, stock)
    if (amount <= 0) {
      pushLog(state, 'None for sale.', 'bad')
      this.emit()
      return
    }
    if (!canFitCargo(state, amount)) {
      pushLog(state, 'Hold is full.', 'bad')
      this.emit()
      return
    }
    const price = goodPrice(state, portId, goodId, 'buy') * amount
    if (state.gold < price) {
      pushLog(state, 'Not enough gold.', 'bad')
      this.emit()
      return
    }
    state.gold -= price
    state.ship.cargo[goodId] = (state.ship.cargo[goodId] ?? 0) + amount
    applyTradePressure(state, portId, goodId, amount, 'buy')
    const name = GOODS.find((g) => g.id === goodId)?.name ?? goodId
    pushLog(state, `Bought ${amount} ${name} for ${price}g.`, 'good')
    this.emit()
  }

  sell(goodId: string, qty: number): void {
    const state = this.requireState()
    if (this.blocked() || state.location.kind !== 'port' || qty <= 0) return
    const have = state.ship.cargo[goodId] ?? 0
    const amount = Math.min(qty, have)
    if (amount <= 0) return
    const portId = state.location.portId
    const good = GOODS.find((g) => g.id === goodId)
    if (good?.contraband && !PORT_BY_ID[portId]?.hasBlackMarket) {
      // risky sell
      if (this.requireRng().chance(0.2 + state.captain.notoriety / 200)) {
        state.captain.notoriety += 5
        pushLog(state, 'Customs nearly catch the silk — notoriety rises.', 'bad')
      }
    }
    const price = goodPrice(state, portId, goodId, 'sell') * amount
    state.gold += price
    state.ship.cargo[goodId] = have - amount
    if (state.ship.cargo[goodId]! <= 0) delete state.ship.cargo[goodId]
    applyTradePressure(state, portId, goodId, amount, 'sell')
    pushLog(state, `Sold ${amount} ${good?.name ?? goodId} for ${price}g.`, 'good')
    this.emit()
  }

  buySupplies(food: number, water: number): void {
    const state = this.requireState()
    if (this.blocked() || state.location.kind !== 'port') return
    const cost = food * 2 + water * 2
    if (state.gold < cost) {
      pushLog(state, 'Cannot afford supplies.', 'bad')
      this.emit()
      return
    }
    state.gold -= cost
    state.ship.food += food
    state.ship.water += water
    pushLog(state, `Took on ${food} food and ${water} water (−${cost}g).`, 'good')
    this.emit()
  }

  repair(weeks = 1): void {
    const state = this.requireState()
    if (this.blocked() || state.location.kind !== 'port') return
    if (state.ship.hull >= state.ship.hullMax) {
      pushLog(state, 'Hull already sound.', 'neutral')
      this.emit()
      return
    }
    const heal = Math.min(state.ship.hullMax - state.ship.hull, 12 * weeks)
    const cost = heal * 3
    if (state.gold < cost) {
      pushLog(state, 'Shipyard wants more gold.', 'bad')
      this.emit()
      return
    }
    state.gold -= cost
    state.ship.hull += heal
    for (let i = 0; i < weeks; i += 1) advanceWeek(state, this.requireRng(), 'repair')
    pushLog(state, `Repaired ${heal} hull (−${cost}g, ${weeks} week).`, 'good')
    this.emit()
  }

  recruit(count: number): void {
    const state = this.requireState()
    if (this.blocked() || state.location.kind !== 'port' || count <= 0) return
    const room = state.ship.crewMax - state.ship.crew
    const n = Math.min(count, room)
    if (n <= 0) {
      pushLog(state, 'No berths left.', 'bad')
      this.emit()
      return
    }
    const cost = n * 5
    if (state.gold < cost) {
      pushLog(state, 'Cannot pay signing bonuses.', 'bad')
      this.emit()
      return
    }
    state.gold -= cost
    state.ship.crew += n
    pushLog(state, `Recruited ${n} sailors (−${cost}g).`, 'good')
    this.emit()
  }

  seekPardon(): void {
    const state = this.requireState()
    if (this.blocked() || state.location.kind !== 'port') return
    const port = PORT_BY_ID[state.location.portId]
    if (!port) return
    const cost = 80 + state.captain.notoriety
    if (state.gold < cost) {
      pushLog(state, 'Pardon costs more than you carry.', 'bad')
      this.emit()
      return
    }
    state.gold -= cost
    const cut = Math.min(25, 10 + Math.floor(state.captain.skills.diplomacy * 1.5))
    state.captain.notoriety = Math.max(0, state.captain.notoriety - cut)
    state.captain.reputation[port.nation] = Math.min(
      100,
      state.captain.reputation[port.nation] + 10,
    )
    if (!state.captain.traitIds.includes('pious')) state.captain.traitIds.push('pious')
    pushLog(state, `Church and crown soften your name (−${cut} notoriety).`, 'good')
    this.emit()
  }

  hireOfficer(): void {
    const state = this.requireState()
    if (this.blocked() || state.location.kind !== 'port') return
    if (state.officers.length >= 7) {
      pushLog(state, 'Cabin is full of officers.', 'bad')
      this.emit()
      return
    }
    const cost = 40
    if (state.gold < cost) {
      pushLog(state, 'Cannot afford an officer.', 'bad')
      this.emit()
      return
    }
    state.gold -= cost
    const rng = this.requireRng()
    const officer: Officer = {
      id: `off-${state.week}-${rng.int(1, 9999)}`,
      name: rng.pick(OFFICER_NAMES),
      role: rng.pick(OFFICER_ROLES),
      loyalty: rng.int(55, 85),
    }
    state.officers.push(officer)
    state.morale = Math.min(100, state.morale + 3)
    pushLog(state, `${officer.name} joins as ${officer.role}.`, 'good')
    this.emit()
  }

  openQuestInteract(): void {
    const state = this.requireState()
    if (this.blocked()) return
    const active = state.activeQuests[0]
    if (!active) {
      this.offerQuests(true)
      this.emit()
      return
    }
    const def = QUEST_BY_ID[active.questId]
    if (!def) return
    const step = def.steps[active.step]
    if (!step) return
    if (step.portId && state.location.kind === 'port' && state.location.portId !== step.portId) {
      pushLog(state, `This step wants you in ${PORT_BY_ID[step.portId]?.name ?? step.portId}.`, 'neutral')
      this.emit()
      return
    }
    state.pendingChoice = {
      id: `quest-${def.id}-${active.step}`,
      title: `${def.name}: ${step.title}`,
      body: step.body,
      source: 'quest',
      options: step.choices
        .filter((c) => !c.require || checkCondition(state, c.require))
        .map((c) => ({ id: c.id, label: c.label, hint: c.hint })),
      payload: { questId: def.id, step: active.step },
    }
    if (state.pendingChoice.options.length === 0) {
      state.pendingChoice = null
      pushLog(state, 'No valid quest actions right now.', 'neutral')
    }
    this.emit()
  }

  resolveChoice(optionId: string): void {
    const state = this.requireState()
    const choice = state.pendingChoice
    if (!choice) return

    if (choice.source === 'combat_prize') {
      resolvePrize(state, optionId)
      this.emit()
      return
    }

    if (choice.source === 'event') {
      const eventId = String(choice.payload?.eventId ?? '')
      const event = EVENT_BY_ID[eventId]
      const opt = event?.choices.find((c) => c.id === optionId)
      if (opt) {
        applyEffects(state, opt.effects)
        this.handleEffectFlags()
      }
      state.pendingChoice = null
      this.emit()
      return
    }

    if (choice.source === 'quest') {
      const questId = String(choice.payload?.questId ?? '')
      const stepIndex = Number(choice.payload?.step ?? 0)
      const def = QUEST_BY_ID[questId]
      const step = def?.steps[stepIndex]
      const opt = step?.choices.find((c) => c.id === optionId)
      if (opt) {
        if (opt.require && !checkCondition(state, opt.require)) {
          pushLog(state, 'Requirements not met.', 'bad')
        } else {
          applyEffects(state, opt.effects)
          this.handleEffectFlags()
        }
      }
      state.pendingChoice = null
      this.emit()
      return
    }

    if (choice.source === 'system') {
      if (optionId === 'accept_quest') {
        const questId = String(choice.payload?.questId ?? '')
        const def = QUEST_BY_ID[questId]
        if (def) applyEffects(state, def.acceptEffects)
      }
      state.pendingChoice = null
      this.emit()
    }
  }

  combat(action: 'fire' | 'board' | 'flee' | 'parley' | 'special'): void {
    const state = this.requireState()
    if (!state.combat || state.ending) return
    combatAction(state, this.requireRng(), action)
    if (state.ending) void this.recordLegacy()
    this.emit()
  }

  dismissChoice(): void {
    const state = this.requireState()
    if (state.pendingChoice?.source === 'combat_prize') return
    state.pendingChoice = null
    this.emit()
  }

  async acknowledgeDeath(): Promise<void> {
    if (!this.state?.ending) return
    await this.recordLegacy()
    await clearSave()
    this.state = null
    this.rng = null
    this.legacy = await loadLegacy()
    this.emit()
  }

  priceAt(goodId: string, side: 'buy' | 'sell'): number {
    const state = this.state
    if (!state || state.location.kind !== 'port') return 0
    return goodPrice(state, state.location.portId, goodId, side)
  }

  cargoUsed(): number {
    return this.state ? cargoUsed(this.state.ship.cargo) : 0
  }

  private blocked(): boolean {
    const s = this.state
    return !s || !!s.ending || !!s.combat || !!s.pendingChoice
  }

  private requireState(): GameState {
    if (!this.state) throw new Error('No game')
    return this.state
  }

  private requireRng(): Rng {
    if (!this.rng) this.rng = new Rng('fallback')
    return this.rng
  }

  private arrestRisk(portId: string): boolean {
    const state = this.requireState()
    const port = PORT_BY_ID[portId]
    if (!port) return false
    const rep = state.captain.reputation[port.nation]
    const risk = state.captain.notoriety * 0.01 + (rep < -40 ? 0.25 : 0) + (rep < -70 ? 0.35 : 0)
    return risk > 0.15 && this.requireRng().chance(Math.min(0.85, risk))
  }

  private offerQuests(forcePick = false): void {
    const state = this.requireState()
    if (state.pendingChoice || state.location.kind !== 'port') return
    if (state.activeQuests.length > 0 && !forcePick) return

    const portId = state.location.portId
    const available = QUESTS.filter(
      (q) =>
        checkCondition(state, q.offerWhen) &&
        (!q.offerPortId || q.offerPortId === portId),
    )
    if (!available.length) {
      if (forcePick) pushLog(state, 'No fresh work on the board.', 'neutral')
      return
    }
    const quest = this.requireRng().pick(available)
    state.pendingChoice = {
      id: `offer-${quest.id}`,
      title: quest.name,
      body: quest.offerText,
      source: 'system',
      options: [
        { id: 'accept_quest', label: 'Accept' },
        { id: 'decline_quest', label: 'Not today' },
      ],
      payload: { questId: quest.id },
    }
  }

  private maybeSeaEvent(weekEnd = false): void {
    const state = this.requireState()
    if (state.pendingChoice || state.combat || state.ending) return
    const chance = weekEnd ? 0.55 : 0.18
    if (!this.requireRng().chance(chance)) {
      if (weekEnd && this.requireRng().chance(0.35)) {
        startEncounter(state, this.requireRng())
      }
      return
    }
    this.triggerEvent('sea')
  }

  private maybePortEvent(): void {
    const state = this.requireState()
    if (state.pendingChoice || state.ending) return
    if (!this.requireRng().chance(0.35)) return
    this.triggerEvent('port')
  }

  private triggerEvent(where: 'sea' | 'port'): void {
    const state = this.requireState()
    const pool = EVENTS.filter(
      (e) =>
        (e.where === where || e.where === 'any') &&
        (!e.when || checkCondition(state, e.when)),
    )
    if (!pool.length) return
    // weighted
    const total = pool.reduce((s, e) => s + e.weight, 0)
    let roll = this.requireRng().next() * total
    let picked = pool[0]!
    for (const e of pool) {
      roll -= e.weight
      if (roll <= 0) {
        picked = e
        break
      }
    }
    state.pendingChoice = {
      id: `event-${picked.id}-${state.week}`,
      title: picked.title,
      body: picked.body,
      source: 'event',
      options: picked.choices.map((c) => ({ id: c.id, label: c.label, hint: c.hint })),
      payload: { eventId: picked.id },
    }
  }

  private handleEffectFlags(): void {
    const state = this.requireState()
    if (state.flags.force_encounter) {
      state.flags.force_encounter = false
      startEncounter(state, this.requireRng())
    }
    if (state.flags.force_rival_fight) {
      startEncounter(state, this.requireRng(), { rival: true })
    }
    if (state.flags.hire_officer_pending) {
      state.flags.hire_officer_pending = false
      if (state.officers.length < 7) {
        const rng = this.requireRng()
        state.officers.push({
          id: `off-${state.week}-${rng.int(1, 9999)}`,
          name: rng.pick(OFFICER_NAMES),
          role: rng.pick(OFFICER_ROLES),
          loyalty: rng.int(50, 80),
        })
      }
    }
    // scrub incompatible traits
    const traits = state.captain.traitIds
    for (const id of [...traits]) {
      const def = TRAIT_BY_ID[id]
      if (!def?.incompatibleWith) continue
      for (const other of def.incompatibleWith) {
        const idx = state.captain.traitIds.indexOf(other)
        if (idx >= 0 && other !== id) state.captain.traitIds.splice(idx, 1)
      }
    }
  }

  private checkForcedEncounter(): void {
    const state = this.requireState()
    if (state.flags.force_encounter) {
      state.flags.force_encounter = false
      startEncounter(state, this.requireRng())
    }
  }

  private async recordLegacy(): Promise<void> {
    const state = this.state
    if (!state?.ending) return
    const ending = state.ending as EndingKind
    const notable =
      state.completedQuestIds[0] != null
        ? `Completed ${state.completedQuestIds.length} quest(s)`
        : state.captain.traitIds.slice(0, 2).map((t) => TRAIT_BY_ID[t]?.name ?? t).join(', ')

    const entry: LegacyEntry = {
      id: `leg-${Date.now()}`,
      name: state.captain.name,
      backgroundId: state.captain.backgroundId,
      ending,
      fame: state.captain.fame,
      gold: state.gold,
      age: state.captain.age,
      weeksLived: state.week,
      yearDied: state.year,
      notable,
      createdAt: Date.now(),
    }
    this.legacy = await appendLegacy(entry)
    await clearSave()
  }
}

export function dateLabel(state: GameState): string {
  const month = Math.floor(state.monthIndex / 4) % 12
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ]
  return `Week ${state.week} · ${months[month]} ${state.year}`
}

export function endingLabel(kind: EndingKind): string {
  switch (kind) {
    case 'sunk':
      return 'Sunk'
    case 'executed':
      return 'Executed'
    case 'mutiny':
      return 'Mutiny'
    case 'old_age':
      return 'Old Age'
    case 'starvation':
      return 'Starvation'
  }
}
