/**
 * Saved rune pages, kept in this browser and nowhere else (R1201-36; SPEC-leaguebot-20.md, "Rune pages": no table, no
 * account). Up to `RUNE_PAGES_KEPT`, each with its own place on the shelf (`id`), so a page can be renamed, copied and
 * removed like in the game. Only a page the rules take is saved (`rune-page.ts`); every refusal is in words. The mock
 * site keeps its own shelf, so a test never touches a visitor's pages.
 */

import type { KeyValue } from '../review-store';
import { cleanPage, finishPage, PAGE_NAME_MAX, tidyName, type RuneDraft, type RunePage, type RunePath } from './rune-page';

export const RUNE_PAGES_KEPT = 20;
const REAL_KEY = 'debaser.leaguebot.runepages.v1';
const MOCK_KEY = 'debaser.leaguebot.runepages.mock.v1';
export const runePagesKey = (source: 'mock' | 'supabase') => (source === 'mock' ? MOCK_KEY : REAL_KEY);

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const NO_STORAGE = 'This browser keeps nothing for the site, so the page could not be saved.';
const NO_ROOM = 'This browser has no room left, so the page could not be saved.';

export type Shelf = { ok: true; pages: RunePage[]; page: RunePage } | { ok: false; why: string[] };

/** The saved pages, oldest first. Anything in storage that isn't a whole page, or repeats a place or a name, is left out. */
export function savedPages(storage: KeyValue | null, where: string): RunePage[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(where);
    const list: unknown = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    const out: RunePage[] = [];
    for (const entry of list) {
      const page = cleanPage(entry);
      if (page && !out.some((held) => held.id === page.id || sameName(held.name, page.name))) out.push(page);
    }
    return out.slice(0, RUNE_PAGES_KEPT);
  } catch {
    return [];
  }
}

function write(storage: KeyValue, where: string, pages: RunePage[]): string | null {
  try {
    storage.setItem(where, JSON.stringify(pages));
    return null;
  } catch {
    return NO_ROOM;
  }
}

/** The lowest free place on the shelf: `p1`, `p2`, and so on. */
function freeId(pages: RunePage[]): string {
  for (let n = 1; ; n += 1) if (!pages.some((page) => page.id === `p${n}`)) return `p${n}`;
}

/**
 * Saves the draft: over its own page when it has been saved before, as a new page otherwise. Refused, in words, when
 * the rules do not take it, when another page already has its name, or when the shelf is full.
 */
export function savePage(storage: KeyValue | null, draft: RuneDraft, paths: RunePath[], where: string): Shelf {
  const done = finishPage(draft, paths);
  if (!done.ok) return done;
  if (!storage) return { ok: false, why: [NO_STORAGE] };
  const held = savedPages(storage, where);
  const own = draft.id !== null && held.some((page) => page.id === draft.id) ? draft.id : null;
  if (held.some((page) => page.id !== own && sameName(page.name, done.page.name))) return { ok: false, why: [`Another page is already called ${done.page.name}: give this one another name.`] };
  if (own === null && held.length >= RUNE_PAGES_KEPT) return { ok: false, why: [`${RUNE_PAGES_KEPT} pages are saved already: remove one first.`] };
  const page: RunePage = { id: own ?? freeId(held), ...done.page };
  const pages = own === null ? [...held, page] : held.map((entry) => (entry.id === own ? page : entry));
  const failed = write(storage, where, pages);
  return failed ? { ok: false, why: [failed] } : { ok: true, pages, page };
}

/** Gives a saved page another name. */
export function renamePage(storage: KeyValue | null, id: string, name: string, where: string): Shelf {
  if (!storage) return { ok: false, why: [NO_STORAGE] };
  const held = savedPages(storage, where);
  const target = held.find((page) => page.id === id);
  if (!target) return { ok: false, why: ['That page is no longer saved.'] };
  const next = tidyName(name);
  if (next.length === 0) return { ok: false, why: ['Give the page a name first.'] };
  if (held.some((page) => page.id !== id && sameName(page.name, next))) return { ok: false, why: [`Another page is already called ${next}: give this one another name.`] };
  const page = { ...target, name: next };
  const pages = held.map((entry) => (entry.id === id ? page : entry));
  const failed = write(storage, where, pages);
  return failed ? { ok: false, why: [failed] } : { ok: true, pages, page };
}

/** A second page with the same runes, named after the first with a number: `NAME (2)`, `NAME (3)`. */
export function copyPage(storage: KeyValue | null, id: string, where: string): Shelf {
  if (!storage) return { ok: false, why: [NO_STORAGE] };
  const held = savedPages(storage, where);
  const target = held.find((page) => page.id === id);
  if (!target) return { ok: false, why: ['That page is no longer saved.'] };
  if (held.length >= RUNE_PAGES_KEPT) return { ok: false, why: [`${RUNE_PAGES_KEPT} pages are saved already: remove one first.`] };
  const base = target.name.replace(/ \(\d+\)$/, '');
  let name = '';
  for (let n = 2; ; n += 1) {
    const tail = ` (${n})`;
    name = `${base.slice(0, PAGE_NAME_MAX - tail.length).trimEnd()}${tail}`;
    if (!held.some((page) => sameName(page.name, name))) break;
  }
  const page: RunePage = { ...target, id: freeId(held), name, minors: [...target.minors], second: [...target.second], shards: [...target.shards] };
  const pages = [...held, page];
  const failed = write(storage, where, pages);
  return failed ? { ok: false, why: [failed] } : { ok: true, pages, page };
}

/** Removes a saved page. The shelf as it now stands, or null when the browser refused. */
export function removePage(storage: KeyValue | null, id: string, where: string): RunePage[] | null {
  if (!storage) return null;
  const pages = savedPages(storage, where).filter((page) => page.id !== id);
  return write(storage, where, pages) === null ? pages : null;
}
