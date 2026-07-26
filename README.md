# Pirates & Traders

Turn-based strategy / RPG odyssey set in the Caribbean Golden Age of Piracy (~1715). Soft roles (trader, pirate, officer), permadeath with a lasting legacy ledger, and no win condition — only the captain’s life you carve.

## Stack

- SolidJS + TypeScript (Vite)
- `honeycomb-grid` — hex map math
- `seedrandom` — seeded RNG
- `zod` — save validation
- `idb-keyval` — offline IndexedDB saves

## Architecture

Gameplay is **data + plugins**, not UI hardcoding:

- **Effects** — mutation language (`src/engine/effects.ts`)
- **Conditions** — predicates (`src/engine/conditions.ts`)
- **Systems** — weekly survival, economy, combat
- **Content packs** — nations, goods, ships, traits, ports, events, quests
- **GameEngine** — sole command surface for the UI

## Scripts

```bash
npm install
npm run dev
npm run build
```

## Phase A (first playable)

- Hex Caribbean map with ~15 historical ports
- Captain creation from 5 backgrounds + traits
- Trading, supplies, wages, morale, repairs, recruiting
- Menu combat with prize capture/sell
- Events, 6 quests, fame / reputation / notoriety / pardons
- Manual + autosave, death → legacy ledger
