/**
 * A player's rune page in a LIVE game (R1201-38 part C; Luke, 2026-12-01: "have assumed runes for enemy combatants in
 * live games"). The live answer carries every player's keystone and both paths (the U.GG measure, SPEC-leaguebot-20.md):
 * those are REAL. The other five runes and the three shards are ASSUMED, each marked with where the guess comes from
 * (the coordinator's ruling, 2026-12-01, on four conditions):
 *   - OP.GG's most-played page for the champion in that lane against its lane opponent, read from the matchup guide
 *     the champion panel already asks for when the champion is picked (a host in use, kept on the server, no new ask);
 *     used only where it fits what is REAL: its first-path runes only when its keystone is the real one, its second-path
 *     runes only when its second path is the real one;
 *   - otherwise the usual choice kept by hand below, for that keystone and that second path.
 * Every rune guessed is checked against Riot's own rows for the patch (`StaticData.runePaths`): one that is not in its
 * row is left out ("not known"), never shown in the wrong place. Pure: no fetch, no storage.
 */

import type { LivePlayer, MatchupGuide } from '../live-types';
import { RUNE_NUMBERS_PATCH } from './rune-numbers';
import { LESSER_ROWS, SECOND_RUNES, SHARD_ROWS, type RunePath } from './rune-page';

/** REAL: the game says so. OPGG: OP.GG's most-played page. KEPT: the usual choice kept by hand below. */
export type RuneMark = 'real' | 'opgg' | 'kept';
export type Placed = { id: number; mark: RuneMark };

export type LivePage = {
  /** REAL from the live answer; OP.GG's only when the answer had none and the guide's first path is the real one. */
  keystone: Placed | null;
  primary: number;
  secondary: number;
  /** One per row of the first path, in order; null where nothing that fits is known. */
  minors: (Placed | null)[];
  /** Up to two, from two rows of the second path. */
  second: Placed[];
  /** One per shard row; null where nothing that fits is known. */
  shards: (Placed | null)[];
};

/** The patch the usual choices below were read on (the rune table's). */
export const KEPT_PATCH = RUNE_NUMBERS_PATCH;

/** The usual three runes below each keystone, one per row, kept by hand (a guess's last resort, marked so). */
export const KEPT_MINORS: Readonly<Record<number, readonly [number, number, number]>> = {
  // Precision: Press the Attack, Lethal Tempo, Fleet Footwork, Conqueror
  8005: [9111, 9104, 8014],
  8008: [9111, 9104, 8299],
  8021: [9111, 9104, 8014],
  8010: [9111, 9104, 8299],
  // Domination: Electrocute, Dark Harvest, Hail of Blades
  8112: [8139, 8140, 8106],
  8128: [8126, 8140, 8135],
  9923: [8126, 8140, 8135],
  // Sorcery: Summon Aery, Arcane Comet, Stormraider's Surge, Deathfire Touch
  8214: [8226, 8210, 8237],
  8229: [8226, 8210, 8237],
  8230: [8275, 8234, 8232],
  8992: [8226, 8210, 8237],
  // Resolve: Grasp of the Undying, Aftershock, Guardian
  8437: [8446, 8444, 8451],
  8439: [8463, 8473, 8242],
  8465: [8463, 8473, 8453],
  // Inspiration: Glacial Augment, Unsealed Spellbook, First Strike
  8351: [8304, 8345, 8347],
  8360: [8304, 8345, 8347],
  8369: [8321, 8313, 8347],
};

/** The usual two runes taken from each path when it is the second one, kept by hand. */
export const KEPT_SECOND: Readonly<Record<number, readonly [number, number]>> = {
  8000: [9111, 9104],
  8100: [8139, 8106],
  8200: [8226, 8210],
  8300: [8304, 8347],
  8400: [8473, 8451],
};

/** The usual shards: adaptive force, adaptive force, health. */
export const KEPT_SHARDS: readonly [number, number, number] = [5008, 5008, 5011];

/** Which row of the path a rune sits in (0 = the keystones), or -1 when it is not in that path this patch. */
export function rowIn(paths: readonly RunePath[], pathId: number, runeId: number): number {
  const path = paths.find((p) => p.id === pathId);
  return path ? path.rows.findIndex((row) => row.some((rune) => rune.id === runeId)) : -1;
}

type PlayerRunes = Pick<LivePlayer, 'keystone' | 'primaryStyle' | 'subStyle'>;

/**
 * The page to show for a player in a live game, or null when the game did not say which two paths they took (then
 * nothing is guessed at all). `guide` is OP.GG's most-played page from the matchup guide, or null when there is none.
 */
export function livePage(player: PlayerRunes, guide: MatchupGuide['runes'] | null, paths: readonly RunePath[]): LivePage | null {
  const primary = player.primaryStyle;
  const secondary = player.subStyle;
  if (primary === null || secondary === null || primary <= 0 || secondary <= 0 || primary === secondary) return null;
  const firstFits = guide !== null && guide.primaryStyle === primary;
  const secondFits = guide !== null && guide.subStyle === secondary;

  let keystone: Placed | null = null;
  if (player.keystone !== null && player.keystone > 0) keystone = { id: player.keystone, mark: 'real' };
  else if (firstFits && guide.primary[0] !== undefined && rowIn(paths, primary, guide.primary[0]) === 0) keystone = { id: guide.primary[0], mark: 'opgg' };
  // OP.GG's first-path runes go with its keystone: used only when that keystone is this player's.
  const opggFirst = firstFits && keystone !== null && guide.primary[0] === keystone.id;

  const minors: (Placed | null)[] = [];
  for (let row = 1; row <= LESSER_ROWS; row += 1) {
    const fromOpgg = opggFirst ? guide.primary.slice(1).find((id) => rowIn(paths, primary, id) === row) : undefined;
    const kept = keystone ? KEPT_MINORS[keystone.id]?.[row - 1] : undefined;
    if (fromOpgg !== undefined) minors.push({ id: fromOpgg, mark: 'opgg' });
    else if (kept !== undefined && rowIn(paths, primary, kept) === row) minors.push({ id: kept, mark: 'kept' });
    else minors.push(null);
  }

  const second: Placed[] = [];
  const usedRows = new Set<number>();
  const take = (id: number, mark: RuneMark) => {
    const row = rowIn(paths, secondary, id);
    if (second.length < SECOND_RUNES && row >= 1 && !usedRows.has(row)) {
      usedRows.add(row);
      second.push({ id, mark });
    }
  };
  if (secondFits) for (const id of guide.secondary) take(id, 'opgg');
  for (const id of KEPT_SECOND[secondary] ?? []) take(id, 'kept');

  const shards = SHARD_ROWS.map((row, i): Placed | null => {
    const fromOpgg = opggFirst ? guide.shards[i] : undefined;
    if (fromOpgg !== undefined && row.some((s) => s.id === fromOpgg)) return { id: fromOpgg, mark: 'opgg' };
    const kept = KEPT_SHARDS[i];
    return row.some((s) => s.id === kept) ? { id: kept, mark: 'kept' } : null;
  });

  return { keystone, primary, secondary, minors, second, shards };
}

/** Every rune and shard on the page with the given mark, in page order (for the marked lines). */
export function marked(page: LivePage, mark: RuneMark): { id: number; shard: boolean }[] {
  const runes = [page.keystone, ...page.minors, ...page.second].filter((p): p is Placed => p !== null && p.mark === mark).map((p) => ({ id: p.id, shard: false }));
  const shards = page.shards.filter((p): p is Placed => p !== null && p.mark === mark).map((p) => ({ id: p.id, shard: true }));
  return [...runes, ...shards];
}

/** How many places on the page nothing fitting is known for. */
export const unknownPlaces = (page: LivePage) =>
  (page.keystone === null ? 1 : 0) + page.minors.filter((p) => p === null).length + (SECOND_RUNES - page.second.length) + page.shards.filter((p) => p === null).length;
