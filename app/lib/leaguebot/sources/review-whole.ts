/**
 * The whole game out of U.GG's match answer (SPEC-leaguebot-20.md, push 1): all ten players at each minute mark, every
 * kill with its place and helpers, and every ward by kind. U.GG numbers the players 1 to 10 (`pid`) in those lists; the
 * names on its per-minute rows say which player a number is, and where a row has no name the game's own order does
 * (team 100 then 200, each top, jungle, mid, bottom, support).
 *
 * What is NOT asked for or passed on, on purpose: U.GG's `performanceScore` and `carryPercentage` (a rating of a
 * player; SPEC-leaguebot.md: never a score). `Temp/check-leaguebot-20-whole.cjs` holds both lines.
 *
 * One thing the field names get wrong: `totalDamageDoneToChampions` on a per-minute row is ALL damage dealt (minions and
 * monsters too). On a recorded game its end row said 138,616 where the scoreboard's damage to champions said 23,640,
 * while damage taken, gold, level and CS matched the scoreboard exactly (2026-12-01). `PlayerMinute.damage` is that
 * all-damage number and the page calls it ALL DAMAGE. Pure: no fetch.
 */

import type { Lane } from '../types';
import type { PlayerMinute, ReviewKill, ReviewPlayer, ReviewWard, WardKind, WholeGame } from '../review-types';
import { sameRiotId } from '../riot-id';

type Json = Record<string, unknown>;
const num = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0);
const str = (value: unknown): string => (typeof value === 'string' ? value : '');
const arr = (value: unknown): Json[] => (Array.isArray(value) ? (value as Json[]) : []);
const nums = (value: unknown): number[] => (Array.isArray(value) ? value.filter((v): v is number => typeof v === 'number') : []);

/** What REVIEW adds to its U.GG ask inside `historicalData { ... }` for the whole game. */
export const WHOLE_METRICS = 'metricsData { pid riotUserName riotTagLine timestamp totalGold xp cs jungleCs level totalDamageDoneToChampions totalDamageTaken position }';
/** What it adds inside `timelineData { ... }`. */
export const WHOLE_TIMELINE = 'pid victimId assistPids killerId monsterSubtype towerType laneType wardType position';

/** A place as U.GG gives it (`[{ x, y }]`), or null. */
export function placeOf(value: unknown): { x: number; y: number } | null {
  const first = Array.isArray(value) ? (value[0] as Json | undefined) : undefined;
  if (!first || typeof first.x !== 'number' || typeof first.y !== 'number') return null;
  return { x: first.x, y: first.y };
}

const PID_LANES: readonly Lane[] = ['TOP', 'JUNGLE', 'MID', 'BOTTOM', 'SUPPORT'];

/** U.GG's player number to the place in `players`. Complete (every player found once) or empty. */
export function pidMap(h: Json, players: ReviewPlayer[]): Map<number, number> {
  const map = new Map<number, number>();
  for (const row of arr(h.metricsData)) {
    const pid = num(row.pid);
    if (pid < 1 || map.has(pid)) continue;
    const name = str(row.riotUserName);
    const at = name === '' ? -1 : players.findIndex((p) => sameRiotId(p, { name, tag: str(row.riotTagLine) }));
    if (at >= 0) map.set(pid, at);
  }
  // A row without a name: the game's own order.
  for (let pid = 1; pid <= 10; pid += 1) {
    if (map.has(pid)) continue;
    const team = pid <= 5 ? 100 : 200;
    const lane = PID_LANES[(pid - 1) % 5];
    const at = players.findIndex((p) => p.team === team && p.lane === lane);
    if (at >= 0) map.set(pid, at);
  }
  const places = new Set(map.values());
  return places.size === players.length && map.size === players.length ? map : new Map();
}

const wardKind = (type: string): WardKind => (/trinket/i.test(type) ? 'trinket' : /control/i.test(type) ? 'control' : /sight/i.test(type) ? 'sight' : 'other');

const EMPTY: PlayerMinute = { gold: 0, xp: 0, cs: 0, level: 1, damage: 0, taken: 0, x: null, y: null };

/** The whole game, or null when the answer has no per-player minutes or its players can't be told apart. */
export function toWhole(h: Json, players: ReviewPlayer[]): WholeGame | null {
  const map = pidMap(h, players);
  if (players.length === 0 || map.size === 0) return null;

  const rows = arr(h.metricsData)
    .filter((row) => map.has(num(row.pid)))
    .sort((a, b) => num(a.timestamp) - num(b.timestamp));
  if (rows.length === 0) return null;
  const lastMinute = Math.round(num(rows[rows.length - 1].timestamp) / 60_000);
  const minutes: PlayerMinute[][] = [];
  for (let m = 0; m <= lastMinute; m += 1) minutes.push(players.map((_, i) => (m === 0 ? { ...EMPTY } : { ...minutes[m - 1][i] })));
  // In time order, so the end-of-game row (a few seconds after the last whole minute) is what the last minute keeps.
  for (const row of rows) {
    const place = placeOf(row.position);
    const sample: PlayerMinute = {
      gold: num(row.totalGold),
      xp: num(row.xp),
      cs: num(row.cs) + num(row.jungleCs),
      level: num(row.level),
      damage: num(row.totalDamageDoneToChampions),
      taken: num(row.totalDamageTaken),
      x: place?.x ?? null,
      y: place?.y ?? null,
    };
    const player = map.get(num(row.pid)) as number;
    // A minute with no row of its own keeps the one before: carry this sample forward until the next one lands.
    for (let m = Math.round(num(row.timestamp) / 60_000); m <= lastMinute; m += 1) minutes[m][player] = sample;
  }

  const kills: ReviewKill[] = [];
  const wards: ReviewWard[] = [];
  for (const e of arr(h.timelineData)) {
    const atSec = Math.round(num(e.timestamp) / 1000);
    const type = str(e.eventType);
    if (type === 'champion_kill') {
      const victim = map.get(num(e.victimId));
      if (victim === undefined) continue;
      const place = placeOf(e.position);
      kills.push({
        atSec,
        killer: map.get(num(e.pid)) ?? null,
        victim,
        helpers: nums(e.assistPids)
          .map((pid) => map.get(pid))
          .filter((p): p is number => p !== undefined),
        x: place?.x ?? null,
        y: place?.y ?? null,
      });
    } else if (type === 'ward_placed' || type === 'ward_kill') {
      const player = map.get(num(e.pid));
      if (player !== undefined) wards.push({ atSec, player, kind: wardKind(str(e.wardType)), cleared: type === 'ward_kill' });
    }
  }
  kills.sort((a, b) => a.atSec - b.atSec);
  wards.sort((a, b) => a.atSec - b.atSec);
  return { minutes, kills, wards };
}

const DRAGONS: Record<string, string> = { air: 'cloud', fire: 'infernal', earth: 'mountain', water: 'ocean', hextech: 'hextech', chemtech: 'chemtech', elder: 'elder' };
const TOWERS: Record<string, string> = { outer_turret: 'outer', inner_turret: 'inner', base_turret: 'inhibitor tower', nexus_turret: 'nexus tower' };
const LANE_WORDS: Record<string, string> = { top_lane: 'top lane', mid_lane: 'mid lane', bot_lane: 'bottom lane' };

/** A dragon's kind (`hextech`), a tower's tier and lane (`outer, bottom lane`), an inhibitor's lane; undefined otherwise. */
export function eventDetail(e: Json): string | undefined {
  const type = str(e.eventType);
  if (type === 'monster_kill') {
    const kind = DRAGONS[str(e.monsterSubtype).toLowerCase().replace(/_dragon$/, '')];
    return str(e.monsterType).toLowerCase() === 'dragon' && kind ? kind : undefined;
  }
  if (type === 'building_kill') {
    const words = [TOWERS[str(e.towerType).toLowerCase()], LANE_WORDS[str(e.laneType).toLowerCase()]].filter((w): w is string => Boolean(w));
    return words.length > 0 ? words.join(', ') : undefined;
  }
  return undefined;
}

/**
 * The team that TOOK a building: the killer's when a player took it, else the other one from `teamId`, which is the
 * team that lost it. null when neither is given.
 */
export function buildingTaker(e: Json, map: Map<number, number>, players: ReviewPlayer[]): 100 | 200 | null {
  const killer = map.get(num(e.killerId));
  if (killer !== undefined) return players[killer].team;
  const lost = num(e.teamId);
  return lost === 100 ? 200 : lost === 200 ? 100 : null;
}
