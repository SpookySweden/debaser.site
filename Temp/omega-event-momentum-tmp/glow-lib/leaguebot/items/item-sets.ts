/**
 * Saved item sets (R1201-37; SPEC-leaguebot-20.md, "Item sets"). Two shapes, both Luke's ("Both", 2026-12-01):
 *   BLOCKS  the game's own shape: named blocks (STARTING, CORE, SITUATIONAL...) of items, free of any champion. Each
 *           block is ticked or not; applying the set fills the planner's six places from the ticked blocks, in order.
 *   SIX     a plain set of up to six items with a name, for any champion: applying it puts those items in the planner.
 * Applied from the planner and from LIVE (his answer: "Also from LIVE"). Kept in this browser only, up to `SETS_KEPT`,
 * each with its own place (`id`) so a set can be copied and removed; the mock site keeps its own shelf. Every refusal
 * is a sentence. Pure: nothing here draws or asks anything.
 */

import { refusal, type Build } from '../build';
import type { KeyValue } from '../review-store';
import type { StaticData } from '../static-data';
import { BAG } from '../timescale';

export const SETS_KEPT = 20;
export const SET_NAME_MAX = 30;
export const BLOCKS_MAX = 6;
export const BLOCK_ITEMS_MAX = 10;
export const BLOCK_NAME_MAX = 20;
/** The blocks a new BLOCKS set starts with, as the game's own item sets name them. */
export const FIRST_BLOCKS = ['STARTING', 'CORE', 'SITUATIONAL'];

export type SetKind = 'blocks' | 'six';
export type ItemBlock = { name: string; items: number[]; ticked: boolean };
/** A set as saved. A SIX set has no blocks; a BLOCKS set has no loose items. */
export type ItemSet = { id: string; name: string; kind: SetKind; blocks: ItemBlock[]; items: number[] };
/** A set being made: the same, with no place on the shelf until it is saved. */
export type SetDraft = Omit<ItemSet, 'id'> & { id: string | null };
export type SetStep = { draft: SetDraft; why: string | null };

const REAL_KEY = 'debaser.leaguebot.itemsets.v1';
const MOCK_KEY = 'debaser.leaguebot.itemsets.mock.v1';
export const itemSetsKey = (source: 'mock' | 'supabase') => (source === 'mock' ? MOCK_KEY : REAL_KEY);

const whole = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value > 0;
const tidy = (name: string, most: number) => name.replace(/\s+/g, ' ').trim().slice(0, most);
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const NO_STORAGE = 'This browser keeps nothing for the site, so the set could not be saved.';
const NO_ROOM = 'This browser has no room left, so the set could not be saved.';

export const emptyBlocks = (): SetDraft => ({ id: null, name: '', kind: 'blocks', blocks: FIRST_BLOCKS.map((name) => ({ name, items: [], ticked: true })), items: [] });
/** A SIX set from the planner's items as they stand. */
export const sixFrom = (items: number[]): SetDraft => ({ id: null, name: '', kind: 'six', blocks: [], items: items.slice(0, BAG) });
export const draftOfSet = (set: ItemSet): SetDraft => ({ ...set, blocks: set.blocks.map((b) => ({ ...b, items: [...b.items] })), items: [...set.items] });

const withBlock = (draft: SetDraft, at: number, block: ItemBlock): SetDraft => ({ ...draft, blocks: draft.blocks.map((b, i) => (i === at ? block : b)) });

/** Puts an item in a block, or says in words why not. */
export function addToBlock(draft: SetDraft, at: number, id: number, data: StaticData): SetStep {
  const block = draft.blocks[at];
  if (draft.kind !== 'blocks' || !block) return { draft, why: 'Choose a block first.' };
  const item = data.items.get(id);
  if (!item) return { draft, why: 'That item is not in this patch.' };
  if (!item.shop) return { draft, why: `${item.name} is not in the Summoner's Rift shop.` };
  if (block.items.some((held) => held === id || data.items.get(held)?.name === item.name)) return { draft, why: `${item.name} is already in ${block.name || `block ${at + 1}`}.` };
  if (block.items.length >= BLOCK_ITEMS_MAX) return { draft, why: `A block holds ${BLOCK_ITEMS_MAX} items: take one out first.` };
  return { draft: withBlock(draft, at, { ...block, items: [...block.items, id] }), why: null };
}

export function takeFromBlock(draft: SetDraft, at: number, place: number): SetDraft {
  const block = draft.blocks[at];
  return block ? withBlock(draft, at, { ...block, items: block.items.filter((_, i) => i !== place) }) : draft;
}

export function addBlock(draft: SetDraft): SetStep {
  if (draft.kind !== 'blocks') return { draft, why: 'Only a set of blocks has blocks.' };
  if (draft.blocks.length >= BLOCKS_MAX) return { draft, why: `A set holds ${BLOCKS_MAX} blocks: remove one first.` };
  let n = draft.blocks.length + 1;
  while (draft.blocks.some((b) => sameName(b.name, `BLOCK ${n}`))) n += 1;
  return { draft: { ...draft, blocks: [...draft.blocks, { name: `BLOCK ${n}`, items: [], ticked: true }] }, why: null };
}

export function removeBlock(draft: SetDraft, at: number): SetStep {
  if (draft.blocks.length <= 1) return { draft, why: 'A set of blocks keeps at least one block.' };
  return { draft: { ...draft, blocks: draft.blocks.filter((_, i) => i !== at) }, why: null };
}

export const renameBlock = (draft: SetDraft, at: number, name: string): SetDraft => {
  const block = draft.blocks[at];
  return block ? withBlock(draft, at, { ...block, name: name.slice(0, BLOCK_NAME_MAX) }) : draft;
};

export const tickBlock = (draft: SetDraft, at: number, ticked: boolean): SetDraft => {
  const block = draft.blocks[at];
  return block ? withBlock(draft, at, { ...block, ticked }) : draft;
};

/** Everything that stops the set being saved, as sentences, in the order the set is filled. None: it can be saved. */
export function setProblems(draft: SetDraft): string[] {
  const why: string[] = [];
  if (tidy(draft.name, SET_NAME_MAX).length === 0) why.push('Give the set a name first.');
  if (draft.kind === 'six') {
    if (draft.items.length === 0) why.push('A six-item set needs at least one item: put items in the planner, then take them.');
    return why;
  }
  draft.blocks.forEach((block, i) => {
    if (tidy(block.name, BLOCK_NAME_MAX).length === 0) why.push(`Block ${i + 1} needs a name.`);
  });
  const names = draft.blocks.map((b) => tidy(b.name, BLOCK_NAME_MAX)).filter(Boolean);
  const twice = names.find((name, i) => names.findIndex((other) => sameName(other, name)) !== i);
  if (twice) why.push(`Two blocks are called ${twice}: give one another name.`);
  if (draft.blocks.every((block) => block.items.length === 0)) why.push('Put at least one item in a block.');
  return why;
}

/** The items applying the set would offer, in order: a SIX set's items, or the ticked blocks' items one after another. */
export function itemsOfSet(set: SetDraft): number[] {
  if (set.kind === 'six') return set.items;
  const out: number[] = [];
  for (const block of set.blocks) if (block.ticked) for (const id of block.items) if (!out.includes(id)) out.push(id);
  return out;
}

export type Applied = { build: Build; placed: number; offered: number; left: number };

/**
 * The planner's build with the set applied: its champion and level stay, its items become as many of the set's as the
 * build's rules take, in order (six places, one pair of boots, nothing twice, nothing this patch no longer sells).
 */
export function applySet(set: SetDraft, base: Build, data: StaticData): Applied {
  const offered = itemsOfSet(set);
  let next: Build = { ...base, items: [] };
  for (const id of offered) if (refusal(next, id, data) === null) next = { ...next, items: [...next.items, id] };
  return { build: next, placed: next.items.length, offered: offered.length, left: offered.length - next.items.length };
}

/** What applying did, in one sentence. */
export function appliedWords(set: SetDraft, champion: string, applied: Applied): string {
  const ticked = set.kind === 'blocks' ? set.blocks.filter((b) => b.ticked).length : 0;
  if (applied.offered === 0)
    return set.kind === 'blocks' && ticked === 0 ? `${set.name} has no block ticked, so nothing was applied.` : `${set.name} has no item this patch sells, so nothing was applied.`;
  const left = applied.left > 0 ? ` ${applied.left} more did not fit (six places, one pair of boots, nothing twice).` : '';
  return `${set.name} applied to ${champion}: ${applied.placed} of ${BAG} places filled.${left}`;
}

function cleanBlock(value: unknown): ItemBlock | null {
  if (typeof value !== 'object' || value === null) return null;
  const { name, items, ticked } = value as Record<string, unknown>;
  if (typeof name !== 'string' || !Array.isArray(items) || typeof ticked !== 'boolean') return null;
  const clean: number[] = [];
  for (const id of items) if (whole(id) && !clean.includes(id) && clean.length < BLOCK_ITEMS_MAX) clean.push(id);
  const tidied = tidy(name, BLOCK_NAME_MAX);
  return tidied ? { name: tidied, items: clean, ticked } : null;
}

/** A set read back through one door (this browser's storage): anything that isn't a whole set is nothing. */
export function cleanSet(value: unknown): ItemSet | null {
  if (typeof value !== 'object' || value === null) return null;
  const { id, name, kind, blocks, items } = value as Record<string, unknown>;
  if (typeof id !== 'string' || !/^s\d+$/.test(id) || typeof name !== 'string' || (kind !== 'blocks' && kind !== 'six') || !Array.isArray(blocks) || !Array.isArray(items)) return null;
  const tidied = tidy(name, SET_NAME_MAX);
  if (!tidied) return null;
  if (kind === 'six') {
    const clean: number[] = [];
    for (const item of items) if (whole(item) && !clean.includes(item) && clean.length < BAG) clean.push(item);
    return clean.length > 0 ? { id, name: tidied, kind, blocks: [], items: clean } : null;
  }
  const kept = blocks.map(cleanBlock);
  if (kept.length === 0 || kept.length > BLOCKS_MAX || kept.some((b) => b === null)) return null;
  const list = kept as ItemBlock[];
  return list.some((b) => b.items.length > 0) ? { id, name: tidied, kind, blocks: list, items: [] } : null;
}

/** The saved sets, oldest first. Anything that isn't a whole set, or repeats a place or a name, is left out. */
export function savedSets(storage: KeyValue | null, where: string): ItemSet[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(where);
    const list: unknown = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    const out: ItemSet[] = [];
    for (const entry of list) {
      const set = cleanSet(entry);
      if (set && !out.some((held) => held.id === set.id || sameName(held.name, set.name))) out.push(set);
    }
    return out.slice(0, SETS_KEPT);
  } catch {
    return [];
  }
}

function write(storage: KeyValue, where: string, sets: ItemSet[]): string | null {
  try {
    storage.setItem(where, JSON.stringify(sets));
    return null;
  } catch {
    return NO_ROOM;
  }
}

function freeId(sets: ItemSet[]): string {
  for (let n = 1; ; n += 1) if (!sets.some((set) => set.id === `s${n}`)) return `s${n}`;
}

export type SetShelf = { ok: true; sets: ItemSet[]; set: ItemSet } | { ok: false; why: string[] };

/** Saves the draft over its own set when it has one, as a new set otherwise; refused in words. */
export function saveSet(storage: KeyValue | null, draft: SetDraft, where: string): SetShelf {
  const why = setProblems(draft);
  if (why.length > 0) return { ok: false, why };
  if (!storage) return { ok: false, why: [NO_STORAGE] };
  const held = savedSets(storage, where);
  const own = draft.id !== null && held.some((set) => set.id === draft.id) ? draft.id : null;
  const name = tidy(draft.name, SET_NAME_MAX);
  if (held.some((set) => set.id !== own && sameName(set.name, name))) return { ok: false, why: [`Another set is already called ${name}: give this one another name.`] };
  if (own === null && held.length >= SETS_KEPT) return { ok: false, why: [`${SETS_KEPT} sets are saved already: remove one first.`] };
  const set: ItemSet =
    draft.kind === 'six'
      ? { id: own ?? freeId(held), name, kind: 'six', blocks: [], items: draft.items.slice(0, BAG) }
      : { id: own ?? freeId(held), name, kind: 'blocks', blocks: draft.blocks.map((b) => ({ ...b, name: tidy(b.name, BLOCK_NAME_MAX) })), items: [] };
  const sets = own === null ? [...held, set] : held.map((entry) => (entry.id === own ? set : entry));
  const failed = write(storage, where, sets);
  return failed ? { ok: false, why: [failed] } : { ok: true, sets, set };
}

/** A second set with the same items, named `NAME (2)`, `NAME (3)`. */
export function copySet(storage: KeyValue | null, id: string, where: string): SetShelf {
  if (!storage) return { ok: false, why: [NO_STORAGE] };
  const held = savedSets(storage, where);
  const target = held.find((set) => set.id === id);
  if (!target) return { ok: false, why: ['That set is no longer saved.'] };
  if (held.length >= SETS_KEPT) return { ok: false, why: [`${SETS_KEPT} sets are saved already: remove one first.`] };
  const base = target.name.replace(/ \(\d+\)$/, '');
  let name = '';
  for (let n = 2; ; n += 1) {
    const tail = ` (${n})`;
    name = `${base.slice(0, SET_NAME_MAX - tail.length).trimEnd()}${tail}`;
    if (!held.some((set) => sameName(set.name, name))) break;
  }
  const set: ItemSet = { ...draftOfSet(target), id: freeId(held), name };
  const sets = [...held, set];
  const failed = write(storage, where, sets);
  return failed ? { ok: false, why: [failed] } : { ok: true, sets, set };
}

/** Removes a saved set. The shelf as it now stands, or null when the browser refused. */
export function removeSet(storage: KeyValue | null, id: string, where: string): ItemSet[] | null {
  if (!storage) return null;
  const sets = savedSets(storage, where).filter((set) => set.id !== id);
  return write(storage, where, sets) === null ? sets : null;
}

/** Ticks or unticks a saved set's block and keeps it so (what LIVE applies is what the planner last ticked). */
export function tickSaved(storage: KeyValue | null, id: string, at: number, ticked: boolean, where: string): ItemSet[] | null {
  if (!storage) return null;
  const held = savedSets(storage, where);
  const sets = held.map((set) => (set.id === id && set.kind === 'blocks' ? { ...set, blocks: set.blocks.map((b, i) => (i === at ? { ...b, ticked } : b)) } : set));
  return write(storage, where, sets) === null ? sets : null;
}
