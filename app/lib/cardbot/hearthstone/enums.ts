/**
 * Hearthstone's numbers and names that CARDBOT reads (SPEC-cardbot.md). Format numbers are the game's FormatType enum
 * as python-hearthstone (HearthSim, MIT, Copyright (c) Jerome Leclanche) and deckstrings both give them; class and
 * rarity names are HearthstoneJSON's `cardClass` and `rarity` strings. Zones, tags and block types (push 3) are below.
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

/*
 * The log's own numbers (push 3), from python-hearthstone's `hearthstone/enums.py` (MIT, read 2026-12-06). The log
 * writes a tag, a zone or a card type by name when the game knows the name and by number otherwise, so the reader turns
 * every number it uses back into its name here.
 */

/** GameTag: the tags the match reader uses, number -> name. */
export const TAG_NAMES: Record<number, string> = {
  17: 'PLAYSTATE',
  19: 'STEP',
  20: 'TURN',
  23: 'CURRENT_PLAYER',
  24: 'FIRST_PLAYER',
  27: 'HERO_ENTITY',
  28: 'MAXHANDSIZE',
  30: 'PLAYER_ID',
  49: 'ZONE',
  50: 'CONTROLLER',
  199: 'CLASS',
  202: 'CARDTYPE',
  204: 'STATE',
  219: 'SECRET',
  313: 'CREATOR',
  385: 'DISPLAYED_CREATOR',
  462: 'QUEST',
  1284: 'CREATOR_DBID',
  1565: 'COPIED_FROM_ENTITY_ID',
  1725: 'QUESTLINE',
  1749: 'SIGIL',
  2311: 'OBJECTIVE',
};

/** Zone. */
export const ZONES: Record<number, string> = { 1: 'PLAY', 2: 'DECK', 3: 'HAND', 4: 'GRAVEYARD', 5: 'REMOVEDFROMGAME', 6: 'SETASIDE', 7: 'SECRET' };

/** CardType. */
export const CARD_TYPES: Record<number, string> = {
  1: 'GAME',
  2: 'PLAYER',
  3: 'HERO',
  4: 'MINION',
  5: 'SPELL',
  6: 'ENCHANTMENT',
  7: 'WEAPON',
  10: 'HERO_POWER',
  39: 'LOCATION',
};

/** CardClass, number -> HearthstoneJSON's spelling (so `classWord` reads it). */
export const CARD_CLASSES: Record<number, string> = {
  1: 'DEATHKNIGHT',
  2: 'DRUID',
  3: 'HUNTER',
  4: 'MAGE',
  5: 'PALADIN',
  6: 'PRIEST',
  7: 'ROGUE',
  8: 'SHAMAN',
  9: 'WARLOCK',
  10: 'WARRIOR',
  12: 'NEUTRAL',
  14: 'DEMONHUNTER',
};

/** BlockType (the old `ACTION_START` lines call it SubType). */
export const BLOCK_TYPES: Record<number, string> = {
  1: 'ATTACK',
  2: 'JOUST',
  3: 'POWER',
  5: 'TRIGGER',
  6: 'DEATHS',
  7: 'PLAY',
  8: 'FATIGUE',
  9: 'RITUAL',
  10: 'REVEAL_CARD',
  11: 'GAME_RESET',
  12: 'MOVE_MINION',
  13: 'DECK_ACTION',
};

/** PlayState: how a player's match ended. */
export const PLAY_STATES: Record<number, string> = { 1: 'PLAYING', 4: 'WON', 5: 'LOST', 6: 'TIED', 7: 'DISCONNECTED', 8: 'CONCEDED' };

/** A value the log wrote by name or by number, as its name. */
export function named(value: string, names: Record<number, string>): string {
  return /^\d+$/.test(value) ? (names[Number(value)] ?? value) : value;
}

/** GameType, from the `DebugPrintGame` line, as CARDBOT words it; and whether LIVE follows that kind of game (check A7). */
export type GameMode = { mode: string; tracked: boolean };

export function gameMode(gameType: string): GameMode {
  const t = gameType.replace(/^GT_/, '');
  if (t.startsWith('BATTLEGROUNDS')) return { mode: 'BATTLEGROUNDS', tracked: false };
  if (t.startsWith('MERCENARIES')) return { mode: 'MERCENARIES', tracked: false };
  if (t.startsWith('HEARTHSTONE_DUOS')) return { mode: 'DUOS', tracked: false };
  const words: Record<string, string> = {
    RANKED: 'RANKED',
    CASUAL: 'CASUAL',
    VS_FRIEND: 'FRIENDLY CHALLENGE',
    VS_AI: 'PRACTICE',
    TUTORIAL: 'TUTORIAL',
    ARENA: 'ARENA',
    UNDERGROUND_ARENA: 'ARENA',
    ARENA_PLAYER_VS_AI: 'ARENA',
    UNDERGROUND_ARENA_PLAYER_VS_AI: 'ARENA',
    TAVERNBRAWL: 'TAVERN BRAWL',
    TB_1P_VS_AI: 'TAVERN BRAWL',
    TB_2P_COOP: 'TAVERN BRAWL',
    FSG_BRAWL: 'TAVERN BRAWL',
    FSG_BRAWL_VS_FRIEND: 'TAVERN BRAWL',
    FSG_BRAWL_1P_VS_AI: 'TAVERN BRAWL',
    FSG_BRAWL_2P_COOP: 'TAVERN BRAWL',
    PVPDR: 'DUELS',
    PVPDR_PAID: 'DUELS',
  };
  return { mode: words[t] ?? t.replace(/_/g, ' '), tracked: true };
}
