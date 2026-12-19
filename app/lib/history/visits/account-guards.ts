import type { SupabaseClient } from '@supabase/supabase-js';
import { siteOfAddress, siteUnder } from './visit-address';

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
export const laterAddressesUnder = (addresses: readonly string[], site: string): string[] => addresses.filter((address) => siteUnder(siteOfAddress(address), site));

const PAGE = 1000;
const MOST_PAGES = 50;
const BATCH = 100;

/**
 * FORGET THIS SITE, the Watch Later half: reads the person's own addresses, picks those whose HOST is the site or under it
 * (`laterAddressesUnder`), deletes exactly those. How many went, or null if a read or a delete failed (never a quiet 0).
 */
export async function eraseLaterUnder(client: SupabaseClient, person: string, site: string): Promise<number | null> {
  const found: string[] = [];
  for (let page = 0; page < MOST_PAGES; page += 1) {
    const { data, error } = await client.from('watch_later').select('address').eq('person', person).order('address').range(page * PAGE, page * PAGE + PAGE - 1);
    if (error !== null) return null;
    const rows = data ?? [];
    found.push(...laterAddressesUnder(rows.map((row) => String((row as { address: unknown }).address)), site));
    if (rows.length < PAGE) break;
  }
  let gone = 0;
  for (let at = 0; at < found.length; at += BATCH) {
    const { data, error } = await client.from('watch_later').delete().eq('person', person).in('address', found.slice(at, at + BATCH)).select('address');
    if (error !== null) return null;
    gone += data?.length ?? 0;
  }
  return gone;
}
