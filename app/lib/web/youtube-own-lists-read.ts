'use client';

import { askOwnEye } from '../seeing/own-eye';
import { getSupabaseBrowserClient } from '../supabase/client';
import { keptOwnLists, ownListsAnswer, type OwnLists, type OwnListsWhy } from './youtube-own-lists';

/**
 * READ WATCH LATER AND HISTORY (SPEC-up-next.md step 9), the browser's half: one press asks the DEBASER extension, which reads the
 * two lists from youtube.com in this browser; what comes back is kept here for a week under the account and never sent to the
 * site's server. Someone else signing in on the same browser gets nothing of it.
 */

const KEY = 'debaser.youtube-own-lists.v1';
/** Reading two of youtube.com's pages may take a while on a slow line. */
const WAIT_MS = 45_000;

/** The account asking: its id, `null` on the mock site (whoever's it is), or `false` for a visitor or a guest. */
async function owner(): Promise<string | null | false> {
  const db = getSupabaseBrowserClient();
  if (db === null) return null;
  const { data } = await db.auth.getSession();
  return data.session && !data.session.user.is_anonymous ? data.session.user.id : false;
}

/** The copy kept for this account, still in its week; a copy past it is deleted by whoever looks. */
export async function keptLists(): Promise<OwnLists | null> {
  const user = await owner();
  if (user === false) return null;
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as unknown;
    if (saved === null) return null;
    const kept = keptOwnLists(saved, user, Date.now());
    if (kept === null && keptOwnLists(saved, null, Date.now()) === null) window.localStorage.removeItem(KEY);
    return kept;
  } catch {
    return null;
  }
}

/**
 * The press: both lists read now and kept, or why not (a copy kept before stays). `kept` false: read, but this browser would not
 * keep them (its storage is full, or it keeps nothing), so they are not listed.
 */
export async function readOwnListsNow(): Promise<{ ok: true; lists: OwnLists; account: string; kept: boolean } | { ok: false; why: OwnListsWhy }> {
  const user = await owner();
  if (user === false) return { ok: false, why: 'failed' };
  const read = ownListsAnswer(await askOwnEye({ see: 'youtube-lists' }, WAIT_MS), Date.now());
  if (!read.ok) return read;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ user, at: read.lists.at, watchLater: listFor(read.lists.watchLater), watched: listFor(read.lists.watched) }));
    return { ...read, kept: true };
  } catch {
    return { ...read, kept: false };
  }
}

/** Kept as the extension's own shape, so reading it back goes through the same checks. */
const listFor = (rows: OwnLists['watchLater']) => rows.map((row) => ({ id: row.externalId, title: row.title, channel: row.creator ?? '', seconds: row.durationSeconds ?? null }));

/** FORGET THEM: the kept copy goes. */
export function forgetOwnLists(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing kept.
  }
}
