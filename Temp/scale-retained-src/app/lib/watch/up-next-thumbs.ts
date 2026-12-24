'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { getSupabaseBrowserClient } from '../supabase/client';
import type { FormatRead } from './up-next-format';
import type { Rated } from './up-next-pick';

/**
 * UP NEXT's thumbs (`up_next_ratings`; Luke's OK, 2026-11-30): one line per thing a person thumbed up or down.
 *
 * Owner only, by Row Level Security: nobody else reads or changes a line, a guest writes none, and at most 2000 are
 * kept a person. A visitor has none. With no Supabase (the mock site) the same calls keep a copy in this browser.
 * A thumb is a press of its own, so a paused history does not stop it; ERASE MY HISTORY clears them all.
 */

export type Thumb = Rated & { format: FormatRead; ratedAt: string };

/** What is thumbed: its one name (`playedKeys(ref).own`), and what the cards showed of it. */
export type Thumbed = Pick<Thumb, 'ref' | 'format' | 'title' | 'maker'>;

const MAX_THUMBS = 2000;
/** The database answers at most this many rows a question. */
const PAGE = 1000;
const MOCK_KEY = 'debaser.upnext.thumbs.mock.v1';

/** The signed-in account's thumbs as last read, newest first. Null: not read yet. */
let held: { person: string; thumbs: Thumb[] } | null = null;
const listeners = new Set<() => void>();

function hold(next: typeof held): void {
  held = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const clip = (value: string, max: number) => value.replace(/\s+/g, ' ').trim().slice(0, max);

/** Who is asking: the account's id, `mock` on the mock site, or null for a visitor or a guest. */
async function person(): Promise<string | null> {
  const db = getSupabaseBrowserClient();
  if (db === null) return 'mock';
  const { data } = await db.auth.getSession();
  return data.session && !data.session.user.is_anonymous ? data.session.user.id : null;
}

function mockThumbs(): Thumb[] {
  try {
    const rows = JSON.parse(window.localStorage.getItem(MOCK_KEY) ?? '[]') as unknown;
    return Array.isArray(rows) ? (rows as Thumb[]) : [];
  } catch {
    return [];
  }
}

function keepMock(thumbs: readonly Thumb[]): boolean {
  try {
    window.localStorage.setItem(MOCK_KEY, JSON.stringify(thumbs.slice(0, MAX_THUMBS)));
    return true;
  } catch {
    return false;
  }
}

async function readRows(owner: string): Promise<Thumb[] | null> {
  const db = getSupabaseBrowserClient();
  if (db === null) return mockThumbs();
  const thumbs: Thumb[] = [];
  for (let from = 0; from < MAX_THUMBS; from += PAGE) {
    const { data, error } = await db
      .from('up_next_ratings')
      .select('ref, format, title, maker, up, rated_at')
      .eq('person', owner)
      .order('rated_at', { ascending: false })
      .range(from, from + PAGE - 1);
    if (error || !data) return null;
    for (const row of data) {
      thumbs.push({ ref: String(row.ref), format: row.format as FormatRead, title: String(row.title ?? ''), maker: String(row.maker ?? ''), up: row.up === true, ratedAt: String(row.rated_at) });
    }
    if (data.length < PAGE) break;
  }
  return thumbs;
}

/** The person's thumbs, newest first, read afresh (another device may have rated since). A visitor: none. */
export async function readThumbs(): Promise<Thumb[]> {
  const owner = await person();
  if (owner === null) {
    if (held !== null) hold(null);
    return [];
  }
  // Another account's lines are never shown while this one's are on the way.
  if (held !== null && held.person !== owner) hold(null);
  const thumbs = await readRows(owner);
  if (thumbs === null) return held?.thumbs ?? [];
  hold({ person: owner, thumbs });
  return thumbs;
}

/** Thumbs up (true), down (false), or taken back (null). False when it could not be saved; nothing then changes. */
export async function setThumb(thing: Thumbed, up: boolean | null): Promise<boolean> {
  const owner = await person();
  const ref = thing.ref;
  if (owner === null || ref === '' || ref.length > 2048) return false;
  const before = held?.person === owner ? held.thumbs : [];
  const now = new Date().toISOString();
  const line: Thumb | null = up === null ? null : { ref, format: thing.format, title: clip(thing.title, 200), maker: clip(thing.maker, 100), up, ratedAt: now };
  const after = (rows: readonly Thumb[]) => [...(line ? [line] : []), ...rows.filter((row) => row.ref !== ref)];

  const db = getSupabaseBrowserClient();
  if (db === null) {
    const rows = after(mockThumbs());
    if (!keepMock(rows)) return false;
    hold({ person: owner, thumbs: rows });
    return true;
  }
  // Lit at once; put back if the database refuses.
  hold({ person: owner, thumbs: after(before) });
  const table = db.from('up_next_ratings');
  const { error } =
    line === null
      ? await table.delete().eq('person', owner).eq('ref', ref)
      : await table.upsert({ person: owner, ref, format: line.format, title: line.title, maker: line.maker, up: line.up, rated_at: now }, { onConflict: 'person,ref' });
  if (error === null) return true;
  hold({ person: owner, thumbs: before });
  return false;
}

/** ERASE MY HISTORY: every thumb of the person's. */
export async function eraseThumbs(): Promise<boolean> {
  const owner = await person();
  if (owner === null) return false;
  const db = getSupabaseBrowserClient();
  if (db === null) {
    if (!keepMock([])) return false;
  } else {
    const { error } = await db.from('up_next_ratings').delete().eq('person', owner);
    if (error !== null) return false;
  }
  hold({ person: owner, thumbs: [] });
  return true;
}

/** Whether this thing is thumbed up (true), down (false) or neither (null). */
export function useThumbOf(ref: string): boolean | null {
  useEffect(() => {
    if (held === null) void readOnce();
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => held?.thumbs.find((thumb) => thumb.ref === ref)?.up ?? null,
    () => null,
  );
}

/** Several cards ask as they appear: one read between them. */
let reading: Promise<unknown> | null = null;
function readOnce(): Promise<unknown> {
  reading ??= readThumbs()
    .catch(() => [])
    .finally(() => {
      reading = null;
    });
  return reading;
}

/** The whole list, for the PRIVACY tab. Null while it is read. */
export function useThumbs(): Thumb[] | null {
  useEffect(() => {
    void readOnce();
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => held?.thumbs ?? null,
    () => null,
  );
}
