import { SHIP_BY_ID, SHIP_CLASSES } from '../content/ships'
import { traitModifiers } from '../content/traits'
import { applyEffects, pushLog } from '../engine/effects'
import type { Rng } from '../engine/rng'
import type { CombatState, GameState } from '../engine/types'

const FOE_NAMES = [
  'San Isidro',
  'Lucky Lamb',
  'Red Corsair',
  'Zeeland Trader',
  'Belle Étoile',
  'Iron Whistle',
]

export function startEncounter(state: GameState, rng: Rng, opts?: { rival?: boolean }): void {
  const playerTier = SHIP_BY_ID[state.ship.classId]?.tier ?? 2
  const candidates = SHIP_CLASSES.filter(
    (s) => s.tier >= Math.max(1, playerTier - 1) && s.tier <= playerTier + 1 && s.cannons > 0,
  )
  const foeClass = rng.pick(candidates.length ? candidates : SHIP_CLASSES)
  const cargoGood = rng.pick(['sugar', 'rum', 'tobacco', 'spices', 'silver', 'cloth'])

  state.combat = {
    foeName: opts?.rival ? 'Captain Harlan Voss' : rng.pick(FOE_NAMES),
    foeShipClassId: foeClass.id,
    foeHull: foeClass.hull,
    foeHullMax: foeClass.hull,
    foeCrew: Math.round(foeClass.crewMax * 0.7),
    foeCannons: foeClass.cannons,
    goldReward: rng.int(40, 40 + foeClass.tier * 50),
    cargoReward: { [cargoGood]: rng.int(2, 4 + foeClass.tier) },
    canCapture: foeClass.tier <= playerTier + 1,
    log: [
      opts?.rival
        ? 'Your rival’s guns gleam across the water.'
        : `You close with the ${foeClass.name} ${state.combat?.foeName ?? ''}.`.trim(),
    ],
  }

  // fix log line now that combat exists
  state.combat.log = [
    opts?.rival
      ? 'Your rival’s guns gleam across the water.'
      : `Sail ho! The ${foeClass.name} "${state.combat.foeName}" stands ready.`,
  ]
  pushLog(state, `Encounter: ${state.combat.foeName} (${foeClass.name})`, 'story')
}

export function combatAction(
  state: GameState,
  rng: Rng,
  action: 'fire' | 'board' | 'flee' | 'parley' | 'special',
): void {
  const combat = state.combat
  if (!combat || state.ending) return
  const mods = traitModifiers(state.captain.traitIds)

  if (action === 'fire') {
    const aim =
      0.45 +
      state.captain.skills.gunnery * 0.05 +
      mods.gunneryBonus * 0.04 +
      state.ship.cannons * 0.005
    if (rng.chance(Math.min(0.92, aim))) {
      const dmg = rng.int(6, 10 + state.captain.skills.gunnery + Math.floor(state.ship.cannons / 4))
      combat.foeHull = Math.max(0, combat.foeHull - dmg)
      combat.log.push(`Your broadside tears ${dmg} hull from the foe.`)
    } else {
      combat.log.push('Shot screams wide into the swell.')
    }
    enemyVolley(state, rng)
  } else if (action === 'board') {
    const boardScore =
      state.captain.skills.boarding +
      mods.boardingBonus +
      Math.floor(state.ship.crew / 20) +
      rng.int(0, 4)
    const foeScore = Math.floor(combat.foeCrew / 18) + rng.int(2, 6)
    if (boardScore >= foeScore) {
      combat.foeHull = Math.max(0, combat.foeHull - rng.int(8, 16))
      combat.foeCrew = Math.max(0, combat.foeCrew - rng.int(6, 14))
      state.ship.crew = Math.max(1, state.ship.crew - rng.int(0, 4))
      combat.log.push('Steel and smoke — you carry their deck!')
      applyEffects(state, [{ op: 'add_fame', amount: 1 }])
    } else {
      state.ship.hull = Math.max(0, state.ship.hull - rng.int(4, 10))
      state.ship.crew = Math.max(1, state.ship.crew - rng.int(2, 6))
      state.morale = Math.max(0, state.morale - 4)
      combat.log.push('They throw you back in a bloody tangle.')
    }
    if (state.ship.hull > 0 && combat.foeHull > 0) enemyVolley(state, rng)
  } else if (action === 'flee') {
    const nav = state.captain.skills.navigation + state.ship.movementMax
    if (rng.chance(0.35 + nav * 0.05)) {
      combat.log.push('You break contact under a cloud of canvas.')
      pushLog(state, 'You escape the fight.', 'neutral')
      state.combat = null
      return
    }
    combat.log.push('They cling to your wake!')
    enemyVolley(state, rng)
  } else if (action === 'parley') {
    const dipl =
      state.captain.skills.diplomacy +
      mods.diplomacyBonus +
      Math.floor(state.captain.fame / 20)
    if (rng.chance(0.25 + dipl * 0.05)) {
      const bribe = Math.max(10, Math.floor(combat.goldReward * 0.4))
      applyEffects(state, [
        { op: 'add_gold', amount: bribe },
        { op: 'add_fame', amount: 2 },
        { op: 'log', text: 'Parley succeeds — they pay you to pass.', tone: 'good' },
      ])
      combat.log.push('Terms accepted. Powder cools.')
      state.combat = null
      return
    }
    combat.log.push('They spit on your terms.')
    enemyVolley(state, rng)
  } else if (action === 'special') {
    if ((state.ship.cargo.gunpowder ?? 0) < 1) {
      combat.log.push('No special shot prepared — need gunpowder in the hold.')
      return
    }
    state.ship.cargo.gunpowder! -= 1
    if (state.ship.cargo.gunpowder! <= 0) delete state.ship.cargo.gunpowder
    const dmg = rng.int(12, 20)
    combat.foeHull = Math.max(0, combat.foeHull - dmg)
    combat.log.push(`Chain shot and langrage rip their rigging (−${dmg} hull).`)
    enemyVolley(state, rng)
  }

  if (state.ship.hull <= 0) {
    applyEffects(state, [
      { op: 'end', kind: 'sunk' },
      { op: 'log', text: 'The sea takes your ship.', tone: 'bad' },
    ])
    state.combat = null
    return
  }

  if (combat.foeHull <= 0) {
    offerPrize(state, combat)
  }
}

function enemyVolley(state: GameState, rng: Rng): void {
  const combat = state.combat
  if (!combat || combat.foeHull <= 0) return
  const hit = rng.chance(0.4 + combat.foeCannons * 0.008)
  if (!hit) {
    combat.log.push('Their reply falls short.')
    return
  }
  const dmg = rng.int(3, 6 + Math.floor(combat.foeCannons / 5))
  state.ship.hull = Math.max(0, state.ship.hull - dmg)
  combat.log.push(`Enemy guns strike for ${dmg} damage.`)
}

function offerPrize(state: GameState, combat: CombatState): void {
  const mods = traitModifiers(state.captain.traitIds)
  const fameGain = Math.round(6 * mods.fameGainMul)
  const notoGain = Math.round(4 * mods.notorietyGainMul)

  state.pendingChoice = {
    id: `prize-${combat.foeName}`,
    title: 'Prize Taken',
    body: `The ${SHIP_BY_ID[combat.foeShipClassId]?.name ?? 'ship'} "${combat.foeName}" strikes her colors.`,
    source: 'combat_prize',
    options: [
      { id: 'loot', label: 'Loot and leave', hint: `+${combat.goldReward} gold, cargo, fame` },
      ...(combat.canCapture
        ? [{ id: 'capture', label: 'Take as new flagship', hint: 'Keep their cargo; sell old hull' }]
        : []),
      { id: 'sell_prize', label: 'Sell the prize', hint: 'Extra gold, keep your ship' },
    ],
    payload: {
      goldReward: combat.goldReward,
      cargoReward: combat.cargoReward,
      foeShipClassId: combat.foeShipClassId,
      fameGain,
      notoGain,
    },
  }
  state.combat = null
  pushLog(state, `Victory over ${combat.foeName}!`, 'good')
}

export function resolvePrize(state: GameState, choiceId: string): void {
  const choice = state.pendingChoice
  if (!choice || choice.source !== 'combat_prize') return
  const payload = choice.payload as {
    goldReward: number
    cargoReward: Record<string, number>
    foeShipClassId: string
    fameGain: number
    notoGain: number
  }

  applyEffects(state, [
    { op: 'add_gold', amount: payload.goldReward },
    { op: 'add_fame', amount: payload.fameGain },
    { op: 'add_notoriety', amount: payload.notoGain },
  ])

  for (const [goodId, amount] of Object.entries(payload.cargoReward)) {
    applyEffects(state, [{ op: 'add_cargo', goodId, amount }])
  }

  if (choiceId === 'capture') {
    const foe = SHIP_BY_ID[payload.foeShipClassId]
    if (foe) {
      const scrap = Math.floor((SHIP_BY_ID[state.ship.classId]?.price ?? 200) * 0.35)
      state.gold += scrap
      state.ship = {
        classId: foe.id,
        name: state.ship.name,
        hull: Math.round(foe.hull * 0.7),
        hullMax: foe.hull,
        crew: Math.min(state.ship.crew, foe.crewMax),
        crewMax: foe.crewMax,
        cargo: state.ship.cargo,
        cargoMax: foe.cargo,
        cannons: foe.cannons,
        food: state.ship.food,
        water: state.ship.water,
        movementMax: foe.movement,
        movementLeft: foe.movement,
      }
      pushLog(state, `You claim a ${foe.name} as flagship (+${scrap} scrap gold).`, 'good')
    }
  } else if (choiceId === 'sell_prize') {
    const foe = SHIP_BY_ID[payload.foeShipClassId]
    const sale = Math.floor((foe?.price ?? 300) * 0.45)
    state.gold += sale
    pushLog(state, `Prize sold in spirit for ${sale} gold.`, 'good')
  } else {
    pushLog(state, 'You loot the prize and leave her drifting.', 'neutral')
  }

  if (state.flags.force_rival_fight) {
    state.flags.force_rival_fight = false
    const q = state.activeQuests.find((x) => x.questId === 'old_rival')
    if (q && q.step === 1) {
      // stay on step 1 completion via choice elsewhere — auto complete path
      applyEffects(state, [
        { op: 'add_fame', amount: 12 },
        { op: 'add_notoriety', amount: 5 },
        { op: 'add_trait', traitId: 'ambitious' },
        { op: 'complete_quest', questId: 'old_rival' },
        { op: 'log', text: 'Old Rival ends in powder smoke and song.', tone: 'good' },
      ])
    }
  }

  state.pendingChoice = null
}
