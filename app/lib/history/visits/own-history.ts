'use client';

import { useSyncExternalStore } from 'react';
import { readPaused } from '../../recommender/history';
import { askOwnEye } from '../../seeing/own-eye';
import { getSupabaseBrowserClient } from '../../supabase/client';
import { visitsChanged } from './client';
import { notYetKept, ownAnswer, type OwnAnswer } from './own-history-lines';
import { HistoryPaused, visitsRepository } from './repository';
import { MOST_LINES } from './types';

/**
 * YOUR BROWSER'S OWN HISTORY onto the account (SPEC-bring-your-history.md, step 3). The DEBASER extension gives lines only while its own
 * switch is on, which is a press on the extension's own page: from here it can be seen and switched OFF, never on. It gives them to one
 * account alone, the first that kept a hand-over.
 *
 * A hand-over is told as taken only once it is kept, so nothing is lost when a page is closed in the middle; what comes twice is one
 * line (the database's rule). While HISTORY is paused nothing is taken, and what is visited meanwhile is never brought.
 */

export type OwnState = {
  /** Not asked yet, no extension that does this, off, on, on but for another account, its leave gone, or HISTORY paused. */
  state: 'asking' | 'none' | 'off' | 'on' | 'other' | 'leave' | 'paused' | 'failed';
  name: string;
  last: number | null;
  /** Lines kept in this visit to the site, while it is reading. */
  reading: number | null;
};

let now: OwnState = { state: 'asking', name: '', last: null, reading: null };
const listeners = new Set<() => void>();
function tell(next: Partial<OwnState>): void {
  now = { ...now, ...next };
  for (const listener of listeners) listener();
}

/** The same, read once. */
export const ownHistoryNow = (): OwnState => now;

/** What this browser's extension is doing, for HISTORY and the PRIVACY tab. */
export function useOwnHistory(): OwnState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => now,
    () => now,
  );
}

/** Who is asking, as the extension remembers it: the account's id, `mock` on the mock site, or null for a visitor or a guest. */
async function reader(): Promise<string | null> {
  const db = getSupabaseBrowserClient();
  if (db === null) return 'mock';
  const { data } = await db.auth.getSession();
  return data.session && !data.session.user.is_anonymous ? data.session.user.id : null;
}

const ask = async (who: string, more: Record<string, unknown> = {}): Promise<OwnAnswer | null> => ownAnswer(await askOwnEye({ see: 'own-history', reader: who, ...more }, 20_000));

/** The hand-overs taken in one go: 90 days of a busy browser is some tens; the rest waits for the next time. */
const MOST_ROUNDS = 120;

function said(answer: OwnAnswer | null): boolean {
  if (answer === null) tell({ state: 'none', reading: null });
  else if (!answer.on) tell({ state: answer.why === 'leave' ? 'leave' : 'off', name: answer.name, reading: null });
  else if (answer.why === 'other') tell({ state: 'other', reading: null });
  else if (answer.why !== null) tell({ state: 'failed', reading: null });
  else {
    tell({ state: 'on', name: answer.name, last: answer.last });
    return true;
  }
  return false;
}

async function takeAll(): Promise<void> {
  const who = await reader();
  if (who === null) return;
  const visits = visitsRepository(true, () => readPaused());
  if (visits === null) return;
  let answer = await ask(who);
  if (answer?.wipe) {
    // DELETE WHAT IT BROUGHT, pressed on the extension's page: done here, as the account it went to, and only then forgotten there.
    if (!(await visits.eraseBrowser(answer.wipe.name))) return tell({ state: 'failed' });
    await askOwnEye({ see: 'own-history-wiped', mark: answer.wipe.mark });
    visitsChanged();
  }
  if (!said(answer)) return;
  if (await readPaused().catch(() => true)) {
    await ask(who, { skip: true });
    return tell({ state: 'paused', reading: null });
  }
  let kept: Parameters<typeof notYetKept>[1] | null = null;
  let count = 0;
  for (let round = 0; round < MOST_ROUNDS && answer !== null && answer.on && answer.why === null; round += 1) {
    if (answer.mark !== null) {
      // What YouTube's own file brought, so that the same watch is not written a second time. Read once, and only if there is something to keep.
      kept ??= await visits.list(MOST_LINES);
      try {
        const fresh = notYetKept(answer.lines, kept);
        if (fresh.length > 0) await visits.add(fresh);
        count += fresh.length;
      } catch (error) {
        // Not told as taken: the extension gives the same lines again next time.
        return tell({ state: error instanceof HistoryPaused ? 'paused' : 'failed', reading: null });
      }
      await askOwnEye({ see: 'own-history-taken', mark: answer.mark });
      tell({ reading: count, last: Date.now() });
    }
    if (!answer.more) break;
    // Somebody else may have signed in meanwhile: each hand-over is asked for as whoever is signed in now.
    if ((await reader()) !== who) break;
    answer = await ask(who);
    if (answer === null) break;
  }
  tell({ reading: null });
  if (count > 0) visitsChanged();
}

let taking: Promise<void> | null = null;

/** What the extension has, onto the account. One taking at a time across every debaser.site window of this browser (the browser's own lock). */
export function takeOwnHistory(): Promise<void> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  const run = (): Promise<void> => (locks ? (locks.request('debaser-own-history', { ifAvailable: true }, (lock) => (lock === null ? undefined : takeAll())) as Promise<void>) : takeAll());
  taking ??= run()
    .catch(() => tell({ state: 'failed', reading: null }))
    .finally(() => {
      taking = null;
    });
  return taking;
}

/** STOP, from the site: the extension's switch off, its place forgotten, the browser's leave given back. True once the extension says so. */
export async function stopOwnHistory(): Promise<boolean> {
  const who = await reader();
  const answer = await ask(who ?? '', { off: true });
  said(answer);
  return answer !== null && !answer.on;
}

/** DELETE, from the site: stopped first, so nothing comes after, and then every line this browser brought. True only once they are gone. */
export async function deleteOwnHistory(): Promise<boolean> {
  const who = await reader();
  const answer = who === null ? null : await ask(who);
  if (answer === null || !(await stopOwnHistory())) return false;
  const name = answer.name;
  // No name for this account: nothing was ever handed to it.
  if (name === '') return true;
  // A hand-over still being written here is waited for, so that none of it lands after the deletion.
  await taking?.catch(() => undefined);
  const done = (await visitsRepository(true, () => readPaused())?.eraseBrowser(name)) ?? false;
  tell({ state: 'off', name: '', last: null, reading: null });
  visitsChanged();
  return done;
}
