import { USING_MOCK_AUTH } from '../auth/auth-repository';
import { getSupabaseBrowserClient } from '../supabase/client';
import { BACKDROPS, DEFAULT_BACKDROP, backdropState, savedBackdropState, setBackdrop, subscribeToSavedBackdrop, wearBackdrop, type BackdropId } from '../ui/backdrop-slot';
import { createWindowSlot } from '../ui/window-slot';
import { OMEGA_D5_BASE, OMEGA_LET_GO, OMEGA_OLD_DEFAULTS, OMEGA_OLD_SAVED_BASE, OMEGA_ONE_LOOK_BASE, OMEGA_ONE_LOOK_DEFAULTS } from './cyclical/looks';
import { parseSaved, savedObject, SAVED_MAX, type SavedSetting } from './cyclical/saved-settings';
import { parseLocks, parseSway, parseValues, sameValues, type BackdropDef, type Values } from './knobs';
import { BACKDROP_DEFS, backdropDef } from './registry';
import { applyThemeToBackdrops, subscribeToApplyTheme } from './theme-pref';
import { THEME_KEY } from './theme-switch';
import { seenInNow, subscribeToSeenIn } from './seeing/seen-in';
import { showingNow, subscribeToShow } from './show-view';
import { SAME_FOR_ALL, sharedAsked } from './shared-universe/deeds';
import { STARFIELD_PLUS_OLD_DEFAULTS } from './starfieldplus/def';

/** What OMEGA is seen in, among its values (`withWay`). Up here because the browser's copies are written back while this file is still loading. */
const WAY_KEY = 'layer';

/**
 * Every background's settings as the site holds them (SPEC-aquarium-settings.md, then SPEC-backgrounds.md): a store outside
 * React, the MODULOS arrangement (`../ui/modules-slot.ts`). This browser's copy draws the background at once and is all a
 * signed-out visitor has; a signed-in person's settings are saved to their account as well, in one row of `user_aquarium`,
 * which only they can read or write, so their backgrounds follow them between machines.
 *
 * The row is the aquarium's knobs at its top level (as it was when the aquarium was the only one), the BACKGROUND choice
 * (`backdrop`), and every other background's settings under `scenes`. In the browser each background has its own key, and the
 * choice stays under its own (`../ui/backdrop-slot.ts`), which the boot script reads before the first paint.
 *
 * Besides its knobs' values a background keeps two things about its knobs: which are LOCKED (PARTY and the looks leave them
 * alone) and which SWAY, and between what marks. They are stored beside the values as `_locks` and `_sway`.
 *
 * Saving to accounts is switched on by `NEXT_PUBLIC_AQUARIUM_DATA_SOURCE=supabase` (set since the table was added, 2026-11-15;
 * without it a signed-in person's settings are kept in their browser like a visitor's and nothing asks the database). Under
 * mock sign-in the "account" is this browser's storage, one entry a person.
 */

/** `saved`: CYCLICAL OMEGA's own SAVED SETTINGS (cyclical/saved-settings.ts); other backgrounds have none, and an OMEGA with none has the field absent. */
export type Extras = { locks: readonly string[]; sway: Readonly<Record<string, readonly [number, number]>>; saved?: readonly SavedSetting[] };
/** One background's settings: its knobs' values, and what is locked and swaying. */
export type Scene = { values: Values; extras: Extras };
type Scenes = Readonly<Record<string, Scene>>;

/** What an account holds: every background's settings, and which background is on. */
export type SavedBackdrops = { scenes: Scenes; backdrop: BackdropId };

export type BackdropStore = {
  /** Null when this account has saved nothing yet. */
  read(person: string): Promise<SavedBackdrops | null>;
  save(person: string, saved: SavedBackdrops): Promise<void>;
};

export const NO_EXTRAS: Extras = { locks: [], sway: {} };

/**
 * The backgrounds whose defaults have moved since settings were first saved lean (R1201-34, 2026-12-02: STARFIELDPLUS now
 * comes as POP on a 3 px grid), with what they came as before. A stored copy leaves out every value that was the default
 * when it was written, so each copy written since carries the stamp `_d: 2`: a copy without it, holding knobs, is filled out
 * from the old defaults, and the knobs its owner never moved stay as they had them. A copy without the stamp and without
 * knobs (nothing moved, or nothing saved) starts on the new defaults. The limit: somebody who chose exactly the old defaults
 * saved nothing, so they move to POP too.
 */
// CYCLICAL OMEGA (ONE LOOK, Luke, 2026-12-12: one default, UNSEEN's): DETAIL now comes HIGH where it came AUTO. Somebody who had moved
// anything keeps the DETAIL they had; somebody who had moved nothing starts on the one default.
// D5 (Luke, 2026-12-18): DETAIL comes AUTO again. A copy stamped `_d: 2` was written while it came HIGH, and keeps HIGH; OMEGA's
// copies written since carry `_d: 3`. Each background has its own stamp (STARFIELDPLUS's stays 2), and what a copy holding knobs
// was written against, by the stamp it carries (`other`: no stamp, or any but these).
// NATURAL FIRST (Luke, 2026-12-22): COLOURS comes TRUE where it came MIX, and copies written since carry `_d: 4`. This one is not kept for
// those who moved something else (`LET_GO`): he wants OMEGA to open in it for everybody who picked no colours of their own.
const DEFAULTS_STAMPS: Readonly<Record<string, number>> = { starfieldplus: 2, cyclical: 4 };
const MOVED_DEFAULTS: Readonly<Record<string, { readonly other: Values; readonly [stamp: number]: Values }>> = {
  starfieldplus: { other: STARFIELD_PLUS_OLD_DEFAULTS },
  cyclical: { other: OMEGA_OLD_DEFAULTS, 2: OMEGA_ONE_LOOK_DEFAULTS, 3: {} },
};
/** Values that were a default and, in a copy written before today's defaults, read as today's instead. */
const LET_GO: Readonly<Record<string, Values>> = { cyclical: OMEGA_LET_GO };
/** What a stored copy holding knobs was written lean against, where it differs from the def's defaults now; none for one up to date. */
function movedFor(id: string, held: Record<string, unknown>): Values | undefined {
  const moved = MOVED_DEFAULTS[id];
  if (moved === undefined || held._d === DEFAULTS_STAMPS[id]) return undefined;
  return (typeof held._d === 'number' ? moved[held._d] : undefined) ?? moved.other;
}

/**
 * The backgrounds that keep a list of SAVED SETTINGS beside their knobs (`_saved`), each entry stored lean against this frozen set of
 * values and not against the def's defaults, so a default that moves later moves nothing the person saved.
 * ONE LOOK (2026-12-12): the frozen set is now the one default. A list written before it (no `_sb` stamp) was stored lean against
 * CLASSIC, and is read against that: every entry loads with exactly the values it had. A list written from then carried `_sb: 2`,
 * read against the one default as it was until D5 (2026-12-18, DETAIL HIGH); one written since carries `_sb: 3`.
 * NATURAL (2026-12-22) moved the default and not this: the base stays the default with COLOURS MIX, so an entry in TRUE says so itself, and a
 * page still open from before that day reads every entry as it was.
 */
const SAVED_BASES: Readonly<Record<string, Values>> = { cyclical: OMEGA_D5_BASE };
/** By the stamp a list carries, what it was stored lean against, where that is not today's. */
const STAMPED_SAVED_BASES: Readonly<Record<string, Readonly<Record<number, Values>>>> = { cyclical: { 2: OMEGA_ONE_LOOK_BASE } };
const LEGACY_SAVED_BASES: Readonly<Record<string, Values>> = { cyclical: OMEGA_OLD_SAVED_BASE };
const SAVED_BASE_STAMP = 3;

/** A background's stored object read back: its values, and its locks and sways. */
function parseScene(def: BackdropDef, raw: unknown): Scene {
  const held = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const old = movedFor(def.id, held);
  const before = old !== undefined && def.knobs.some((knob) => knob.key in held);
  // Over the registry's defaults, which carry what every background is given beside its own knobs ([ THEME ]).
  const stamped = typeof held._sb === 'number' ? STAMPED_SAVED_BASES[def.id]?.[held._sb] : undefined;
  const base = held._sb === SAVED_BASE_STAMP ? SAVED_BASES[def.id] : (stamped ?? LEGACY_SAVED_BASES[def.id] ?? SAVED_BASES[def.id]);
  const saved = base === undefined ? [] : parseSaved(def, held._saved, base);
  const parsed = parseValues(before ? { ...def, defaults: { ...def.defaults, ...old } } : def, raw);
  // THEME is the one preference's now (`./theme-pref.ts`), whatever a stored copy says: it reads as the default, so "untouched" holds.
  const values: Values = parsed[THEME_KEY] === def.defaults[THEME_KEY] ? { ...parsed } : { ...parsed, [THEME_KEY]: def.defaults[THEME_KEY] };
  if (old !== undefined) for (const [key, was] of Object.entries(LET_GO[def.id] ?? {})) if (values[key] === was) values[key] = def.defaults[key];
  return {
    values,
    extras: { locks: parseLocks(def, held._locks), sway: parseSway(def, held._sway), ...(saved.length > 0 ? { saved } : {}) },
  };
}

/**
 * A background's settings as they are stored: the values, with the locks and sways beside them when there are any. `lean`
 * leaves out every value that is as the background comes (reading it back fills them in), which is how the account's row is
 * written: five backgrounds of every knob would be most of the 4 KB the database allows it.
 */
function sceneObject(scene: Scene, lean?: BackdropDef, keepSaved = SAVED_MAX): Record<string, unknown> {
  const stored: Record<string, unknown> = {};
  // THEME is never stored with a background: it is the one preference's (`./theme-pref.ts`).
  for (const [key, value] of Object.entries(scene.values)) if (key !== THEME_KEY && key !== WAY_KEY && (lean === undefined || lean.defaults[key] !== value)) stored[key] = value;
  if (scene.extras.locks.length > 0) stored._locks = scene.extras.locks;
  if (Object.keys(scene.extras.sway).length > 0) stored._sway = scene.extras.sway;
  // The saved settings, lean against their frozen base; as many as the account's row has room for (see `rowObject`).
  const base = lean === undefined ? undefined : SAVED_BASES[lean.id];
  if (lean !== undefined && base !== undefined && scene.extras.saved !== undefined && scene.extras.saved.length > 0 && keepSaved > 0) {
    stored._saved = savedObject(scene.extras.saved.slice(0, keepSaved), lean, base);
    stored._sb = SAVED_BASE_STAMP;
  }
  // Written against the new defaults (see MOVED_DEFAULTS), so it is never read against the old ones. A copy holding no knob
  // needs no stamp: it reads as the new defaults either way, and the row of somebody who moved nothing stays two words.
  if (lean !== undefined && MOVED_DEFAULTS[lean.id] !== undefined && lean.knobs.some((knob) => knob.key in stored)) stored._d = DEFAULTS_STAMPS[lean.id];
  return stored;
}

/** An account's row read back through the same checks as everything else. */
export function parseSavedBackdrops(raw: unknown): SavedBackdrops {
  const held = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const nested = typeof held.scenes === 'object' && held.scenes !== null ? (held.scenes as Record<string, unknown>) : {};
  const scenes: Record<string, Scene> = {};
  for (const def of BACKDROP_DEFS) scenes[def.id] = parseScene(def, def.id === 'aquarium' ? raw : nested[def.id]);
  // The choice is read only from a row written since the starting look moved (`v: 2`, R1201-34, "Everyone once"): an older
  // row's choice is left as it lies, so a signed-in visitor lands on the starting look once. Its numbers (`scenes`) are always read.
  const fresh = typeof held.v === 'number' && held.v >= 2;
  const backdrop = (fresh ? BACKDROPS.find((option) => option.id === held.backdrop)?.id : undefined) ?? savedBackdropState().id;
  return { scenes, backdrop };
}

/** The most the account's row is let grow to, as text: well inside the 4096 bytes the table's check allows. */
export const ROW_ROOM = 3400;

/**
 * The row as it is saved: lean (see `sceneObject`), and if somebody has swayed and locked so much that it would still be too
 * big for the table, the sways and then the locks of the backgrounds that are not on are left out, so a save is never refused.
 */
export function rowObject(saved: SavedBackdrops): Record<string, unknown> {
  const build = (skip: (id: string, what: '_sway' | '_locks') => boolean, keepSaved = SAVED_MAX): Record<string, unknown> => {
    const scenes: Record<string, unknown> = {};
    let top: Record<string, unknown> = {};
    for (const def of BACKDROP_DEFS) {
      const scene = saved.scenes[def.id];
      if (scene === undefined) continue;
      const stored = sceneObject(scene, def, keepSaved);
      if (skip(def.id, '_sway')) delete stored._sway;
      if (skip(def.id, '_locks')) delete stored._locks;
      if (def.id === 'aquarium') top = stored;
      else if (Object.keys(stored).length > 0) scenes[def.id] = stored;
    }
    return { v: 2, ...top, backdrop: saved.backdrop, ...(Object.keys(scenes).length > 0 ? { scenes } : {}) };
  };
  const fits = (row: Record<string, unknown>) => JSON.stringify(row).length <= ROW_ROOM;
  const off = (id: string) => id !== saved.backdrop;
  const tries: ((id: string, what: '_sway' | '_locks') => boolean)[] = [() => false, (id, what) => off(id) && what === '_sway', (id) => off(id), (_id, what) => what === '_sway', () => true];
  for (const skip of tries) {
    const row = build(skip);
    if (fits(row)) return row;
  }
  // Still too big: the saved settings the row has no room for are left out of the ACCOUNT's copy, the last first (this browser's
  // copy keeps them all). Nothing else is left out for them: the sways and locks went first, above.
  for (let keep = SAVED_MAX - 1; keep >= 0; keep -= 1) {
    const row = build(() => true, keep);
    if (fits(row)) return row;
  }
  return build(() => true, 0);
}

const MOCK_KEY = 'debaser.aquarium.mock.v1';

function readMock(): Record<string, unknown> {
  try {
    const raw = window.localStorage.getItem(MOCK_KEY);
    const parsed = raw === null ? {} : (JSON.parse(raw) as unknown);
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

const MOCK_STORE: BackdropStore = {
  read: async (person) => {
    const held = readMock()[person];
    return held === undefined ? null : parseSavedBackdrops(held);
  },
  save: async (person, saved) => {
    window.localStorage.setItem(MOCK_KEY, JSON.stringify({ ...readMock(), [person]: rowObject(saved) }));
  },
};

const SUPABASE_STORE: BackdropStore = {
  read: async (person) => {
    const client = getSupabaseBrowserClient();
    if (client === null) throw new Error('No database.');
    const { data, error } = await client.from('user_aquarium').select('settings').eq('person', person).maybeSingle();
    if (error) throw new Error('Your backgrounds could not be read.');
    return data === null ? null : parseSavedBackdrops((data as { settings: unknown }).settings);
  },
  save: async (person, saved) => {
    const client = getSupabaseBrowserClient();
    if (client === null) throw new Error('No database.');
    const { error } = await client.from('user_aquarium').upsert({ person, settings: rowObject(saved) });
    if (error) throw new Error('Your backgrounds could not be saved.');
  },
};

/** Where accounts' settings are kept; null while accounts aren't being saved to (see the note at the top). */
function store(): BackdropStore | null {
  if (USING_MOCK_AUTH) return MOCK_STORE;
  return process.env.NEXT_PUBLIC_AQUARIUM_DATA_SOURCE === 'supabase' ? SUPABASE_STORE : null;
}

/** The aquarium keeps the key it had when it was the only background. */
const browserKey = (id: string) => (id === 'aquarium' ? 'debaser.site.aquarium.v1' : `debaser.site.backdrop.${id}.v1`);
/** Whose account this browser's copies last came from or went to; absent while they are only ever a visitor's. */
const OWNER_KEY = 'debaser.site.aquarium.owner.v1';

function browserOwner(): string | null {
  try {
    return window.localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
}

function setBrowserOwner(person: string): void {
  try {
    window.localStorage.setItem(OWNER_KEY, person);
  } catch {
    // Without storage there is no copy to mix up either.
  }
}

/**
 * STARFIELD's AFTERGLOW came at 30 until R1201-31 (2026-12-01, Luke: "lets do 10 percent default"), and this browser's copy kept
 * every value whole, so a 30 here is the old default, not a choice. Read once, it becomes the new 10 and the copy is written
 * back lean; the marker means a 30 somebody sets after that stays.
 */
const GLOW_10_KEY = 'debaser.site.backdrop.starfieldplus.afterglow10.v1';

/** Marks this browser as past the change the first time STARFIELD is read here, stored copy or none. */
function oldGlowDropped(def: BackdropDef, raw: unknown): boolean {
  if (def.id !== 'starfieldplus' || window.localStorage.getItem(GLOW_10_KEY) !== null) return false;
  window.localStorage.setItem(GLOW_10_KEY, '1');
  if (typeof raw !== 'object' || raw === null) return false;
  const held = raw as Record<string, unknown>;
  if (held.afterglow !== 30) return false;
  delete held.afterglow;
  return true;
}

function readBrowser(def: BackdropDef): Scene {
  if (typeof window === 'undefined') return { values: def.defaults, extras: NO_EXTRAS };
  try {
    const stored = window.localStorage.getItem(browserKey(def.id));
    const raw: unknown = stored === null ? null : JSON.parse(stored);
    const dropped = oldGlowDropped(def, raw);
    if (stored === null) return { values: def.defaults, extras: NO_EXTRAS };
    const scene = parseScene(def, raw);
    if (dropped) writeBrowser(def.id, scene);
    // The default itself, when that is what was stored: "is it the default?" is then one comparison.
    return sameValues(def, scene.values, def.defaults) ? { ...scene, values: def.defaults } : scene;
  } catch {
    return { values: def.defaults, extras: NO_EXTRAS };
  }
}

/** This browser's copy, lean like the account's row (R1201-31): a default changed later reaches knobs nobody moved. */
function writeBrowser(id: string, scene: Scene): void {
  try {
    window.localStorage.setItem(browserKey(id), JSON.stringify(sceneObject(scene, backdropDef(id) ?? undefined)));
  } catch {
    // Private windows and full storage: the background still follows for this visit.
  }
}

const scenesSlot = createWindowSlot<Scenes>(Object.fromEntries(BACKDROP_DEFS.map((def) => [def.id, readBrowser(def)])));
const failedSlot = createWindowSlot<boolean>(false);

/*
 * WORN, NOT SAVED (SPEC-profile-pages.md, part 2): a profile's owner's knobs for their background, drawn while the profile
 * is open. `backdropValues` (what the renderers read) gives them ahead of the reader's own; the store, this browser's
 * copy and the account's copy never see them. A knob of the reader's own ends the wearing.
 */
let wornScene: { id: string; values: Values } | null = null;
const wornSceneListeners = new Set<() => void>();

/** Hears a knob change, or worn knobs going on or off, or APPLY THEME TO BACKDROPS turned over. */
export function subscribeToBackdropScenes(listener: () => void): () => void {
  const unsubscribe = scenesSlot.subscribe(listener);
  const stopTheme = subscribeToApplyTheme(listener);
  const stopWay = subscribeToSeenIn(listener);
  const stopShow = subscribeToShow(listener);
  wornSceneListeners.add(listener);
  return () => {
    unsubscribe();
    stopTheme();
    stopWay();
    stopShow();
    wornSceneListeners.delete(listener);
  };
}

/**
 * APPLY THEME TO BACKDROPS (ONE LOOK, `./theme-pref.ts`): every background's `[ THEME ]` is the one preference, whatever a stored,
 * worn or eased copy says. The same object back while it already says so; otherwise one copy kept per set of values and answer, so
 * "the same object until a knob changes" still holds.
 */
const THEMED = new WeakMap<Values, Values>();
const UNTHEMED = new WeakMap<Values, Values>();
/** What OMEGA is seen in, laid over its values whoever's they are (`./seeing/seen-in.ts`): the reader's own choice, never stored with them. */
const SEEN = new Map<string, WeakMap<Values, Values>>();
function withWay(id: string, values: Values): Values {
  if (id !== 'cyclical') return values;
  const way = seenInNow();
  if (values[WAY_KEY] === way) return values;
  let cache = SEEN.get(way);
  if (cache === undefined) SEEN.set(way, (cache = new WeakMap()));
  const kept = cache.get(values);
  if (kept !== undefined) return kept;
  const next = { ...values, [WAY_KEY]: way };
  cache.set(values, next);
  return next;
}

/**
 * SHOW VIEW (`./show-view.ts`), laid over OMEGA's values while it is up: `showing` (the drawing leaves dropped holes out, and a press drops none) and MAN-MADE off. Never stored: with it
 * down the same object comes back.
 */
const SHOWN = new WeakMap<Values, Values>();
function withShow(id: string, values: Values): Values {
  if (id !== 'cyclical' || !showingNow()) return values;
  const kept = SHOWN.get(values);
  if (kept !== undefined) return kept;
  const next = { ...values, showing: true, manmade: false };
  SHOWN.set(values, next);
  return next;
}

/** ONE SHARED UNIVERSE (`?shared=1`): one length of cycle and one web for all, laid over OMEGA's values. Never stored. */
const SAME = new WeakMap<Values, Values>();
function withShared(id: string, values: Values): Values {
  if (id !== 'cyclical' || !sharedAsked()) return values;
  const kept = SAME.get(values);
  if (kept !== undefined) return kept;
  const next = { ...values, ...SAME_FOR_ALL };
  SAME.set(values, next);
  return next;
}

function withApplyTheme(values: Values): Values {
  const on = applyThemeToBackdrops();
  if (values[THEME_KEY] === on) return values;
  const cache = on ? THEMED : UNTHEMED;
  const kept = cache.get(values);
  if (kept !== undefined) return kept;
  const next = { ...values, [THEME_KEY]: on };
  cache.set(values, next);
  return next;
}

/** Wears one background's knobs without saving them (checked by the caller, `../profile/look.ts`); `null` takes them off. */
export function wearBackdropValues(id: string | null, values: Values | null): void {
  const next = id === null || values === null ? null : { id, values };
  if (next === null && wornScene === null) return;
  wornScene = next;
  for (const listener of wornSceneListeners) listener();
}

/** The worn knobs for a background, only while that background is the one worn: a choice of the reader's own background (`setBackdrop`) ends it. */
function wornKnobs(id: string): Values | null {
  return wornScene !== null && wornScene.id === id && backdropState() !== savedBackdropState() ? wornScene.values : null;
}

/*
 * EASED, NOT SAVED (R1201-14 step 5, `../ui/sky-ease.ts`): a slow machine's STARFIELDPLUS steps down once, quietly (fewer
 * systems, then a bigger dot), for this page only. Drawn under a profile's worn knobs and over the reader's own; never saved
 * anywhere. A knob of the reader's own ends it (they are in charge from then on).
 */
let eased: { id: string; values: Values } | null = null;

/** Eases some of a background's knobs for this page (`null` ends it). The rest stay the reader's own. */
export function easeBackdropValues(id: string, changes: Values | null): void {
  if (changes === null && eased === null) return;
  eased = changes === null ? null : { id, values: { ...savedBackdropValues(id), ...changes } };
  for (const listener of wornSceneListeners) listener();
}

function easedKnobs(id: string): Values | null {
  return eased !== null && eased.id === id ? eased.values : null;
}

/** Whether the reader's own knobs for a background are its defaults: nobody has moved one. */
export function backdropUntouched(id: string): boolean {
  const def = backdropDef(id);
  return def !== null && sameValues(def, scenesSlot.state()[id]?.values ?? def.defaults, def.defaults);
}

/** Whether a profile's knobs are being worn now. */
export const backdropKnobsWorn = (): boolean => wornScene !== null;

/** A background's settings as drawn: worn knobs ahead of eased ones ahead of the reader's own. The same object until one of its knobs changes. */
export function backdropValues(id: string): Values {
  return withShow(id, withWay(id, withApplyTheme(withShared(id, wornKnobs(id) ?? easedKnobs(id) ?? scenesSlot.state()[id]?.values ?? backdropDef(id)?.defaults ?? {}))));
}

/** The reader's own settings for a background, whatever is worn: what is saved, and what the LOOK tab copies. */
export function savedBackdropValues(id: string): Values {
  return withApplyTheme(scenesSlot.state()[id]?.values ?? backdropDef(id)?.defaults ?? {});
}

/** What is locked and what sways, for a background. */
export function backdropExtras(id: string): Extras {
  return scenesSlot.state()[id]?.extras ?? NO_EXTRAS;
}

export const backdropSaveFailed = failedSlot.state;
export const subscribeToBackdropSaveFailed = failedSlot.subscribe;
export const serverBackdropSaveFailed = (): boolean => false;

let account: string | null = null;
/** Bumped by every change, so an answer that was already on its way can't overwrite what somebody has just set. */
let changes = 0;
/** Which backgrounds have been changed here since the account began to be read (`'backdrop'` for the choice itself). */
const touched = new Set<string>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;
/** Set while the account's own copy is being put on, so that doing so isn't taken for a change to save back. */
let applying = false;

/** How long after the last change the account is written: a slider drag is one save, not one a pixel. */
const SAVE_AFTER_MS = 700;

function saveNow(): void {
  if (saveTimer !== null) clearTimeout(saveTimer);
  saveTimer = null;
  const keeper = store();
  if (account === null || keeper === null) return;
  keeper
    .save(account, { scenes: scenesSlot.state(), backdrop: savedBackdropState().id })
    .then(() => failedSlot.set(false))
    .catch(() => failedSlot.set(true));
}

function saveSoon(): void {
  if (account === null || store() === null) return;
  if (saveTimer !== null) clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, SAVE_AFTER_MS);
}

/** Anything still waiting to be saved goes now: the window closing, the tab being put away. */
export function flushBackdropSave(): void {
  if (saveTimer !== null) saveNow();
}

/** Every background put on as given, in this browser too, without that counting as a change to save. */
function applyScenes(scenes: Scenes, backdrop: BackdropId): void {
  applying = true;
  try {
    const held = scenesSlot.state();
    const next: Record<string, Scene> = {};
    for (const def of BACKDROP_DEFS) {
      const scene = scenes[def.id] ?? { values: def.defaults, extras: NO_EXTRAS };
      const same = sameValues(def, scene.values, held[def.id].values) && JSON.stringify(scene.extras) === JSON.stringify(held[def.id].extras);
      next[def.id] = same ? held[def.id] : scene;
      writeBrowser(def.id, scene);
    }
    if (BACKDROP_DEFS.some((def) => next[def.id] !== held[def.id])) scenesSlot.set(next);
    // The account's choice, not a press: a profile's look being worn stays on (SPEC-profile-pages.md, part 2).
    setBackdrop(backdrop, 'account');
  } finally {
    applying = false;
  }
}

/** True when this browser holds nothing but what it came with. */
function untouched(): boolean {
  const held = scenesSlot.state();
  return (
    savedBackdropState().id === DEFAULT_BACKDROP &&
    BACKDROP_DEFS.every((def) => sameValues(def, held[def.id].values, def.defaults) && held[def.id].extras.locks.length === 0 && Object.keys(held[def.id].extras.sway).length === 0)
  );
}

/**
 * Who is signed in, from the settings window's host. Their account's settings and background replace the browser's; an account
 * with none takes the browser's, if the browser has anything worth keeping.
 */
export async function setBackdropAccount(person: string | null): Promise<void> {
  if (person === account) return;
  flushBackdropSave();
  account = person;
  if (failedSlot.state()) failedSlot.set(false);
  const keeper = store();
  if (person === null || keeper === null) return;
  const before = changes;
  touched.clear();
  try {
    const saved = await keeper.read(person);
    if (account !== person) return;
    const owner = browserOwner();
    setBrowserOwner(person);
    if (changes !== before) {
      // Somebody changed a knob while the account was being read. What they touched stays as they set it; every other
      // background is the account's, so a quick hand on one slider can't wipe the rest of what the account held.
      if (saved !== null) {
        const held = scenesSlot.state();
        const merged: Record<string, Scene> = {};
        for (const def of BACKDROP_DEFS) merged[def.id] = touched.has(def.id) ? held[def.id] : (saved.scenes[def.id] ?? held[def.id]);
        applyScenes(merged, touched.has('backdrop') ? savedBackdropState().id : saved.backdrop);
        saveSoon();
      }
      return;
    }
    if (saved !== null) {
      applyScenes(saved.scenes, saved.backdrop);
      return;
    }
    if (owner !== null && owner !== person) {
      // A second person on this browser, with nothing saved: they start on the defaults, not on the last person's.
      applyScenes({}, DEFAULT_BACKDROP);
      return;
    }
    if (!untouched()) await keeper.save(person, { scenes: scenesSlot.state(), backdrop: savedBackdropState().id });
  } catch {
    // The background keeps the browser's copy; changing something tries the account again and says if it fails.
  }
}

function setScene(id: string, scene: Scene): void {
  // A knob of the reader's own ends a worn background and its knobs, so what they turn is what they see.
  // A look's background may come without knobs (none stored, or none that still fit), so ask the slot too.
  if (wornScene !== null || backdropState() !== savedBackdropState()) {
    wearBackdropValues(null, null);
    wearBackdrop(null);
  }
  changes += 1;
  touched.add(id);
  if (eased !== null && eased.id === id) eased = null;
  scenesSlot.set({ ...scenesSlot.state(), [id]: scene });
  writeBrowser(id, scene);
  saveSoon();
}

export function setBackdropValues(id: string, asked: Values): void {
  const def = backdropDef(id);
  const held = scenesSlot.state()[id];
  // Turned while a profile's knobs were worn: only the knobs the reader changed become their own, never the owner's rest.
  // The same for a slow machine's eased knobs (step 5): the eased ones never become the reader's by another knob's turn.
  const worn = wornKnobs(id) ?? easedKnobs(id);
  const changed = worn === null || held === undefined ? asked : { ...held.values, ...Object.fromEntries(Object.entries(asked).filter(([key, value]) => worn[key] !== value)) };
  // THEME is never a background's own (ONE LOOK): whatever a look, a saved setting, RESET or a pasted scene says of it is not kept;
  // the `[ THEME ]` keys turn the one preference (`./theme-pref.ts`).
  const next = held === undefined || changed[THEME_KEY] === held.values[THEME_KEY] ? changed : { ...changed, [THEME_KEY]: held.values[THEME_KEY] };
  if (def === null || held === undefined || sameValues(def, next, held.values)) return;
  setScene(id, { ...held, values: next });
}

/** Locks a knob, or lets it go. */
export function setBackdropLock(id: string, key: string, locked: boolean): void {
  const held = scenesSlot.state()[id];
  if (held === undefined || held.extras.locks.includes(key) === locked) return;
  const locks = locked ? [...held.extras.locks, key] : held.extras.locks.filter((each) => each !== key);
  setScene(id, { ...held, extras: { ...held.extras, locks } });
}

/** Sets the marks a knob sways between; null stops it swaying. */
export function setBackdropSway(id: string, key: string, marks: readonly [number, number] | null): void {
  const held = scenesSlot.state()[id];
  if (held === undefined) return;
  const sway: Record<string, readonly [number, number]> = { ...held.extras.sway };
  if (marks === null) {
    if (!(key in sway)) return;
    delete sway[key];
  } else {
    if (sway[key] !== undefined && sway[key][0] === marks[0] && sway[key][1] === marks[1]) return;
    sway[key] = [Math.min(marks[0], marks[1]), Math.max(marks[0], marks[1])];
  }
  setScene(id, { ...held, extras: { ...held.extras, sway } });
}

/** Sets a background's list of saved settings (CYCLICAL OMEGA's). */
export function setBackdropSaved(id: string, saved: readonly SavedSetting[]): void {
  const held = scenesSlot.state()[id];
  if (held === undefined || SAVED_BASES[id] === undefined) return;
  setScene(id, { ...held, extras: { ...held.extras, saved: saved.slice(0, SAVED_MAX) } });
}

// The BACKGROUND choice rides in the account's copy: pressing a background's row is a change to save like any other.
if (typeof window !== 'undefined') {
  subscribeToSavedBackdrop(() => {
    if (applying) return;
    changes += 1;
    touched.add('backdrop');
    saveSoon();
  });
  // A tab being put away may never get to its timer. (Best effort: a browser may drop a request made this late, and then the
  // account keeps what it had a moment before. This browser's own copy is always written first.)
  window.addEventListener('pagehide', flushBackdropSave);
}

/* ------------------------------------------------------------------ the settings window */

/**
 * `dock` is the window's own id in the layout (`DockWindow`'s `id`; it kept the name it had when the aquarium was the only
 * background): the undo arrows read it, to close the right window when this one was opened from PREFERENCES.
 */
export type BackdropWindowState = { open: boolean; seeThrough: boolean; dock: 'aquarium' };

const windowSlot = createWindowSlot<BackdropWindowState>({ open: false, seeThrough: false, dock: 'aquarium' });

export const backdropWindowState = windowSlot.state;
export const subscribeToBackdropWindow = windowSlot.subscribe;

export function openBackdropWindow(): void {
  if (!windowSlot.state().open) windowSlot.set({ ...windowSlot.state(), open: true });
}

export function closeBackdropWindow(): void {
  if (windowSlot.state().open) windowSlot.set({ ...windowSlot.state(), open: false });
  flushBackdropSave();
}

export function toggleBackdropWindow(): void {
  if (windowSlot.state().open) closeBackdropWindow();
  else openBackdropWindow();
}

/** The `[ 50% ]` key: the window itself half see-through, so the background shows through it. */
export function toggleBackdropSeeThrough(): void {
  windowSlot.set({ ...windowSlot.state(), seeThrough: !windowSlot.state().seeThrough });
}
