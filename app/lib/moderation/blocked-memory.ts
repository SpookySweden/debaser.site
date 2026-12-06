/*
 * This browser's memory of whom its signed-in reader has blocked (R1206-21, SPEC-moderation.md 4B): a blocked person's
 * profile lends no look, and the profile page's first-paint script (../profile/look-boot.ts) runs before the page knows
 * who is reading. So the moderation provider keeps the reader's block list here each time it reads or changes it, and the
 * script, and the page while the list is being read, ask this memory. A reader who blocked the owner then never sees the
 * owner's look, not even for a frame.
 *
 * One reader at a time: `{ me, ids }`, replaced when another account's list is read and emptied on a sign-out. The ids
 * are account ids only (no names), and nothing reads them back to anyone. Who blocked whom stays private: it is the
 * reader's own list, in the reader's own browser, the same list the provider already holds in memory.
 *
 * What it cannot know: a block made on another device since this browser last read the list. Until the page reads it,
 * that profile still opens in its owner's look (the page takes it off as soon as the list arrives).
 */

/** The storage key. Read by the first-paint script as a literal, so keep the two in step (look-boot.ts uses this constant). */
export const BLOCKED_MEMORY_KEY = 'debaser.moderation.blocked-memory.v1';

type Memory = { me: string; ids: string[] };

function read(): Memory | null {
  try {
    const raw = JSON.parse(window.localStorage.getItem(BLOCKED_MEMORY_KEY) ?? 'null') as unknown;
    if (raw === null || typeof raw !== 'object') return null;
    const { me, ids } = raw as Partial<Memory>;
    if (typeof me !== 'string' || !Array.isArray(ids)) return null;
    return { me, ids: ids.filter((id): id is string => typeof id === 'string') };
  } catch {
    return null;
  }
}

/** Keeps `me`'s block list (or, with `me` null, forgets: nobody signed in has blocked anybody). */
export function rememberBlocks(me: string | null, ids: Iterable<string>): void {
  try {
    if (me === null) window.localStorage.removeItem(BLOCKED_MEMORY_KEY);
    else window.localStorage.setItem(BLOCKED_MEMORY_KEY, JSON.stringify({ me, ids: [...ids] }));
  } catch {
    // Storage off: the first paint has no memory to ask, and the page decides once it has read the list.
  }
}

/** Whether this browser's last-known reader blocked `person`. False with no memory. */
export function rememberedBlocked(person: string): boolean {
  return read()?.ids.includes(person) ?? false;
}
