import type { Condition } from '../engine/conditions'
import type { Effect } from '../engine/effects'

export interface QuestStepDef {
  title: string
  body: string
  /** Shown when player opens quests / docks matching */
  portId?: string
  require?: Condition
  choices: {
    id: string
    label: string
    hint?: string
    require?: Condition
    effects: Effect[]
  }[]
}

export interface QuestDef {
  id: string
  name: string
  summary: string
  offerWhen: Condition
  offerPortId?: string
  offerText: string
  acceptEffects: Effect[]
  steps: QuestStepDef[]
}

export const QUESTS: QuestDef[] = [
  {
    id: 'first_cargo',
    name: 'First Cargo',
    summary: 'Buy sugar cheap, sell it where factors starve for it.',
    offerWhen: { op: 'quest_not_started', questId: 'first_cargo' },
    offerPortId: 'port_royal',
    offerText:
      'A factor tips you off: sugar is soft in Port Royal, but Curaçao’s ledgers ache for it.',
    acceptEffects: [
      { op: 'start_quest', questId: 'first_cargo' },
      { op: 'log', text: 'Quest begun: First Cargo.', tone: 'story' },
    ],
    steps: [
      {
        title: 'Load the Hold',
        body: 'Buy at least 8 sugar in a producing port, then make for Curaçao.',
        choices: [
          {
            id: 'check',
            label: 'I have the sugar — sail on',
            require: { op: 'has_cargo', goodId: 'sugar', amount: 8 },
            effects: [
              { op: 'advance_quest', questId: 'first_cargo' },
              { op: 'log', text: 'Hold heavy with sugar. Curaçao awaits.', tone: 'good' },
            ],
          },
          {
            id: 'later',
            label: 'Not yet',
            effects: [{ op: 'log', text: 'The sugar can wait a week.', tone: 'neutral' }],
          },
        ],
      },
      {
        title: 'Sell in Curaçao',
        body: 'Dock in Curaçao and take your profit.',
        portId: 'curacao',
        choices: [
          {
            id: 'deliver',
            label: 'Sell the sugar cargo',
            require: { op: 'has_cargo', goodId: 'sugar', amount: 8 },
            effects: [
              { op: 'add_cargo', goodId: 'sugar', amount: -8 },
              { op: 'add_gold', amount: 160 },
              { op: 'add_fame', amount: 5 },
              { op: 'add_skill', skill: 'commerce', amount: 1 },
              { op: 'add_trait', traitId: 'sharp_trader' },
              { op: 'complete_quest', questId: 'first_cargo' },
              { op: 'log', text: 'First Cargo complete — the ledger smiles.', tone: 'good' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'letter_of_marque',
    name: 'Letter of Marque',
    summary: 'Earn a legal hunting license from a British governor.',
    offerWhen: {
      op: 'and',
      of: [
        { op: 'quest_not_started', questId: 'letter_of_marque' },
        { op: 'notoriety_lte', amount: 40 },
      ],
    },
    offerPortId: 'kingston',
    offerText: 'The governor will ink a letter of marque — if your name is not too black.',
    acceptEffects: [
      { op: 'start_quest', questId: 'letter_of_marque' },
      { op: 'log', text: 'Quest begun: Letter of Marque.', tone: 'story' },
    ],
    steps: [
      {
        title: 'Prove Your Usefulness',
        body: 'Bring 50 gold as surety and speak with the governor in Kingston.',
        portId: 'kingston',
        choices: [
          {
            id: 'pay',
            label: 'Pay 50 gold for the letter',
            require: { op: 'gold_gte', amount: 50 },
            effects: [
              { op: 'add_gold', amount: -50 },
              { op: 'add_fame', amount: 8 },
              { op: 'add_reputation', nation: 'britain', amount: 25 },
              { op: 'add_notoriety', amount: -5 },
              { op: 'add_trait', traitId: 'iron_discipline' },
              { op: 'set_flag', key: 'has_marque', value: true },
              { op: 'complete_quest', questId: 'letter_of_marque' },
              {
                op: 'log',
                text: 'You hold a letter of marque. Spanish sails look like wages.',
                tone: 'good',
              },
            ],
          },
          {
            id: 'wait',
            label: 'Not enough coin yet',
            effects: [],
          },
        ],
      },
    ],
  },
  {
    id: 'buried_cache',
    name: 'Buried Cache',
    summary: 'A torn map points to shoals near Tortuga.',
    offerWhen: {
      op: 'or',
      of: [
        { op: 'flag', key: 'heard_rumour', equals: true },
        { op: 'quest_not_started', questId: 'buried_cache' },
      ],
    },
    offerPortId: 'tortuga',
    offerText: 'A one-eyed sailor sells you half a chart for a song and a threat.',
    acceptEffects: [
      { op: 'add_gold', amount: -15 },
      { op: 'start_quest', questId: 'buried_cache' },
      { op: 'set_flag', key: 'has_treasure_map', value: true },
      { op: 'log', text: 'Quest begun: Buried Cache.', tone: 'story' },
    ],
    steps: [
      {
        title: 'Dig at the Mark',
        body: 'Sail the waters near Tortuga and dig when the tide is low.',
        portId: 'tortuga',
        choices: [
          {
            id: 'dig',
            label: 'Dig for the cache',
            effects: [
              { op: 'add_gold', amount: 120 },
              { op: 'add_cargo', goodId: 'silver', amount: 4 },
              { op: 'add_fame', amount: 6 },
              { op: 'add_trait', traitId: 'lucky' },
              { op: 'complete_quest', questId: 'buried_cache' },
              { op: 'log', text: 'Coins and silver under wet sand — the map was true.', tone: 'good' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'smugglers_run',
    name: "Smuggler's Run",
    summary: 'Move silk into Havana without waking the customs house.',
    offerWhen: { op: 'quest_not_started', questId: 'smugglers_run' },
    offerPortId: 'nassau',
    offerText: 'A quiet contact needs silk landed in Havana’s shadow quay.',
    acceptEffects: [
      { op: 'start_quest', questId: 'smugglers_run' },
      { op: 'add_cargo', goodId: 'smuggled_silk', amount: 5 },
      { op: 'log', text: "Quest begun: Smuggler's Run. Silk stowed.", tone: 'story' },
    ],
    steps: [
      {
        title: 'Deliver to Havana',
        body: 'Dock in Havana and slip the silk ashore.',
        portId: 'havana',
        choices: [
          {
            id: 'slip',
            label: 'Make the drop',
            require: { op: 'has_cargo', goodId: 'smuggled_silk', amount: 5 },
            effects: [
              { op: 'add_cargo', goodId: 'smuggled_silk', amount: -5 },
              { op: 'add_gold', amount: 200 },
              { op: 'add_notoriety', amount: 6 },
              { op: 'add_fame', amount: 4 },
              { op: 'add_skill', skill: 'commerce', amount: 1 },
              { op: 'complete_quest', questId: 'smugglers_run' },
              { op: 'log', text: 'Silk gone, purse heavy. Customs slept.', tone: 'good' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'old_rival',
    name: 'Old Rival',
    summary: 'Settle a score in Cartagena’s roadstead.',
    offerWhen: {
      op: 'and',
      of: [
        { op: 'quest_not_started', questId: 'old_rival' },
        { op: 'week_gte', week: 3 },
      ],
    },
    offerPortId: 'cartagena',
    offerText: 'Your old rival anchors outside Cartagena, flying colors that mock you.',
    acceptEffects: [
      { op: 'start_quest', questId: 'old_rival' },
      { op: 'set_flag', key: 'rival_waiting', value: true },
      { op: 'log', text: 'Quest begun: Old Rival.', tone: 'story' },
    ],
    steps: [
      {
        title: 'Face Them',
        body: 'Choose how the legend ends — steel, coin, or silence.',
        portId: 'cartagena',
        choices: [
          {
            id: 'fight',
            label: 'Challenge them at sea',
            effects: [
              { op: 'set_flag', key: 'force_rival_fight', value: true },
              { op: 'advance_quest', questId: 'old_rival' },
              { op: 'log', text: 'You clear for action against your rival.', tone: 'story' },
            ],
          },
          {
            id: 'bribe',
            label: 'Buy their silence (80 gold)',
            require: { op: 'gold_gte', amount: 80 },
            effects: [
              { op: 'add_gold', amount: -80 },
              { op: 'add_fame', amount: 2 },
              { op: 'add_trait', traitId: 'silver_tongue' },
              { op: 'complete_quest', questId: 'old_rival' },
              { op: 'log', text: 'Coin ends the feud — for now.', tone: 'neutral' },
            ],
          },
        ],
      },
      {
        title: 'Rival Defeated',
        body: 'Their colors strike. The Caribbean feels wider.',
        choices: [
          {
            id: 'boast',
            label: 'Claim the glory',
            effects: [
              { op: 'add_fame', amount: 12 },
              { op: 'add_notoriety', amount: 5 },
              { op: 'add_trait', traitId: 'ambitious' },
              { op: 'complete_quest', questId: 'old_rival' },
              { op: 'log', text: 'Old Rival ends in powder smoke and song.', tone: 'good' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'absolution',
    name: 'Absolution',
    summary: 'Seek pardon and scrub notoriety in a churchyard.',
    offerWhen: {
      op: 'and',
      of: [
        { op: 'quest_not_started', questId: 'absolution' },
        { op: 'notoriety_gte', amount: 15 },
      ],
    },
    offerPortId: 'havana',
    offerText: 'A priest offers intercession — expensive, public, and almost sincere.',
    acceptEffects: [
      { op: 'start_quest', questId: 'absolution' },
      { op: 'log', text: 'Quest begun: Absolution.', tone: 'story' },
    ],
    steps: [
      {
        title: 'Kneel and Pay',
        body: 'Donate 100 gold and endure the sermon.',
        portId: 'havana',
        choices: [
          {
            id: 'kneel',
            label: 'Seek absolution (100 gold)',
            require: { op: 'gold_gte', amount: 100 },
            effects: [
              { op: 'add_gold', amount: -100 },
              { op: 'add_notoriety', amount: -20 },
              { op: 'add_reputation', nation: 'spain', amount: 15 },
              { op: 'add_trait', traitId: 'pious' },
              { op: 'remove_trait', traitId: 'marked_man' },
              { op: 'complete_quest', questId: 'absolution' },
              { op: 'log', text: 'Bells ring. Your name softens — a little.', tone: 'good' },
            ],
          },
        ],
      },
    ],
  },
]

export const QUEST_BY_ID = Object.fromEntries(QUESTS.map((q) => [q.id, q])) as Record<
  string,
  QuestDef
>
