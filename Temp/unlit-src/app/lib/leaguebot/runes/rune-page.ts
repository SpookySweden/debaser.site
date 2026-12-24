/**
 * A rune page as the game builds one (R1201-36; SPEC-leaguebot-20.md, "Rune pages"): one keystone and one rune from
 * each of the three rows below it in a first path, two runes from two different rows of a second path, and three stat
 * shards, one a row. A page that breaks a rule cannot be saved, and every reason is said in words (`pageProblems`).
 * The paths and their rows are Riot's own (Data Dragon's `runesReforged.json`, kept in its shape by `static-data.ts`).
 * Pure: no fetching, no React, nothing remembered (that is `rune-store.ts`).
 */

export type RuneChoice = { id: number; name: string; icon: string };
/** One of the game's paths. `rows[0]` is its keystones; `rows[1]` to `rows[3]` are its three rows of lesser runes. */
export type RunePath = RuneChoice & { rows: RuneChoice[][] };

/**
 * The stat shards. Data Dragon does not list them, so these ten lines are kept by hand (the coordinator's ruling,
 * 2026-12-01: no new host for them): the patch they were last set out in, then nine places, three rows of three.
 * Names only: what a shard gives in numbers belongs to R1201-38.
 */
export const SHARDS_PATCH = '14.10';
export const SHARD_ROWS: readonly (readonly { id: number; name: string }[])[] = [
  [{ id: 5008, name: 'Adaptive Force' }, { id: 5005, name: 'Attack Speed' }, { id: 5007, name: 'Ability Haste' }],
  [{ id: 5008, name: 'Adaptive Force' }, { id: 5010, name: 'Move Speed' }, { id: 5001, name: 'Health Scaling' }],
  [{ id: 5011, name: 'Health' }, { id: 5013, name: 'Tenacity and Slow Resist' }, { id: 5001, name: 'Health Scaling' }],
];

export const PAGE_NAME_MAX = 30;
export const LESSER_ROWS = 3;
export const SECOND_RUNES = 2;

/** A saved page: whole, and by the rules when it was saved. */
export type RunePage = {
  id: string;
  name: string;
  primary: number;
  keystone: number;
  /** One from each of the first path's three lesser rows, top row first. */
  minors: number[];
  secondary: number;
  /** Two from the second path, the earlier choice first. */
  second: number[];
  /** One a shard row, top row first. */
  shards: number[];
};

/** A page while it is being made: any place may still be empty. `id` is null until it has been saved once. */
export type RuneDraft = {
  id: string | null;
  name: string;
  primary: number | null;
  keystone: number | null;
  minors: (number | null)[];
  secondary: number | null;
  second: number[];
  shards: (number | null)[];
};

/** One press on a draft: the draft as it now stands, and why nothing changed when the press was refused. */
export type Step = { draft: RuneDraft; why: string | null };

const whole = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value > 0;
export const tidyName = (name: string) => name.replace(/\s+/g, ' ').trim().slice(0, PAGE_NAME_MAX);

export function emptyDraft(): RuneDraft {
  return { id: null, name: '', primary: null, keystone: null, minors: [null, null, null], secondary: null, second: [], shards: [null, null, null] };
}

export function draftOf(page: RunePage): RuneDraft {
  return { id: page.id, name: page.name, primary: page.primary, keystone: page.keystone, minors: [...page.minors], secondary: page.secondary, second: [...page.second], shards: [...page.shards] };
}

const pathOf = (paths: RunePath[], id: number | null) => (id === null ? null : (paths.find((path) => path.id === id) ?? null));
/** The row of a path a rune sits in (0 is the keystones), or -1. */
const rowOf = (path: RunePath | null, rune: number) => (path ? path.rows.findIndex((row) => row.some((choice) => choice.id === rune)) : -1);

/** Chooses the first path. Its keystone and three runes start again; a second path that is now the same one is emptied. */
export function pickFirstPath(draft: RuneDraft, pathId: number, paths: RunePath[]): Step {
  if (!pathOf(paths, pathId)) return { draft, why: 'That path is not in this patch.' };
  if (draft.primary === pathId) return { draft, why: null };
  const clash = draft.secondary === pathId;
  return {
    draft: { ...draft, primary: pathId, keystone: null, minors: [null, null, null], secondary: clash ? null : draft.secondary, second: clash ? [] : draft.second },
    why: null,
  };
}

/** Chooses the second path, which must be a different one from the first. Its two runes start again. */
export function pickSecondPath(draft: RuneDraft, pathId: number, paths: RunePath[]): Step {
  if (!pathOf(paths, pathId)) return { draft, why: 'That path is not in this patch.' };
  if (draft.primary === pathId) return { draft, why: 'The second path must be a different path from the first.' };
  if (draft.secondary === pathId) return { draft, why: null };
  return { draft: { ...draft, secondary: pathId, second: [] }, why: null };
}

/**
 * Chooses a rune, which goes to the one place the game has for it. In the first path: the keystone, or its row. In
 * the second path: a rune in a row already used takes that row's place; a third choice takes the place of the earlier
 * of the two, as in the game.
 */
export function pickRune(draft: RuneDraft, rune: number, paths: RunePath[]): Step {
  const first = pathOf(paths, draft.primary);
  const row = rowOf(first, rune);
  if (row === 0) return { draft: { ...draft, keystone: rune }, why: null };
  if (row > 0) return { draft: { ...draft, minors: draft.minors.map((held, index) => (index === row - 1 ? rune : held)) }, why: null };
  const second = pathOf(paths, draft.secondary);
  const secondRow = rowOf(second, rune);
  if (secondRow === 0) return { draft, why: 'A keystone comes from the first path only.' };
  if (secondRow < 0) return { draft, why: 'That rune is in neither path of this page.' };
  if (draft.second.includes(rune)) return { draft, why: null };
  const sameRow = draft.second.find((held) => rowOf(second, held) === secondRow);
  const kept = sameRow !== undefined ? draft.second.filter((held) => held !== sameRow) : draft.second.slice(-(SECOND_RUNES - 1));
  return { draft: { ...draft, second: [...kept, rune] }, why: null };
}

/** Chooses the shard of one shard row (0 is the top row). */
export function pickShard(draft: RuneDraft, row: number, shard: number): Step {
  const choices = SHARD_ROWS[row];
  if (!choices) return { draft, why: 'There are three rows of shards.' };
  if (!choices.some((choice) => choice.id === shard)) return { draft, why: `That shard is not in shard row ${row + 1}.` };
  return { draft: { ...draft, shards: draft.shards.map((held, index) => (index === row ? shard : held)) }, why: null };
}

/**
 * Every reason this draft cannot be saved yet, in words and in the order the page is filled; none when it is a page
 * the game would take. A page kept from an older patch is read by the same rules, so a rune Riot has since moved or
 * removed is named here rather than drawn as a number.
 */
export function pageProblems(draft: RuneDraft, paths: RunePath[]): string[] {
  const why: string[] = [];
  if (tidyName(draft.name).length === 0) why.push('Give the page a name first.');
  const first = pathOf(paths, draft.primary);
  if (draft.primary === null) why.push('Choose a first path.');
  else if (!first) why.push('The first path of this page is not in this patch: choose a first path.');
  else {
    if (draft.keystone === null) why.push(`Choose a keystone from ${first.name}.`);
    else if (rowOf(first, draft.keystone) !== 0) why.push(`The keystone of this page is not a keystone of ${first.name} in this patch: choose another.`);
    for (let row = 1; row <= LESSER_ROWS; row += 1) {
      const held = draft.minors[row - 1] ?? null;
      if (held === null) why.push(`Choose a rune from row ${row} of ${first.name}.`);
      else if (rowOf(first, held) !== row) why.push(`The rune in row ${row} is not in that row of ${first.name} in this patch: choose another.`);
    }
  }
  const second = pathOf(paths, draft.secondary);
  if (draft.secondary === null) why.push('Choose a second path.');
  else if (draft.secondary === draft.primary) why.push('The second path must be a different path from the first.');
  else if (!second) why.push('The second path of this page is not in this patch: choose a second path.');
  else {
    const rows = draft.second.map((held) => rowOf(second, held));
    if (rows.some((row) => row === 0)) why.push('A keystone comes from the first path only.');
    else if (rows.some((row) => row < 0)) why.push(`A rune of the second path is not in ${second.name} in this patch: choose another.`);
    else if (draft.second.length > SECOND_RUNES) why.push(`The second path gives two runes: ${draft.second.length} are chosen.`);
    else if (draft.second.length < SECOND_RUNES) why.push(`Choose two runes from ${second.name}: ${draft.second.length} chosen.`);
    else if (rows[0] === rows[1]) why.push(`The two runes from ${second.name} must come from different rows.`);
  }
  SHARD_ROWS.forEach((choices, row) => {
    const held = draft.shards[row] ?? null;
    if (held === null) why.push(`Choose a shard for shard row ${row + 1}.`);
    else if (!choices.some((choice) => choice.id === held)) why.push(`The shard in shard row ${row + 1} is not in that row: choose another.`);
  });
  return why;
}

/** The draft as a whole page (without its place on the shelf), or every reason it is not one yet. */
export function finishPage(draft: RuneDraft, paths: RunePath[]): { ok: true; page: Omit<RunePage, 'id'> } | { ok: false; why: string[] } {
  const why = pageProblems(draft, paths);
  if (why.length > 0) return { ok: false, why };
  return {
    ok: true,
    page: {
      name: tidyName(draft.name),
      primary: draft.primary as number,
      keystone: draft.keystone as number,
      minors: draft.minors as number[],
      secondary: draft.secondary as number,
      second: [...draft.second],
      shards: draft.shards as number[],
    },
  };
}

/**
 * A page read back through one door (this browser's storage): its shape only, anything else is nothing. Whether its
 * runes still stand in today's patch is `pageProblems`' question, asked when the paths are known.
 */
export function cleanPage(value: unknown): RunePage | null {
  if (typeof value !== 'object' || value === null) return null;
  const { id, name, primary, keystone, minors, secondary, second, shards } = value as Record<string, unknown>;
  const list = (given: unknown, length: number): given is number[] => Array.isArray(given) && given.length === length && given.every(whole);
  if (typeof id !== 'string' || !/^p\d{1,6}$/.test(id) || typeof name !== 'string' || tidyName(name).length === 0) return null;
  if (!whole(primary) || !whole(keystone) || !whole(secondary) || !list(minors, LESSER_ROWS) || !list(second, SECOND_RUNES) || !list(shards, SHARD_ROWS.length)) return null;
  return { id, name: tidyName(name), primary, keystone, minors: [...minors], secondary, second: [...second], shards: [...shards] };
}
