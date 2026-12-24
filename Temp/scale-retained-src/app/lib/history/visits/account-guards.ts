import type { SupabaseClient } from '@supabase/supabase-js';
import { hostOfAddress, siteUnder } from './visit-address';

/**
 * The account half's two guards for Watch Later (`watch_later` has no pause or site rule of its own, so they are kept here), apart from the
 * repository so a check can run them against a stand-in database client (l2-history-3).
 */

/**
 * Is HISTORY paused? Fails CLOSED: a read error, a throw, or a value that is not exactly `false` all say "paused", so an import never
 * saves a line on the strength of a guess. No row at all (PAUSE never pressed) is the one known "not paused" besides `false`.
 */
export async function pausedOrUnknown(client: SupabaseClient): Promise<boolean> {
  try {
    const { data, error } = await client.from('user_history_settings').select('paused').maybeSingle();
    if (error !== null) return true;
    if (data === null) return false;
    return (data as { paused?: unknown }).paused !== false;
  } catch {
    return true;
  }
}

/** The Watch Later addresses whose host is `site` or a site under it. By host, never by a text pattern that could run on across a path. */
export const laterAddressesUnder = (addresses: readonly string[], site: string): string[] => addresses.filter((address) => siteUnder(hostOfAddress(address), site));

const PAGE = 1000;
const MOST_PAGES = 50;
const BATCH = 100;

/** What FORGET's Watch Later step really did: rows that went, rows known to be still there, and whether the list could not be read in full. */
export type LaterErase = { gone: number; left: number; incomplete: boolean };

/**
 * FORGET THIS SITE, the Watch Later half: reads the person's own addresses (paged), picks those whose HOST is the site or under it
 * (`laterAddressesUnder`), deletes exactly those, in batches. It never throws and never hides a partial result: `gone` is what the database said
 * it deleted, `left` the picked rows that are still there (a failed batch, or a delete that took fewer than asked), `incomplete` that the list
 * could not be read, or was longer than we read (50 000 rows). A failed read deletes nothing.
 */
export async function eraseLaterUnder(client: SupabaseClient, person: string, site: string): Promise<LaterErase> {
  const found: string[] = [];
  let incomplete = false;
  for (let page = 0; page < MOST_PAGES; page += 1) {
    const { data, error } = await client.from('watch_later').select('address').eq('person', person).order('address').range(page * PAGE, page * PAGE + PAGE - 1);
    if (error !== null) return { gone: 0, left: 0, incomplete: true };
    const rows = data ?? [];
    found.push(...laterAddressesUnder(rows.map((row) => String((row as { address: unknown }).address)), site));
    if (rows.length < PAGE) break;
    if (page === MOST_PAGES - 1) incomplete = true;
  }
  let gone = 0;
  for (let at = 0; at < found.length; at += BATCH) {
    const { data, error } = await client.from('watch_later').delete().eq('person', person).in('address', found.slice(at, at + BATCH)).select('address');
    if (error !== null) break;
    gone += data?.length ?? 0;
  }
  return { gone, left: found.length - gone, incomplete };
}

/** The words after FORGET THIS SITE: true to what was done. `log` is how many log lines the rule's own delete took. */
export function forgetWords(site: string, log: number, later: LaterErase): string {
  const name = site.toUpperCase();
  if (later.left === 0 && !later.incomplete) return `${name} FORGOTTEN: ${log + later.gone} LINES ERASED (WATCH LATER INCLUDED), AND NONE TAKEN AGAIN.`;
  const rest = later.left > 0 ? `${later.left} COULD NOT BE CLEARED` : 'SOME COULD NOT BE CHECKED';
  return `${name} FORGOTTEN IN YOUR HISTORY: ${log} LINES ERASED, NONE TAKEN AGAIN. ${later.gone} WATCH LATER LINES WENT, BUT ${rest}. ERASE ALL BROUGHT IN CLEARS THE REST.`;
}
