import type { Condition } from '../engine/conditions'
import type { Effect } from '../engine/effects'

export interface EventChoiceDef {
  id: string
  label: string
  hint?: string
  effects: Effect[]
}

export interface EventDef {
  id: string
  title: string
  body: string
  weight: number
  where: 'sea' | 'port' | 'any'
  when?: Condition
  choices: EventChoiceDef[]
}

export const EVENTS: EventDef[] = [
  {
    id: 'storm_front',
    title: 'Storm Front',
    body: 'Black clouds stack on the windward horizon. The bosun eyes the sails.',
    weight: 3,
    where: 'sea',
    choices: [
      {
        id: 'reef',
        label: 'Reef sail and ride it out',
        effects: [
          { op: 'add_hull', amount: -4 },
          { op: 'add_morale', amount: -3 },
          { op: 'log', text: 'The storm bruises the hull, but you endure.', tone: 'bad' },
        ],
      },
      {
        id: 'run',
        label: 'Run before the wind',
        hint: 'Navigation helps',
        effects: [
          { op: 'add_food', amount: -2 },
          { op: 'add_water', amount: -2 },
          { op: 'log', text: 'You outrun the worst of it, spending precious stores.', tone: 'neutral' },
        ],
      },
    ],
  },
  {
    id: 'distress_smoke',
    title: 'Smoke on the Horizon',
    body: 'A thin column of smoke marks a crippled merchant. Opportunity — or trap?',
    weight: 2,
    where: 'sea',
    choices: [
      {
        id: 'aid',
        label: 'Offer aid',
        effects: [
          { op: 'add_fame', amount: 3 },
          { op: 'add_gold', amount: 25 },
          { op: 'add_trait', traitId: 'merciful' },
          { op: 'remove_trait', traitId: 'bloodthirsty' },
          { op: 'log', text: 'Grateful merchants press coin into your hand.', tone: 'good' },
        ],
      },
      {
        id: 'plunder',
        label: 'Plunder the wreck',
        effects: [
          { op: 'add_gold', amount: 70 },
          { op: 'add_cargo', goodId: 'spices', amount: 3 },
          { op: 'add_notoriety', amount: 8 },
          { op: 'add_fame', amount: 2 },
          { op: 'log', text: 'You strip the wreck clean. Word will travel.', tone: 'story' },
        ],
      },
      {
        id: 'ignore',
        label: 'Sail on',
        effects: [{ op: 'log', text: 'You leave the smoke behind.', tone: 'neutral' }],
      },
    ],
  },
  {
    id: 'sail_on_horizon',
    title: 'Sail on the Horizon',
    body: 'A strange sail cuts the glare. Your lookout swears it changes course toward you.',
    weight: 4,
    where: 'sea',
    choices: [
      {
        id: 'intercept',
        label: 'Beat to quarters',
        effects: [
          { op: 'set_flag', key: 'force_encounter', value: true },
          { op: 'log', text: 'Drums call the crew to guns.', tone: 'story' },
        ],
      },
      {
        id: 'evade',
        label: 'Show them your wake',
        effects: [
          { op: 'add_morale', amount: -2 },
          { op: 'log', text: 'You slip away under press of sail.', tone: 'neutral' },
        ],
      },
    ],
  },
  {
    id: 'rumour_tavern',
    title: 'Tavern Whisper',
    body: 'A drunk charts a finger through spilled rum: treasure, rival, and pardon all in one tale.',
    weight: 3,
    where: 'port',
    choices: [
      {
        id: 'listen',
        label: 'Buy another round',
        effects: [
          { op: 'add_gold', amount: -8 },
          { op: 'set_flag', key: 'heard_rumour', value: true },
          { op: 'log', text: 'You pocket a half-true rumour and a full headache.', tone: 'story' },
        ],
      },
      {
        id: 'leave',
        label: 'Ignore the fool',
        effects: [{ op: 'log', text: 'Some stories are cheaper left untold.', tone: 'neutral' }],
      },
    ],
  },
  {
    id: 'market_shock_sugar',
    title: 'Sugar Panic',
    body: 'Factors shout of a failed harvest. Sugar prices whip like a storm.',
    weight: 2,
    where: 'port',
    choices: [
      {
        id: 'note',
        label: 'Mark it in the ledger',
        effects: [
          { op: 'market_shock', portId: '*', goodId: 'sugar', priceMul: 1.45, weeks: 4 },
          { op: 'log', text: 'Sugar will sell dear for weeks.', tone: 'good' },
        ],
      },
    ],
  },
  {
    id: 'officer_offer',
    title: 'A Seasoned Hand',
    body: 'A scarred quartermaster offers service — if the wage is fair and the captain is bold.',
    weight: 2,
    where: 'port',
    when: { op: 'true' },
    choices: [
      {
        id: 'hire',
        label: 'Hire them (40 gold)',
        effects: [
          { op: 'add_gold', amount: -40 },
          { op: 'set_flag', key: 'hire_officer_pending', value: true },
          { op: 'add_morale', amount: 4 },
          { op: 'log', text: 'A new officer signs the articles.', tone: 'good' },
        ],
      },
      {
        id: 'decline',
        label: 'Decline',
        effects: [{ op: 'log', text: 'They tip their hat and vanish into the crowd.', tone: 'neutral' }],
      },
    ],
  },
  {
    id: 'calm_week',
    title: 'Fair Winds',
    body: 'Trade winds hold true. The crew sings a work shanty.',
    weight: 2,
    where: 'sea',
    choices: [
      {
        id: 'enjoy',
        label: 'Ease the watch',
        effects: [
          { op: 'add_morale', amount: 4 },
          { op: 'log', text: 'Morale lifts under clear skies.', tone: 'good' },
        ],
      },
    ],
  },
  {
    id: 'rats_in_hold',
    title: 'Rats in the Hold',
    body: 'Sacks look chewed. Something else is eating your profits.',
    weight: 2,
    where: 'sea',
    choices: [
      {
        id: 'hunt',
        label: 'Hunt them out',
        effects: [
          { op: 'add_food', amount: -3 },
          { op: 'add_morale', amount: -2 },
          { op: 'log', text: 'You lose stores to vermin and temper.', tone: 'bad' },
        ],
      },
    ],
  },
]

export const EVENT_BY_ID = Object.fromEntries(EVENTS.map((e) => [e.id, e])) as Record<
  string,
  EventDef
>
