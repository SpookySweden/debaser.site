/**
 * LIVE's first line from the patch brain (LEAGUEBOT): the answer's shape, what the two lines say, and when to say nothing.
 * Pure: the route, the window and the checks use the same functions.
 */

import { isRiftGame, type LiveGame, type LivePlayer } from '../live-types';
import { LANES, type Lane } from '../types';
import { LANE_NAMES, pairAt, pairsIn, type Change, type Total } from './reckon';

/** Under this many meetings in all patches, no per cent is given. */
export const MIN_MEETINGS = 100;
/** An edge smaller than this, in points, is called even. */
const EVEN_WITHIN = 0.7;
/** A count more than this many days old says so itself. */
export const STALE_AFTER_DAYS = 3;

export type Sure = 'sure' | 'fairly sure' | 'not sure';
export type Named = { championId: number; patch: string; way: Change['way'] };

export type FirstLine =
  | { kind: 'none' }
  | { kind: 'said'; mine: number; theirs: number; pct: number; half: number; sure: Sure; meetings: number; patches: number; changes: Named[]; countedTo: string; stale: boolean }
  | { kind: 'few'; mine: number; theirs: number; meetings: number; alone: 'even' | 'ahead' | 'behind' | null; changes: Named[]; countedTo: string; stale: boolean };

export type Counted = { total: Total; countedTo: string };

const NONE: FirstLine = { kind: 'none' };

export function sureness(edge: number, half: number): Sure {
  const size = Math.abs(edge);
  if (size < EVEN_WITHIN) return half < 1 ? 'sure' : 'not sure';
  if (size <= half) return 'not sure';
  return size > 2 * half ? 'sure' : 'fairly sure';
}

/** True when the count's last day lies more than `STALE_AFTER_DAYS` before `now`. */
export function isStale(countedTo: string, now: Date): boolean {
  const days = (Date.parse(now.toISOString().slice(0, 10)) - Date.parse(countedTo.slice(0, 10))) / 86_400_000;
  return days > STALE_AFTER_DAYS;
}

/** What the total says of `mine` against `theirs` in one lane. A champion it doesn't know: nothing. */
export function lineFor({ total, countedTo }: Counted, lane: Lane, mine: number, theirs: number, now: Date = new Date()): FirstLine {
  const C = total.champions.length;
  const a = total.champions.indexOf(mine);
  const b = total.champions.indexOf(theirs);
  const r = LANE_NAMES.indexOf(lane.toLowerCase() as (typeof LANE_NAMES)[number]);
  if (a < 0 || b < 0 || a === b || r < 0) return NONE;
  const at = r * pairsIn(C) + pairAt(C, Math.min(a, b), Math.max(a, b));
  const meetings = total.games[at];
  const stale = isStale(countedTo, now);
  const changes: Named[] = [mine, theirs].flatMap((championId) => {
    const c = total.changes[championId];
    return c ? [{ championId, patch: c.patch, way: c.way }] : [];
  });
  if (meetings < MIN_MEETINGS) {
    const played = total.laneGames[r * C + a] > 0 && total.laneGames[r * C + b] > 0;
    const edge = played ? 100 / (1 + Math.exp(total.strength[r * C + b] - total.strength[r * C + a])) - 50 : 0;
    return { kind: 'few', mine, theirs, meetings, alone: !played ? null : Math.abs(edge) < EVEN_WITHIN ? 'even' : edge > 0 ? 'ahead' : 'behind', changes, countedTo, stale };
  }
  const edge = ((a < b ? 1 : -1) * total.edge[at]) / 10;
  const half = total.half[at] / 10;
  return { kind: 'said', mine, theirs, pct: 50 + edge, half, sure: sureness(edge, half), meetings, patches: total.met[at], changes, countedTo, stale };
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** `2027-01-01` -> `1 JAN`. */
export function dayWords(day: string): string {
  const m = /^\d{4}-(\d{2})-(\d{2})/.exec(day);
  return m ? `${Number(m[2])} ${MONTHS[Number(m[1]) - 1]}` : day;
}

const thousands = (n: number) => n.toLocaleString('en-GB');

/** The two lines, or null when there is nothing to say. The second may be empty. */
export function firstLineWords(line: FirstLine, name: (championId: number) => string): [string, string] | null {
  if (line.kind === 'none') return null;
  const tail = [...line.changes.map((c) => `${name(c.championId).toUpperCase()} ${c.way === 'stronger' ? 'STRENGTHENED' : 'WEAKENED'} IN ${c.patch}`), `U.GG, COUNTED TO ${dayWords(line.countedTo)}${line.stale ? ', NOT SINCE' : ''}`];
  if (line.kind === 'few') {
    const alone = line.alone === null ? '' : ` BY THE TWO CHAMPIONS ALONE: ${line.alone === 'even' ? 'ABOUT EVEN' : line.alone.toUpperCase()}.`;
    return [`TOO FEW MEETINGS TO SAY (${thousands(line.meetings)}).${alone}`, tail.join(' · ')];
  }
  const count = `${thousands(line.meetings)} MEETINGS IN ${line.patches} ${line.patches === 1 ? 'PATCH' : 'PATCHES'}`;
  return [`${name(line.mine)} into ${name(line.theirs)} wins ${line.pct.toFixed(1)}%, give or take ${line.half.toFixed(1)} (${line.sure}).`, [count, ...tail].join(' · ')];
}

/** The matchup LIVE asks about, or null when the line has no business there (not Summoner's Rift, no lane opponent). */
export function firstLineAsk(game: Pick<LiveGame, 'queueId' | 'players'>, me: LivePlayer | null, opponent: LivePlayer | null): { lane: Lane; mine: number; theirs: number } | null {
  if (!me?.lane || !opponent || !isRiftGame(game)) return null;
  return { lane: me.lane, mine: me.championId, theirs: opponent.championId };
}

/**
 * The headline's own word from OP.GG ("the lane favours X"). It goes when the brain has its line, since two judges in one
 * breath confuse; `line` undefined means the brain is still being asked.
 */
export function opggClause(laneAdvantage: string | null | undefined, asked: boolean, line: FirstLine | undefined): string {
  if (!laneAdvantage || (asked && line?.kind !== 'none')) return '.';
  return laneAdvantage === 'EVEN' ? '; OP.GG calls the lane even.' : `; OP.GG says the lane favours ${laneAdvantage}.`;
}

const champion = (value: string | null): number | null => (value !== null && /^\d{1,4}$/.test(value) ? Number(value) : null);

/** The route's whole answer: lane and champion numbers against fixed shapes before any file is opened. */
export async function decideFirstLine({ params, read }: { params: URLSearchParams; read: () => Promise<Counted | null> }): Promise<{ status: number; body: FirstLine | { error: string } }> {
  const lane = params.get('lane') as Lane | null;
  const mine = champion(params.get('mine'));
  const theirs = champion(params.get('theirs'));
  if (lane === null || !LANES.includes(lane) || mine === null || theirs === null) return { status: 400, body: { error: 'That matchup is not one LEAGUEBOT can read.' } };
  const counted = await read();
  return { status: 200, body: counted ? lineFor(counted, lane, mine, theirs) : NONE };
}
