'use client';

import { getSupabaseBrowserClient } from '../../supabase/client';
import { historyKeptInBrowser, readPlaysPaused, subscribePlays } from '../plays';
import { BROUGHT_CHANGED_KEY, readLearn, subscribeSteering, visitsFor } from './client';
import type { Visit } from './types';
import { siteUnder } from './visit-address';

/**
 * What was brought in, as the suggestions may hear it (SPEC-bring-your-history.md, step 4). Nothing at all unless LEARN FROM
 * BROUGHT-IN HISTORY reads as on and history reads as not paused: a switch that cannot be read is taken as off. A site under
 * FORGET or DON'T LEARN is left out, and a line removed with [ X ] is gone from the read itself. Read afresh every time and
 * kept nowhere, so nothing outlives the switch. Only the owner's own lines are ever read.
 */

/** The most lines suggestions hear: the newest. */
export const BROUGHT_MOST = 3000;
/** Past this the suggestions go on without them (MEDIA waits 3 seconds for all that is learned). */
const WAIT_MS = 2000;

/** `failed`: it could not be read (or not in time), so nothing is heard. */
export type BroughtRead = { lines: readonly Visit[]; failed: boolean };

const NONE: BroughtRead = { lines: [], failed: false };
const UNREAD: BroughtRead = { lines: [], failed: true };

async function read(): Promise<BroughtRead> {
  const repository = await visitsFor();
  if (repository === null) return NONE;
  const [on, paused] = await Promise.all([readLearn(), readPlaysPaused()]);
  if (!on || paused) return NONE;
  const [rules, lines] = await Promise.all([repository.rules(), repository.list(BROUGHT_MOST)]);
  return { lines: lines.filter((line) => !rules.some((rule) => siteUnder(line.site, rule.site))), failed: false };
}

export async function readBrought(): Promise<BroughtRead> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<BroughtRead>((resolve) => {
    timer = setTimeout(() => resolve(UNREAD), WAIT_MS);
  });
  try {
    return await Promise.race([read().catch(() => UNREAD), late]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * PAUSE as it stands, or null when it cannot be read. For telling a PRESS from nothing: a read that fails (a laptop just
 * woken) is nobody pressing PAUSE, so it must not reorder a page. What may be heard is judged by `read` above, which takes
 * the same failure as paused.
 */
async function pauseNow(): Promise<boolean | null> {
  try {
    const db = getSupabaseBrowserClient();
    if (db === null || (await historyKeptInBrowser())) return await readPlaysPaused();
    const { data, error } = await db.from('user_history_settings').select('paused').maybeSingle();
    return error === null ? data?.paused === true : null;
  } catch {
    return null;
  }
}

/**
 * Told when what may steer suggestions changed: the key, a site rule, [ X ], ERASE or PAUSE, in this tab or another
 * (a PAUSE pressed elsewhere is seen when this tab is looked at again). Whoever holds something learned reads it again.
 * Nothing else tells it: what is on screen is never reordered for a play noted or an import.
 */
export function subscribeBroughtChanges(listener: () => void): () => void {
  let live = true;
  let paused: boolean | null = null;
  // HISTORY's own listeners also hear every play noted, so only a change of PAUSE is passed on.
  const lookAtPause = () =>
    void pauseNow().then((now) => {
      if (!live || now === null) return;
      const was = paused;
      paused = now;
      if (was !== null && was !== now) listener();
    });
  lookAtPause();
  const offPlays = subscribePlays(lookAtPause);
  const offVisits = subscribeSteering(listener);
  const elsewhere = (event: StorageEvent) => {
    if (event.key === BROUGHT_CHANGED_KEY) listener();
  };
  window.addEventListener('storage', elsewhere);
  window.addEventListener('focus', lookAtPause);
  return () => {
    live = false;
    offPlays();
    offVisits();
    window.removeEventListener('storage', elsewhere);
    window.removeEventListener('focus', lookAtPause);
  };
}
