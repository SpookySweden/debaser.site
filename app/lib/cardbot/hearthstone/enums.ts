/**
 * Hearthstone's numbers and names that CARDBOT reads (SPEC-cardbot.md). Format numbers are the game's FormatType enum
 * as python-hearthstone (HearthSim, MIT, Copyright (c) Jerome Leclanche) and deckstrings both give them; class and
 * rarity names are HearthstoneJSON's `cardClass` and `rarity` strings. More (zones, tags, block types) arrive with the
 * log reader in push 3.
 */

/** FormatType: the number in a deck code and in the log's `DebugPrintGame` line. */
export const FORMATS = { 1: 'WILD', 2: 'STANDARD', 3: 'CLASSIC', 4: 'TWIST' } as const;
export type FormatNumber = keyof typeof FORMATS;
export type FormatName = (typeof FORMATS)[FormatNumber];

export function formatName(n: number): FormatName | null {
  return n in FORMATS ? FORMATS[n as FormatNumber] : null;
}

/** The classes a deck can be, in HearthstoneJSON's spelling, with the word CARDBOT shows (class names stay words). */
export const CLASS_WORDS: Record<string, string> = {
  DEATHKNIGHT: 'DEATH KNIGHT',
  DEMONHUNTER: 'DEMON HUNTER',
  DRUID: 'DRUID',
  HUNTER: 'HUNTER',
  MAGE: 'MAGE',
  PALADIN: 'PALADIN',
  PRIEST: 'PRIEST',
  ROGUE: 'ROGUE',
  SHAMAN: 'SHAMAN',
  WARLOCK: 'WARLOCK',
  WARRIOR: 'WARRIOR',
  NEUTRAL: 'NEUTRAL',
};

export function classWord(cardClass: string | null | undefined): string {
  if (!cardClass) return 'UNKNOWN CLASS';
  return CLASS_WORDS[cardClass] ?? cardClass.replace(/_/g, ' ');
}

export type Rarity = 'FREE' | 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
export const RARITIES: readonly Rarity[] = ['FREE', 'COMMON', 'RARE', 'EPIC', 'LEGENDARY'];

export function rarityOf(value: unknown): Rarity | null {
  return typeof value === 'string' && (RARITIES as readonly string[]).includes(value) ? (value as Rarity) : null;
}
