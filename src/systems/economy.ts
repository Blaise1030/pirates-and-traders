import { GOOD_BY_ID } from '../content/goods'
import { PORT_BY_ID } from '../content/ports'
import { traitModifiers } from '../content/traits'
import { cargoUsed } from '../engine/effects'
import type { GameState } from '../engine/types'

export function goodPrice(state: GameState, portId: string, goodId: string, side: 'buy' | 'sell'): number {
  const good = GOOD_BY_ID[goodId]
  const port = PORT_BY_ID[portId]
  if (!good || !port) return 0

  let price = good.basePrice * (port.priceBias[goodId] ?? 1)

  if (port.produces.includes(goodId)) price *= side === 'buy' ? 0.85 : 0.7
  if (port.consumes.includes(goodId)) price *= side === 'buy' ? 1.25 : 1.15

  for (const shock of state.marketShocks) {
    if ((shock.portId === '*' || shock.portId === portId) && shock.goodId === goodId) {
      price *= shock.priceMul
    }
  }

  // Local stock pressure
  const stock = state.portStocks[portId]?.[goodId] ?? 20
  price *= 1 + (20 - stock) * 0.015

  const mods = traitModifiers(state.captain.traitIds)
  const commerce = state.captain.skills.commerce
  const skillMul = 1 - (commerce - 3) * 0.02

  if (side === 'buy') {
    price *= mods.tradePriceMul * skillMul
  } else {
    price /= mods.tradePriceMul * skillMul
  }

  if (good.contraband && !port.hasBlackMarket) {
    price *= side === 'buy' ? 1.4 : 0.6
  }

  return Math.max(1, Math.round(price))
}

export function ensurePortStock(state: GameState, portId: string): void {
  if (state.portStocks[portId]) return
  const port = PORT_BY_ID[portId]
  if (!port) return
  const stock: Record<string, number> = {}
  for (const goodId of Object.keys(GOOD_BY_ID)) {
    let amount = 14
    if (port.produces.includes(goodId)) amount = 36
    if (port.consumes.includes(goodId)) amount = 8
    stock[goodId] = amount
  }
  state.portStocks[portId] = stock
}

export function applyTradePressure(
  state: GameState,
  portId: string,
  goodId: string,
  qty: number,
  side: 'buy' | 'sell',
): void {
  ensurePortStock(state, portId)
  const stock = state.portStocks[portId]!
  if (side === 'buy') {
    stock[goodId] = Math.max(0, (stock[goodId] ?? 0) - qty)
  } else {
    stock[goodId] = (stock[goodId] ?? 0) + qty
  }
}

export function canFitCargo(state: GameState, amount: number): boolean {
  return cargoUsed(state.ship.cargo) + amount <= state.ship.cargoMax
}

export function weeklyMarketTick(state: GameState): void {
  for (const shock of state.marketShocks) {
    shock.weeksLeft -= 1
  }
  state.marketShocks = state.marketShocks.filter((s) => s.weeksLeft > 0)

  for (const portId of Object.keys(state.portStocks)) {
    const port = PORT_BY_ID[portId]
    const stock = state.portStocks[portId]!
    if (!port) continue
    for (const goodId of Object.keys(stock)) {
      let target = 16
      if (port.produces.includes(goodId)) target = 34
      if (port.consumes.includes(goodId)) target = 10
      const cur = stock[goodId] ?? 0
      stock[goodId] = Math.round(cur + (target - cur) * 0.2)
    }
  }
}
