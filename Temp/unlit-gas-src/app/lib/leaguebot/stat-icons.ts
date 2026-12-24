/**
 * Riot's own small icons for the stats LEAGUEBOT names (SPEC-leaguebot-20.md, push 0; Luke, 2026-12-01: "it needs to add
 * icons to the stats"). Loaded straight from Community Dragon, the mirror of Riot's game files the rank crests already
 * come from, and never copied into `assets/` (the LEAGUEBOT exception in `.claude/rules/art.md`).
 *
 * One table: a stat's word, as LEAGUEBOT prints it, to one icon. A word Riot has no icon for is not in the table and
 * keeps its word alone (`NO_STAT_ICON` lists the ones left out on purpose). The word is always printed: the icon only
 * sits before it. Pure: no React, no fetch.
 */

import { CDRAGON_HOST } from './static-data';

const PLUGINS = `https://${CDRAGON_HOST}/latest/plugins`;
/** The stat panel's own icons, 20 by 20. */
const PANEL = `${PLUGINS}/rcp-be-lol-game-data/global/default/assets/ux/fonts/texticons/lol/statsicon`;
/** The end-of-game scoreboard's icons. */
const SCOREBOARD = `${PLUGINS}/rcp-fe-lol-postgame/global/default`;
/** The match history's icons: objectives and kills. */
const HISTORY = `${PLUGINS}/rcp-fe-lol-match-history/global/default`;
/** The minimap's icons: the void grubs (the match history's own grub file is a strip of several pictures). */
const MINIMAP = `https://${CDRAGON_HOST}/latest/game/assets/ux/minimap/icons`;

export const STAT_ICONS = {
  attackDamage: `${PANEL}/scalead.png`,
  abilityPower: `${PANEL}/scaleap.png`,
  health: `${PANEL}/scalehealth.png`,
  armour: `${PANEL}/scalearmor.png`,
  magicResist: `${PANEL}/scalemr.png`,
  attackSpeed: `${PANEL}/scaleas.png`,
  moveSpeed: `${PANEL}/scalems.png`,
  abilityHaste: `${PANEL}/scaleah.png`,
  mana: `${PANEL}/scalemana.png`,
  crit: `${PANEL}/scalecrit.png`,
  armourPen: `${PANEL}/scaleapen.png`,
  magicPen: `${PANEL}/scalempen.png`,
  level: `${PANEL}/scalelevel.png`,
  cooldown: `${PANEL}/scalecooldown.png`,
  range: `${PANEL}/scalerange.png`,
  gold: `${SCOREBOARD}/scoreboard-coins-icon.svg`,
  kda: `${SCOREBOARD}/scoreboard-kda-icon.svg`,
  cs: `${SCOREBOARD}/scoreboard-stat-switcher-minions-slain.svg`,
  damage: `${SCOREBOARD}/scoreboard-sword-icon.svg`,
  damageTaken: `${SCOREBOARD}/scoreboard-stat-switcher-shield.svg`,
  vision: `${SCOREBOARD}/scoreboard-stat-switcher-eye.svg`,
  clock: `${SCOREBOARD}/clock-icon.svg`,
  kills: `${HISTORY}/kills.png`,
  tower: `${HISTORY}/tower-100.png`,
  dragon: `${HISTORY}/dragon-100.png`,
  baron: `${HISTORY}/baron-100.png`,
  herald: `${HISTORY}/herald-100.png`,
  grubs: `${MINIMAP}/grub.png`,
  inhibitor: `${HISTORY}/inhibitor-100.png`,
} as const;

export type StatIconKey = keyof typeof STAT_ICONS;

/**
 * Riot drew nearly all of these pale, for its dark client, so each sits on a black chip. The few it drew dark sit on a
 * white one. (Seen by eye on the sheet `node scripts/drive-leaguebot-20.cjs --icons-live --sheet` draws.)
 */
export const DARK_STAT_ICONS: readonly StatIconKey[] = ['vision'];

/** The words LEAGUEBOT prints, in capitals, and the icon each one takes. */
const WORDS: Record<string, StatIconKey> = {
  'ATTACK DAMAGE': 'attackDamage',
  'ABILITY POWER': 'abilityPower',
  HEALTH: 'health',
  ARMOUR: 'armour',
  'MAGIC RESIST': 'magicResist',
  'ATTACK SPEED': 'attackSpeed',
  'MOVE SPEED': 'moveSpeed',
  'ABILITY HASTE': 'abilityHaste',
  MANA: 'mana',
  'CRIT CHANCE': 'crit',
  LETHALITY: 'armourPen',
  'ARMOUR PEN': 'armourPen',
  'MAGIC PEN': 'magicPen',
  LEVEL: 'level',
  COOLDOWN: 'cooldown',
  RANGE: 'range',
  GOLD: 'gold',
  'GOLD/MIN': 'gold',
  'GOLD A MINUTE': 'gold',
  KDA: 'kda',
  'K/D/A': 'kda',
  'K / D': 'kda',
  KILLS: 'kills',
  CS: 'cs',
  'CS/MIN': 'cs',
  'CS A MINUTE': 'cs',
  DAMAGE: 'damage',
  'DAMAGE A MINUTE': 'damage',
  'DAMAGE TAKEN': 'damageTaken',
  VISION: 'vision',
  'VISION/MIN': 'vision',
  'VISION A MINUTE': 'vision',
  'MIN A GAME': 'clock',
  'GAME CLOCK': 'clock',
  'GAME MINUTE': 'clock',
  TOWER: 'tower',
  TOWERS: 'tower',
  DRAGON: 'dragon',
  DRAGONS: 'dragon',
  'FIRST DRAGON': 'dragon',
  BARON: 'baron',
  BARONS: 'baron',
  'BARON NASHOR': 'baron',
  'RIFT HERALD': 'herald',
  'VOID GRUBS': 'grubs',
  INHIBITOR: 'inhibitor',
  INHIBITORS: 'inhibitor',
};

/**
 * Stats LEAGUEBOT prints that Riot has no icon for (or whose nearest icon means something else): each keeps its word
 * alone. Lanes are here by a default taken in SPEC-leaguebot-20.md: Riot has lane icons, but a lane is not a stat.
 */
export const NO_STAT_ICON: readonly string[] = [
  'WIN RATE',
  'WIN',
  'DEATHS',
  'DEATHS A GAME',
  'KILL PART.',
  'K.P.',
  'KILL PARTICIPATION',
  'KILL SHARE',
  'LP',
  'GAMES',
  'FORM',
  'XP',
  'FIRST BACK',
  'CHAMPIONS',
  'SHORT / LONG',
  'COST',
  'USUAL LANE',
  'LANE',
  'NEXT OBJECTIVE',
];

/** `Rift Herald (leaves at 19:45)` and `gold a minute` read as `RIFT HERALD` and `GOLD A MINUTE`. */
const plain = (label: string) =>
  label
    .toUpperCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Which icon a printed stat word takes, or null when it keeps its word alone. `GOLD AT 10:00` takes GOLD's. */
export function statIconKey(label: string): StatIconKey | null {
  const text = plain(label);
  const exact = WORDS[text];
  if (exact) return exact;
  const at = /^(GOLD|CS|LEVEL) AT \S/.exec(text);
  return at ? WORDS[at[1]] : null;
}

/** The icon's address for a printed stat word, or null. */
export function statIconUrl(label: string): string | null {
  const key = statIconKey(label);
  return key ? STAT_ICONS[key] : null;
}

/** Whether the icon for a printed stat word is one of the few Riot drew dark (it then sits on a white chip). */
export function statIconIsDark(label: string): boolean {
  const key = statIconKey(label);
  return key !== null && DARK_STAT_ICONS.includes(key);
}

/** Every word in the table, for the checks. */
export const STAT_ICON_WORDS: readonly string[] = Object.keys(WORDS);
