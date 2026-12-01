/**
 * LEAGUEBOT's kinder start (SPEC-leaguebot-timescale.md, step 2): what to offer when a Riot ID isn't found or has no tag,
 * and the short list of players this browser looked up. Pure, so the window and the check share it.
 *
 * Nothing here suggests a real person: every offer is built from what the visitor typed (their own name with a server's
 * usual tag, or the same name on a nearby server), and the recent list is only what this browser looked up itself.
 */

import { REGIONS, regionById, type RegionId } from './regions';
import { formatRiotId, riotIdFrom, sameRiotId, type RiotId } from './riot-id';

/** The tag Riot gave accounts on each server when Riot IDs came in (`Name#EUW`, `Name#NA1`); many players kept it. */
export const USUAL_TAG: Record<RegionId, string> = {
  EUW: 'EUW',
  EUNE: 'EUNE',
  NA: 'NA1',
  KR: 'KR1',
  BR: 'BR1',
  LAN: 'LAN',
  LAS: 'LAS',
  OCE: 'OCE',
  TR: 'TR1',
  RU: 'RU',
  JP: 'JP1',
  PH: 'PH2',
  SG: 'SG2',
  TH: 'TH2',
  TW: 'TW2',
  VN: 'VN2',
  ME: 'ME1',
};

/** The servers a player most often turns out to be on instead, nearest first. */
const NEARBY: Record<RegionId, RegionId[]> = {
  EUW: ['EUNE', 'TR'],
  EUNE: ['EUW', 'TR'],
  NA: ['OCE', 'LAN'],
  KR: ['JP', 'TW'],
  BR: ['LAS', 'LAN'],
  LAN: ['LAS', 'NA'],
  LAS: ['LAN', 'BR'],
  OCE: ['NA', 'SG'],
  TR: ['EUW', 'EUNE'],
  RU: ['EUNE', 'EUW'],
  JP: ['KR', 'TW'],
  PH: ['SG', 'TH'],
  SG: ['PH', 'TH'],
  TH: ['SG', 'VN'],
  TW: ['VN', 'KR'],
  VN: ['TW', 'TH'],
  ME: ['EUW', 'EUNE'],
};

export type Fix = { id: RiotId; region: RegionId; label: string };

/** The server whose usual tag this is (`NA1` is NA's), or null. */
export function regionOfTag(tag: string): RegionId | null {
  const upper = tag.trim().toUpperCase();
  return (Object.keys(USUAL_TAG) as RegionId[]).find((region) => USUAL_TAG[region] === upper) ?? null;
}

/**
 * Typed without a `#`: the name with the chosen server's usual tag, as one offer. Null when there is nothing usable
 * (empty, or longer than a Riot name can be).
 */
export function tagFix(text: string, region: RegionId): Fix | null {
  if (text.includes('#')) return null;
  const id = riotIdFrom(text, USUAL_TAG[region]);
  if (id === null) return null;
  return { id, region, label: `TRY ${formatRiotId(id)}` };
}

/**
 * Not found on a server: the same Riot ID on the server its tag belongs to (when that isn't this one), then the nearby
 * servers, at most `limit` offers, never the server just asked.
 */
export function serverFixes(id: RiotId, region: RegionId, limit = 2): Fix[] {
  const order: RegionId[] = [];
  const fromTag = regionOfTag(id.tag);
  if (fromTag && fromTag !== region) order.push(fromTag);
  for (const near of NEARBY[region] ?? []) if (!order.includes(near) && near !== region) order.push(near);
  return order.slice(0, limit).map((other) => ({ id, region: other, label: `TRY ${other}` }));
}

export type Recent = { name: string; tag: string; region: RegionId };
export const RECENT_KEPT = 5;

/** The list with this look-up at the front, the same player on the same server only once, at most RECENT_KEPT. */
export function addRecent(list: readonly Recent[], next: Recent): Recent[] {
  const rest = list.filter((r) => !(r.region === next.region && sameRiotId(r, next)));
  return [next, ...rest].slice(0, RECENT_KEPT);
}

/** What the browser held, cleaned: only well-formed entries on a known server, at most RECENT_KEPT. */
export function cleanRecent(raw: unknown): Recent[] {
  if (!Array.isArray(raw)) return [];
  const out: Recent[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const { name, tag, region } = entry as Record<string, unknown>;
    const id = riotIdFrom(name, tag);
    const known = regionById(region);
    if (id === null || known === null) continue;
    out.push({ ...id, region: known.id });
    if (out.length === RECENT_KEPT) break;
  }
  return out;
}

/** Every server's id, for a check that every one has a usual tag and two neighbours. */
export const ALL_REGIONS: readonly RegionId[] = REGIONS.map((r) => r.id);
export const nearbyOf = (region: RegionId): readonly RegionId[] => NEARBY[region];
