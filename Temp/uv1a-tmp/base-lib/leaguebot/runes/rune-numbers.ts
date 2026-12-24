/**
 * What each rune gives, in numbers (R1201-38; SPEC-leaguebot-20.md, "Runes in the stats"). ONE hand-kept table (Luke,
 * 2026-12-01: "Every rune that can be a number, about 45"), read from Riot's own rune text in Data Dragon's
 * `runesReforged.json` for the patch written on it (`RUNE_NUMBERS_PATCH`). The coordinator's ruling: a check fails when
 * Data Dragon's patch is newer than this table's, so a stale number is seen, not silent; each patch may move a few.
 *
 * Three kinds of line:
 * - `gives` / `steps` / `minute` / `levels`: a stat the panel shows (counted, marked FROM RUNES).
 * - `listed`: a number that is not a stat (damage, healing, a shield): said under the panel, never added to a stat.
 * - `none`: no number to count, with the reason in words (it is said as NOT COUNTED).
 * A rune on Riot's list with no line at all is NOT COUNTED too, and the check names it.
 *
 * The stat shards are not in Data Dragon: their numbers are kept by hand beside their names (`SHARD_NUMBERS`), with the
 * table's patch, brought there from Riot's patch notes (see `SHARD_NUMBERS`). Pure data: no fetching, no React.
 */

export const RUNE_NUMBERS_PATCH = '16.23.1';

/** The stats a rune can add to the panel. `adaptive` is Adaptive Force: AP, or 0.6 AD each, whichever the champion leans to. */
export type RuneStat = 'adaptive' | 'hp' | 'hpPct' | 'armor' | 'mr' | 'armorPct' | 'mrPct' | 'asPct' | 'msFlat' | 'msPct' | 'haste' | 'mana';

/** An amount: flat, or from `[at level 1, at level 18]` in a straight line, with a ranged champion's own amount where it differs. */
export type Amount = { flat: number } | { level: [number, number] };
export type Gain = { stat: RuneStat; amount: Amount; ranged?: Amount };

/** A rune whose amount depends on how far it has gone (stacks, souls, biscuits) or on a state (in the river). */
export type Steps = {
  /** What one step is, in the rune's own words: STACKS, BISCUITS EATEN, IN THE RIVER. */
  word: string;
  max: number;
  /** Given for each step taken. */
  each: Gain[];
  /** Given once at the step written (the highest one reached counts, not all of them). */
  at?: { step: number; gives: Gain[] }[];
  /** For a rune with two states (max 1): the words for off and on, said instead of "0 OF 1". */
  states?: [string, string];
  /** A rune that keeps going past `max` says so (Grasp, Overgrowth). */
  beyond?: string;
};

export type RuneLine = {
  id: number;
  /** Riot's name, kept so the check sees a renamed rune. */
  name: string;
  gives?: Gain[];
  steps?: Steps;
  /** Stats from a level on (Transcendence): the highest level reached counts. */
  levels?: { level: number; gives: Gain[] }[];
  /** Time-based: from a game minute on. `table` is Gathering Storm's own: [minute, AP, AD]; its last line is minute 60, where GAME MINUTE stops (MINUTE_MAX), so nothing past it is needed. */
  minute?: { from: number; gives: Gain[]; note?: string } | { table: [number, number, number][] };
  /** A number that is not a stat: `text` is said as it stands, with `[a-b]` worked out at the planner's level. */
  listed?: string;
  /** No number to count, and why, in words. */
  none?: string;
};

const flat = (n: number): Amount => ({ flat: n });
const byLevel = (a: number, b: number): Amount => ({ level: [a, b] });

/** The runes, in Riot's order: Domination, Inspiration, Precision, Resolve, Sorcery. Read on 16.23.1. */
export const RUNE_NUMBERS: readonly RuneLine[] = [
  // Domination
  { id: 8112, name: 'Electrocute', listed: '[70-240] damage (+0.1 bonus AD, +0.05 AP) after 3 hits, every 20 s' },
  { id: 8128, name: 'Dark Harvest', listed: '30 damage +11 a soul (+0.1 bonus AD, +0.05 AP) on a champion below half health' },
  {
    id: 9923,
    name: 'Hail of Blades',
    steps: { word: 'ATTACKING A CHAMPION', max: 1, states: ['NOT ATTACKING', 'ATTACKING'], each: [{ stat: 'asPct', amount: flat(90), ranged: flat(60) }] },
    listed: '[2-20] true damage (+0.12 bonus AD, +0.1 AP) on each of 3 attacks',
  },
  { id: 8126, name: 'Cheap Shot', listed: '[10-45] true damage on a champion whose moving is impaired' },
  { id: 8139, name: 'Taste of Blood', listed: '[16-40] health healed (+0.1 bonus AD, +0.05 AP), every 20 s' },
  { id: 8143, name: 'Sudden Impact', listed: '[20-80] true damage after a dash, blink or leaving stealth' },
  { id: 8137, name: 'Sixth Sense', none: 'wards, not a stat' },
  { id: 8140, name: 'Grisly Mementos', none: 'trinket haste, not on the panel' },
  { id: 8141, name: 'Deep Ward', none: 'wards, not a stat' },
  { id: 8135, name: 'Treasure Hunter', none: 'gold, not a stat' },
  { id: 8105, name: 'Relentless Hunter', steps: { word: 'BOUNTY STACKS', max: 5, each: [{ stat: 'msFlat', amount: flat(8) }] } },
  { id: 8106, name: 'Ultimate Hunter', none: 'haste on the ultimate alone, not on the panel' },
  // Inspiration
  { id: 8351, name: 'Glacial Augment', none: 'a slow, not a stat' },
  { id: 8360, name: 'Unsealed Spellbook', none: 'summoner spells, not a stat' },
  { id: 8369, name: 'First Strike', listed: '7% more damage to champions for 3 s, and gold' },
  { id: 8306, name: 'Hextech Flashtraption', none: 'a blink, not a stat' },
  { id: 8304, name: 'Magical Footwear', minute: { from: 12, gives: [{ stat: 'msFlat', amount: flat(10) }], note: 'the free boots’ extra, from 12:00 (sooner with takedowns)' } },
  { id: 8321, name: 'Cash Back', none: 'gold, not a stat' },
  { id: 8313, name: 'Triple Tonic', none: 'elixirs, for a while only' },
  { id: 8352, name: 'Time Warp Tonic', none: 'potions, not a stat' },
  { id: 8345, name: 'Biscuit Delivery', steps: { word: 'BISCUITS EATEN', max: 3, each: [{ stat: 'hp', amount: flat(30) }] } },
  { id: 8347, name: 'Cosmic Insight', none: 'summoner spell and item haste, not on the panel' },
  { id: 8410, name: 'Approach Velocity', steps: { word: 'CHASING AN IMPAIRED ENEMY', max: 1, states: ['NOT CHASING', 'CHASING'], each: [{ stat: 'msPct', amount: flat(7.5) }] } },
  {
    id: 8316,
    name: 'Jack Of All Trades',
    steps: {
      word: 'STACKS',
      max: 10,
      each: [{ stat: 'haste', amount: flat(1) }],
      at: [
        { step: 5, gives: [{ stat: 'adaptive', amount: flat(8) }] },
        { step: 10, gives: [{ stat: 'adaptive', amount: flat(20) }] },
      ],
    },
  },
  // Precision
  { id: 8005, name: 'Press the Attack', listed: '[40-160] damage after 3 attacks, then 8% more damage until combat ends' },
  {
    id: 8008,
    name: 'Lethal Tempo',
    steps: { word: 'STACKS', max: 6, each: [{ stat: 'asPct', amount: flat(6), ranged: flat(4) }] },
    listed: 'at 6 stacks, [9-30] damage on each attack (ranged [6-24])',
  },
  { id: 8021, name: 'Fleet Footwork', listed: '[15-160] health healed (+0.1 bonus AD, +0.05 AP) by an energised attack' },
  { id: 8010, name: 'Conqueror', steps: { word: 'STACKS', max: 12, each: [{ stat: 'adaptive', amount: byLevel(1.8, 4) }] }, listed: 'at 12 stacks, heals 8% of damage to champions (ranged 5%)' },
  { id: 9101, name: 'Absorb Life', none: 'Riot’s text gives no number this patch' },
  { id: 9111, name: 'Triumph', listed: 'a takedown heals 5% of missing and 2.5% of most health, and 20 gold' },
  { id: 8009, name: 'Presence of Mind', listed: '[6-50] mana back on damaging a champion, every 8 s' },
  { id: 9104, name: 'Legend: Alacrity', gives: [{ stat: 'asPct', amount: flat(3) }], steps: { word: 'LEGEND STACKS', max: 10, each: [{ stat: 'asPct', amount: flat(1.5) }] } },
  { id: 9105, name: 'Legend: Haste', steps: { word: 'LEGEND STACKS', max: 10, each: [{ stat: 'haste', amount: flat(1.5) }] } },
  {
    id: 9103,
    name: 'Legend: Bloodline',
    steps: { word: 'LEGEND STACKS', max: 15, each: [], at: [{ step: 15, gives: [{ stat: 'hp', amount: flat(85) }] }] },
    listed: '0.45% life steal a Legend stack, 6.75% at 15',
  },
  { id: 8014, name: 'Coup de Grace', listed: '8% more damage to champions below 40% health' },
  { id: 8017, name: 'Cut Down', listed: '8% more damage to champions above 60% health' },
  { id: 8299, name: 'Last Stand', listed: '5% to 11% more damage while below 60% health' },
  // Resolve
  {
    id: 8437,
    name: 'Grasp of the Undying',
    steps: { word: 'GRASPS', max: 40, each: [{ stat: 'hp', amount: flat(5), ranged: flat(2) }], beyond: 'it keeps adding past 40' },
    listed: 'damage of 3.5% of most health, and heals 1.3%, every 4 s in combat',
  },
  { id: 8439, name: 'Aftershock', listed: '45 armour and magic resist +75% of bonus resists for 2.5 s, then [25-120] damage' },
  { id: 8465, name: 'Guardian', listed: 'a shield of [40-150] (+20% AP, +6% bonus health) for you and an ally' },
  { id: 8446, name: 'Demolish', listed: '85 damage +28% of most health to a tower (ranged 50 +20%)' },
  { id: 8463, name: 'Font of Life', none: 'Riot’s text gives no number this patch' },
  { id: 8401, name: 'Shield Bash', listed: '[5-30] damage (+2.5% bonus health, +15% of the new shield) after a shield' },
  {
    id: 8429,
    name: 'Conditioning',
    minute: {
      from: 12,
      gives: [
        { stat: 'armor', amount: flat(8) },
        { stat: 'mr', amount: flat(8) },
        { stat: 'armorPct', amount: flat(3) },
        { stat: 'mrPct', amount: flat(3) },
      ],
    },
  },
  { id: 8444, name: 'Second Wind', listed: 'heals 4% of missing health over 10 s after a champion’s damage' },
  { id: 8473, name: 'Bone Plating', listed: '[30-60] less damage from each of a champion’s next 3 hits, every 55 s' },
  {
    id: 8451,
    name: 'Overgrowth',
    steps: { word: 'TIMES 8 MINIONS OR MONSTERS', max: 15, each: [{ stat: 'hp', amount: flat(3) }], at: [{ step: 15, gives: [{ stat: 'hpPct', amount: flat(3.5) }] }], beyond: 'it keeps adding past 120' },
  },
  { id: 8453, name: 'Revitalize', none: 'heal and shield power, not on the panel' },
  {
    id: 8242,
    name: 'Unflinching',
    steps: { word: 'CROWD CONTROLLED', max: 1, states: ['FREE', 'CROWD CONTROLLED'], each: [{ stat: 'armor', amount: flat(10) }, { stat: 'mr', amount: flat(10) }] },
  },
  // Sorcery
  { id: 8214, name: 'Summon Aery', listed: '[10-50] damage or a [20-100] shield (+0.05 AP, +0.1 bonus AD)' },
  { id: 8229, name: 'Arcane Comet', listed: '[15-100] damage (+0.05 AP, +0.1 bonus AD) after an ability hits' },
  { id: 8230, name: "Stormraider's Surge", listed: '48% move speed for 4 s after dealing 25% of a champion’s health in 3 s' },
  { id: 8992, name: 'Deathfire Touch', listed: '[3-12] damage a second (+2.5% AP, +7% bonus AD) from an ability' },
  { id: 8224, name: 'Axiom Arcanist', listed: 'the ultimate does 12% more (8% over an area)' },
  { id: 8226, name: 'Manaflow Band', steps: { word: 'STACKS', max: 10, each: [{ stat: 'mana', amount: flat(25) }] } },
  { id: 8275, name: 'Nimbus Cloak', listed: '15% to 45% move speed for 2 s after a summoner spell' },
  {
    id: 8210,
    name: 'Transcendence',
    levels: [
      { level: 5, gives: [{ stat: 'haste', amount: flat(5) }] },
      { level: 8, gives: [{ stat: 'haste', amount: flat(10) }] },
    ],
  },
  { id: 8234, name: 'Celerity', gives: [{ stat: 'msPct', amount: flat(1) }] },
  {
    id: 8233,
    name: 'Absolute Focus',
    steps: { word: 'ABOVE 70% HEALTH', max: 1, states: ['BELOW 70% HEALTH', 'ABOVE 70% HEALTH'], each: [{ stat: 'adaptive', amount: byLevel(3, 30) }] },
  },
  { id: 8237, name: 'Scorch', listed: '[20-40] damage a second after an ability hits, every 10 s' },
  {
    id: 8232,
    name: 'Waterwalking',
    steps: { word: 'IN THE RIVER', max: 1, states: ['OUT OF THE RIVER', 'IN THE RIVER'], each: [{ stat: 'msFlat', amount: flat(10) }, { stat: 'adaptive', amount: byLevel(13, 30) }] },
  },
  {
    id: 8236,
    name: 'Gathering Storm',
    minute: {
      table: [
        [10, 8, 5],
        [20, 24, 14],
        [30, 48, 29],
        [40, 80, 48],
        [50, 120, 72],
        [60, 168, 101],
      ],
    },
  },
];

/**
 * The stat shards, by id (the ids Riot uses, as `SHARD_ROWS` names them). Data Dragon does not carry them, so their
 * numbers were set out in `SHARDS_PATCH` (14.10) and brought to this table's patch by reading Riot's official patch
 * notes 14.11 to 26.23 (Data Dragon's 16.23) by hand, 2026-12-04 (the coordinator's ruling; Community Dragon stays
 * unread). The only Summoner's Rift shard changes in them: 25.22, Movement Speed 2% to 2.5% and Tenacity and Slow
 * Resist 10% to 15%. Read each new patch's notes when `RUNE_NUMBERS_PATCH` moves.
 */
export const SHARD_NUMBERS: ReadonlyMap<number, Omit<RuneLine, 'id'>> = new Map<number, Omit<RuneLine, 'id'>>([
  [5008, { name: 'Adaptive Force', gives: [{ stat: 'adaptive', amount: flat(9) }] }],
  [5005, { name: 'Attack Speed', gives: [{ stat: 'asPct', amount: flat(10) }] }],
  [5007, { name: 'Ability Haste', gives: [{ stat: 'haste', amount: flat(8) }] }],
  [5010, { name: 'Move Speed', gives: [{ stat: 'msPct', amount: flat(2.5) }] }],
  [5001, { name: 'Health Scaling', gives: [{ stat: 'hp', amount: byLevel(10, 180) }] }],
  [5011, { name: 'Health', gives: [{ stat: 'hp', amount: flat(65) }] }],
  [5013, { name: 'Tenacity and Slow Resist', listed: '15% tenacity and 15% slow resist' }],
]);
export const SHARD_NUMBERS_PATCH = RUNE_NUMBERS_PATCH;

export const RUNE_LINES: ReadonlyMap<number, RuneLine> = new Map(RUNE_NUMBERS.map((line) => [line.id, line]));
