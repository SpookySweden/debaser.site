/**
 * FIND A BUILD (SPEC-leaguebot-builds.md, push 1): U.GG's per-champion stats file ("overview") read into builds, the patch
 * names the three sources use, and the thin-patch rule. Pure, and with no runtime import, so the per-patch script on
 * SERVER (`scripts/leaguebot-builds.mjs`) and the check run this very file with Node's own TypeScript reading.
 *
 * The file, as fetched on 2026-12-05 (Ahri, 16_23, 513 KB): region -> rank -> role -> [entry, updated]. Region 12 is the
 * whole world. Ranks are U.GG's numbers (checked by adding up: every "and above" group is exactly the sum of its single
 * ranks). Roles: 1 jungle, 2 support, 3 bottom, 4 top, 5 mid. An entry has 13 slots; the ones read here:
 *   0 runes [games, wins, primary path, second path, [6 runes]]   1 spells [games, wins, [2 spells]]
 *   2 start [games, wins, [items]]   3 core [games, wins, [3 items]]   4 skills [games, wins, [18 letters], "QWE"]
 *   5 later items [[4th: [item, wins, games] ...], [5th ...], [6th ...], ...]   6 [wins, games]   8 shards [games, wins, ["id" x3]]
 */

import type { RankId } from '../champion-minutes';
import type { Lane } from '../types';
import type { CardNotes } from './patch-notes';
import type { BuildTag } from './tags';

/** U.GG's rank numbers for the ranks LEAGUEBOT offers (`RANKS` in champion-minutes.ts). */
export const UGG_RANK_NUMBER: Record<RankId, number> = {
  iron: 12,
  bronze: 7,
  silver: 6,
  gold: 5,
  platinum: 4,
  emerald: 16,
  diamond: 3,
  master: 2,
  grandmaster: 13,
  challenger: 1,
  emerald_plus: 17,
};
/** U.GG's role numbers (the same as the champion minutes' damage split). */
export const UGG_LANE_NUMBER: Record<Lane, number> = { JUNGLE: 1, SUPPORT: 2, BOTTOM: 3, TOP: 4, MID: 5 };
/** U.GG's whole-world region. */
export const UGG_WORLD = 12;
/** Under this many games for a champion, lane and rank, a patch is too thin to trust (the SPEC's number). */
export const THIN_GAMES = 1000;

// ---------- patch names ----------
// Riot calls a patch 26.23; Data Dragon 16.23.1; U.GG 16_23. One mapping, both ways.

const DDRAGON_PATCH = /^(\d+)\.(\d+)\.\d+$/;
const UGG_PATCH = /^(\d+)_(\d+)$/;
const RIOT_PATCH = /^(\d+)\.(\d+)$/;

/** "16.23.1" -> "16_23"; null for anything else. */
export function uggOfDdragon(ddragon: string): string | null {
  const m = DDRAGON_PATCH.exec(ddragon);
  return m ? `${Number(m[1])}_${Number(m[2])}` : null;
}
/** "16_23" -> "16.23.1" (Data Dragon's first build of a patch). */
export function ddragonOfUgg(ugg: string): string | null {
  const m = UGG_PATCH.exec(ugg);
  return m ? `${Number(m[1])}.${Number(m[2])}.1` : null;
}
/** "16_23" -> "26.23", as Riot and the players say it (the season number is ten more than Data Dragon's). */
export function riotOfUgg(ugg: string): string | null {
  const m = UGG_PATCH.exec(ugg);
  return m ? `${Number(m[1]) + 10}.${Number(m[2])}` : null;
}
/** "26.23" -> "16_23". */
export function uggOfRiot(riot: string): string | null {
  const m = RIOT_PATCH.exec(riot);
  return m && Number(m[1]) > 10 ? `${Number(m[1]) - 10}_${Number(m[2])}` : null;
}
const order = (ugg: string) => {
  const m = UGG_PATCH.exec(ugg);
  return m ? Number(m[1]) * 1000 + Number(m[2]) : -1;
};
/** The patch before this one among those U.GG lists (a season's last patch number isn't fixed, so it is looked up). */
export function previousUgg(current: string, known: readonly string[]): string | null {
  const at = order(current);
  let best: string | null = null;
  for (const each of known) if (order(each) >= 0 && order(each) < at && (best === null || order(each) > order(best))) best = each;
  return best;
}
/** The newest patch U.GG lists. */
export function newestUgg(known: readonly string[]): string | null {
  let best: string | null = null;
  for (const each of known) if (order(each) >= 0 && (best === null || order(each) > order(best))) best = each;
  return best;
}

// ---------- the file, cut down ----------

/** One raw entry as U.GG gives it (slots 0-8; the rest is dropped when the file is cut down). */
export type RawEntry = unknown[];
/** What the per-patch script keeps of one champion's file: the world, LEAGUEBOT's ranks, every lane. About 60 KB. */
export type BuildSlice = { ugg: string; championId: number; updated: string | null; entries: Partial<Record<Lane, Partial<Record<RankId, RawEntry>>>> };

type Json = Record<string, unknown>;
const LANE_LIST: readonly Lane[] = ['TOP', 'JUNGLE', 'MID', 'BOTTOM', 'SUPPORT'];

/** U.GG's whole file cut down to what the site reads. Null when the file holds no world builds at all. */
export function sliceOverview(file: unknown, ugg: string, championId: number): BuildSlice | null {
  const world = file && typeof file === 'object' ? ((file as Json)[String(UGG_WORLD)] as Json | undefined) : undefined;
  if (!world || typeof world !== 'object') return null;
  const entries: BuildSlice['entries'] = {};
  let updated: string | null = null;
  let any = false;
  for (const lane of LANE_LIST) {
    for (const [rank, number] of Object.entries(UGG_RANK_NUMBER) as [RankId, number][]) {
      const cell = (world[String(number)] as Json | undefined)?.[String(UGG_LANE_NUMBER[lane])];
      if (!Array.isArray(cell) || !Array.isArray(cell[0])) continue;
      (entries[lane] ??= {})[rank] = (cell[0] as unknown[]).slice(0, 9);
      if (typeof cell[1] === 'string' && (updated === null || cell[1] > updated)) updated = cell[1];
      any = true;
    }
  }
  return any ? { ugg, championId, updated, entries } : null;
}

// ---------- one entry, read ----------

export type Tally = { games: number; wins: number };
export type ItemChoice = Tally & { item: number };
/** A champion's most played build for one lane and rank on one patch. */
export type FoundBuild = Tally & {
  runes: Tally & { primary: number; secondary: number; perks: number[] };
  shards: Tally & { ids: number[] };
  spells: Tally & { ids: number[] };
  start: Tally & { items: number[] };
  core: Tally & { items: number[] };
  skills: Tally & { order: string[]; max: string[] };
  /** The 4th, 5th and 6th item's most played choices, each best first. */
  later: ItemChoice[][];
};

const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : NaN);
const ids = (v: unknown): number[] | null => (Array.isArray(v) && v.every((x) => Number.isInteger(Number(x)) && Number(x) > 0) ? v.map(Number) : null);
const tally = (slot: unknown): Tally | null => {
  if (!Array.isArray(slot)) return null;
  const games = count(slot[0]);
  const wins = count(slot[1]);
  return Number.isNaN(games) || Number.isNaN(wins) || wins > games ? null : { games, wins };
};

/**
 * One raw entry into a build; null when its shape isn't the one recorded (U.GG changed its file: the page then says it
 * has no build rather than showing a wrong one). A part with no games (an empty slot) reads as empty, not wrong.
 */
export function readEntry(raw: unknown): FoundBuild | null {
  if (!Array.isArray(raw) || raw.length < 9) return null;
  const overall = Array.isArray(raw[6]) ? { wins: count(raw[6][0]), games: count(raw[6][1]) } : null;
  if (!overall || Number.isNaN(overall.games) || Number.isNaN(overall.wins) || overall.wins > overall.games) return null;
  const r = raw[0] as unknown[];
  const runes = tally(r);
  const perks = ids(r?.[4]);
  const spells = tally(raw[1]);
  const spellIds = ids((raw[1] as unknown[])?.[2]);
  const start = tally(raw[2]);
  const startItems = ids((raw[2] as unknown[])?.[2]);
  const core = tally(raw[3]);
  const coreItems = ids((raw[3] as unknown[])?.[2]);
  const skills = tally(raw[4]);
  const s = raw[4] as unknown[];
  const order = Array.isArray(s?.[2]) && s[2].every((x) => x === 'Q' || x === 'W' || x === 'E' || x === 'R') ? (s[2] as string[]) : null;
  const max = typeof s?.[3] === 'string' && /^[QWE]{0,3}$/.test(s[3]) ? s[3].split('') : null;
  const shards = tally(raw[8]);
  const shardIds = ids((raw[8] as unknown[])?.[2]);
  if (!runes || !perks || !spells || !spellIds || !start || !startItems || !core || !coreItems || !skills || !order || !max || !shards || !shardIds) return null;
  const later = Array.isArray(raw[5])
    ? (raw[5] as unknown[]).slice(0, 3).map((options) =>
        Array.isArray(options)
          ? options
              .map((o) => (Array.isArray(o) ? { item: Number(o[0]), wins: count(o[1]), games: count(o[2]) } : null))
              .filter((o): o is ItemChoice => o !== null && Number.isInteger(o.item) && o.item > 0 && !Number.isNaN(o.games) && !Number.isNaN(o.wins) && o.wins <= o.games)
              .sort((a, b) => b.games - a.games)
          : [],
      )
    : [];
  return {
    ...overall,
    runes: { ...runes, primary: Number(r[2]), secondary: Number(r[3]), perks },
    shards: { ...shards, ids: shardIds },
    spells: { ...spells, ids: spellIds },
    start: { ...start, items: startItems },
    core: { ...core, items: coreItems },
    skills: { ...skills, order, max },
    later,
  };
}

/** The build for one lane and rank from a cut-down file, or null. */
export function buildOf(slice: BuildSlice | null, lane: Lane, rank: RankId): FoundBuild | null {
  return slice ? readEntry(slice.entries[lane]?.[rank]) : null;
}

// ---------- the thin-patch rule ----------

/** Which patch a card opens on: this one, unless it has too few games and last patch has more. */
export type PatchPick = { open: 'current' | 'previous'; thin: boolean };
export function pickPatch(current: FoundBuild | null, previous: FoundBuild | null, least = THIN_GAMES): PatchPick {
  const thin = !current || current.games < least;
  return { open: thin && previous !== null && previous.games > (current?.games ?? 0) ? 'previous' : 'current', thin };
}

// ---------- the route's answer ----------

/** One patch's build for the card: U.GG's patch name, Riot's, and the build (null: U.GG has none for this lane and rank). */
export type PatchBuild = { ugg: string; riot: string; updated: string | null; build: FoundBuild | null };

/**
 * What /api/leaguebot/builds answers. `none`: no builds have been read on SERVER yet, or none for this champion.
 * `found`: this patch's build and last patch's, and which one the card opens on (the thin-patch rule).
 */
export type BuildsAnswer =
  | { kind: 'none'; why: 'not-read' | 'no-champion' }
  | { kind: 'found'; championId: number; lane: Lane; rank: RankId; current: PatchBuild; previous: PatchBuild | null; open: 'current' | 'previous'; thin: boolean; notes?: CardNotes | null; tags?: BuildTag[]; said?: string | null };

/** What the per-patch script writes beside the patch folders: which patches the site reads. */
export type BuildsLatest = { current: string; previous: string | null; read: string };

const RANK_IDS = Object.keys(UGG_RANK_NUMBER) as RankId[];

/**
 * The route's decision. The champion must be a number, the lane one of the five, the rank one of the eleven, all
 * checked before any file is opened (the champion's file name is its number, so nothing else can reach the disk).
 * Then this patch's and last patch's files are read through `slice` and the card's patch is picked.
 */
export async function decideBuilds(o: {
  params: { get(name: string): string | null };
  latest: () => Promise<BuildsLatest | null>;
  slice: (ugg: string, championId: number) => Promise<BuildSlice | null>;
}): Promise<{ status: number; body: BuildsAnswer | { error: string } }> {
  const raw = o.params.get('champion');
  const championId = raw !== null && /^\d{1,4}$/.test(raw) && Number(raw) > 0 ? Number(raw) : null;
  const lane = o.params.get('lane') as Lane | null;
  const rank = o.params.get('rank') as RankId | null;
  if (championId === null) return { status: 400, body: { error: 'That is not a champion LEAGUEBOT knows.' } };
  if (lane === null || !LANE_LIST.includes(lane)) return { status: 400, body: { error: 'That is not a lane LEAGUEBOT knows.' } };
  if (rank === null || !RANK_IDS.includes(rank)) return { status: 400, body: { error: 'That is not a rank LEAGUEBOT knows.' } };
  const latest = await o.latest();
  if (!latest) return { status: 200, body: { kind: 'none', why: 'not-read' } };
  const [now, before] = await Promise.all([o.slice(latest.current, championId), latest.previous ? o.slice(latest.previous, championId) : Promise.resolve(null)]);
  if (!now && !before) return { status: 200, body: { kind: 'none', why: 'no-champion' } };
  const current = buildOf(now, lane, rank);
  const previous = buildOf(before, lane, rank);
  const pick = pickPatch(current, previous);
  const patchOf = (ugg: string, slice: BuildSlice | null, build: FoundBuild | null): PatchBuild => ({ ugg, riot: riotOfUgg(ugg) ?? ugg, updated: slice?.updated ?? null, build });
  return {
    status: 200,
    body: {
      kind: 'found',
      championId,
      lane,
      rank,
      current: patchOf(latest.current, now, current),
      previous: latest.previous ? patchOf(latest.previous, before, previous) : null,
      open: pick.open,
      thin: pick.thin,
    },
  };
}

/** Wins over games as a percentage with one decimal ("51.8"); a dash with no games. */
export const winRate = (t: Tally): string => (t.games > 0 ? ((t.wins / t.games) * 100).toFixed(1) : '-');
