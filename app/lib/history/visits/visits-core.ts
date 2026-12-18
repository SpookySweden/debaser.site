import { neverBroughtIn, siteOfAddress, siteUnder, visitAddress } from './visit-address';
import type { AddResult, SiteRule, Visit, VisitIn } from './types';

/**
 * The rules of `user_visits_add` (migration 20261217161318), written once in TypeScript so the mock site keeps lines
 * exactly as the database does and a check can hold them: what is refused, what counts as the same line, and how a line
 * known only by its day gives way to the same address with its time. Pure: the state goes in and a new one comes out.
 */

export type VisitsState = { visits: Visit[]; rules: SiteRule[]; next: number };

export const EMPTY_STATE: VisitsState = { visits: [], rules: [], next: 1 };

/** The mock site's cap (the database's is 500,000 per person). */
export const MOCK_MOST = 50_000;
const DAY = 86_400_000;
const SINCE = Date.parse('2000-01-01T00:00:00Z');

const dayStart = (at: number) => Math.floor(at / DAY) * DAY;
const squash = (text: unknown, max: number) => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** One line made fit for keeping, or null when it may not be (counted as "could not be read"). */
export function readyLine(line: VisitIn, now: number): (Omit<Visit, 'id' | 'visitedAt'> & { at: number }) | null {
  const address = visitAddress(line.address);
  if (address === null || neverBroughtIn(address)) return null;
  if (line.source !== 'youtube' && line.source !== 'youtube-music' && line.source !== 'browser') return null;
  if (!Number.isFinite(line.at) || line.at < SINCE || line.at > now + DAY) return null;
  return {
    source: line.source,
    browser: squash(line.browser ?? '', 60),
    address,
    site: siteOfAddress(address),
    title: squash(line.title, 300),
    maker: squash(line.maker, 100),
    at: Math.round(line.at),
    dayOnly: line.dayOnly === true,
  };
}

/** The lines added to the state: what came in, what was already there, what was refused. */
export function addVisits(state: VisitsState, lines: readonly VisitIn[], now: number): { state: VisitsState; result: AddResult } {
  const visits = [...state.visits];
  let next = state.next;
  const result: AddResult = { added: 0, had: 0, refused: 0 };
  for (const line of lines) {
    const ready = readyLine(line, now);
    if (ready === null) {
      result.refused += 1;
      continue;
    }
    if (state.rules.some((rule) => rule.rule === 'forget' && siteUnder(ready.site, rule.site))) {
      result.refused += 1;
      continue;
    }
    const day = dayStart(ready.at);
    const sameDay = (visit: Visit) => visit.address === ready.address && Date.parse(visit.visitedAt) >= day && Date.parse(visit.visitedAt) < day + DAY;
    if (ready.dayOnly) {
      if (visits.some(sameDay)) {
        result.had += 1;
        continue;
      }
    } else {
      for (let at = visits.length - 1; at >= 0; at -= 1) if (visits[at].dayOnly && sameDay(visits[at])) visits.splice(at, 1);
    }
    const visitedAt = new Date(ready.at).toISOString();
    if (visits.some((visit) => visit.address === ready.address && visit.visitedAt === visitedAt)) {
      result.had += 1;
      continue;
    }
    if (visits.length >= MOCK_MOST) throw new Error('history is full');
    visits.push({ id: String(next), source: ready.source, browser: ready.browser, address: ready.address, site: ready.site, title: ready.title, maker: ready.maker, visitedAt, dayOnly: ready.dayOnly });
    next += 1;
    result.added += 1;
  }
  return { state: { ...state, visits, next }, result };
}

/** FORGET THIS SITE or DON'T LEARN FROM THIS SITE: the rule is kept, and for FORGET the site's lines (and its sub-sites') go. */
export function setRule(state: VisitsState, siteName: string, rule: SiteRule['rule']): { state: VisitsState; gone: number } {
  const site = siteName.trim().toLowerCase().replace(/^www\./, '');
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(site)) throw new Error('not a site');
  const rules = [...state.rules.filter((each) => each.site !== site), { site, rule }];
  const kept = rule === 'forget' ? state.visits.filter((visit) => !siteUnder(visit.site, site)) : state.visits;
  return { state: { ...state, rules, visits: kept }, gone: state.visits.length - kept.length };
}
