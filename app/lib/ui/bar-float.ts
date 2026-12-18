'use client';

import { useSyncExternalStore } from 'react';
import { createWindowSlot } from './window-slot';
import { sameBarChoices, type BarChoices, type BarFloat, type BarKey, type FloatPlace } from './bar-choices';
import { bucketFor, type ScreenBucket } from './window-layout';

/**
 * A player bar taken off the foot and floated like a window (SPEC-player-bars.md, step 3; Luke, 2026-12-16: "the player bar needs to
 * be able to be plucked from its position and resized and moved around the screen"; 2026-12-17: "just dragging like windows").
 *
 * Each bar is docked (in the foot, in its half) or floating (a place and a width of its own). Its height is the bar's own frame
 * (three fixed lines, app/globals.css `.bar-half`), so resizing is by the left and right edges: the bar never gets a height its keys
 * do not fit. The place is remembered per screen shape in the saved module choices (`user_modules.choices`, the dock's own pattern: see `BarStore`
 * below and `bar-float-store.ts`), so it follows a person between machines; no schema change.
 *
 * The geometry is plain functions so a check can hold it without a browser: where a floating bar may be, how an edge moves it, and
 * whether a carried bar is over the foot (it docks there) or anywhere else (it floats there).
 */

export type { BarKey, FloatPlace, BarFloat } from './bar-choices';

export type BarFloatState = Record<BarKey, BarFloat>;

/** The narrowest a floating bar goes: its display keeps a title and a time readable. */
export const FLOAT_MIN_W = 500;
/** Where a bar first floats, and how wide. */
export const FLOAT_DEFAULT_W = 560;
/** How far above the foot's top a carried bar may be before it is lifted off (below this line it is over the foot). */
export const FOOT_ZONE_PAD = 28;
/** One press of an arrow key on a floating bar, in pixels. */
export const NUDGE = 24;

export type Viewport = { w: number; h: number };

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));

/**
 * A floating bar's place made to fit: never narrower than `FLOAT_MIN_W` or wider than the window, never off any edge, never
 * under the top bar (`top`), and never so low that its foot passes the bottom of the window (`height` is the bar's own).
 */
export function fitPlace(place: FloatPlace, viewport: Viewport, top: number, height: number): FloatPlace {
  const w = clamp(Math.round(place.w), Math.min(FLOAT_MIN_W, viewport.w), viewport.w);
  return {
    w,
    x: clamp(Math.round(place.x), 0, viewport.w - w),
    y: clamp(Math.round(place.y), top, viewport.h - height),
  };
}

/** The place a bar floats at when it has none remembered: its own half's width, standing where it stood on the foot. */
export function firstPlace(footLeft: number, footTop: number, viewport: Viewport, top: number, height: number): FloatPlace {
  const w = Math.min(FLOAT_DEFAULT_W, viewport.w);
  return fitPlace({ x: footLeft, y: footTop - height - 24, w }, viewport, top, height);
}

/** A place that follows the pointer while carried: the bar's top-left under the pointer, as grabbed (`grabX`, `grabY` from its corner). */
export function followPointer(pointer: { x: number; y: number }, grab: { x: number; y: number }, w: number, viewport: Viewport, top: number, height: number): FloatPlace {
  return fitPlace({ x: pointer.x - grab.x, y: pointer.y - grab.y, w }, viewport, top, height);
}

/** Whether the pointer is over the foot (so letting go docks the bar): at or below the foot's top, less the pad. */
export function overFoot(pointerY: number, footTop: number): boolean {
  return pointerY >= footTop - FOOT_ZONE_PAD;
}

/** Which half of the foot a pointer is over: 0 the left, 1 the right. */
export function halfAt(pointerX: number, viewportW: number): 0 | 1 {
  return pointerX < viewportW / 2 ? 0 : 1;
}

/** An edge dragged by `dx`: the left edge moves the bar and its width together (the right edge stays), the right edge changes the width only. */
export function resizeEdge(place: FloatPlace, edge: 'left' | 'right', dx: number, viewport: Viewport, top: number, height: number): FloatPlace {
  if (edge === 'right') return fitPlace({ ...place, w: place.w + dx }, viewport, top, height);
  // The left edge never goes past the left of the window: the bar widens only as far as there is room, and the right edge stays.
  const w = clamp(Math.round(place.w - dx), Math.min(FLOAT_MIN_W, viewport.w), Math.min(viewport.w, place.x + place.w));
  return fitPlace({ ...place, x: place.x + place.w - w, w }, viewport, top, height);
}

/* --- the store ---------------------------------------------------------------------------------------------- */

/**
 * Where the places are kept. The app installs the saved module choices (`bar-float-store.ts`: the dock's own pattern, `user_modules.choices`, with
 * the browser's copy as the first-paint cache), so a bar's place follows a person to another machine; with none installed (a check) they are
 * held for this visit only. Switching where they are kept is this one seam.
 */
export type BarStore = {
  read(): BarChoices;
  save(choices: BarChoices): void;
  /** Told when what is kept changed from outside (an account's choices arriving). */
  subscribe(listener: () => void): () => void;
};

const EMPTY = (): BarFloat => ({ mode: 'docked', places: {} });
const fromChoices = (choices: BarChoices): BarFloatState => ({ personal: choices.personal ?? EMPTY(), room: choices.room ?? EMPTY() });

/** Only what differs from both bars docked with no place, so the saved jsonb stays small. */
function toChoices(state: BarFloatState): BarChoices {
  const out: BarChoices = {};
  for (const name of ['personal', 'room'] as const) {
    const one = state[name];
    if (one.mode === 'floating' || Object.keys(one.places).length > 0) out[name] = one;
  }
  return out;
}

let store: BarStore | null = null;
let stopListening: (() => void) | null = null;
/** What was last saved or read, to tell our own change coming back from a new one. */
let kept: BarChoices = {};

const slot = createWindowSlot<BarFloatState>(fromChoices({}));

export const barFloatState = slot.state;
export const subscribeToBarFloat = slot.subscribe;

/** Installs where the places are kept (or none): reads what is there now, and follows it when an account's choices replace it. */
export function useBarStore(next: BarStore | null): void {
  stopListening?.();
  stopListening = null;
  store = next;
  if (next === null) return;
  kept = next.read();
  slot.set(fromChoices(kept));
  stopListening = next.subscribe(() => {
    const now = next.read();
    if (sameBarChoices(now, kept)) return;
    kept = now;
    slot.set(fromChoices(now));
  });
}

function remember(state: BarFloatState): void {
  if (store === null) return;
  kept = toChoices(state);
  store.save(kept);
}

const bucketNow = (): ScreenBucket => bucketFor(window.innerWidth, window.innerHeight);

/** The place a floating bar has on this screen shape, if any. */
export function placeOf(state: BarFloatState, name: BarKey): FloatPlace | undefined {
  return state[name].places[bucketNow()];
}

/** The bar floats at `place` (this screen shape's), or docks when `place` is null. `save` false while it is carried: the place is kept once it is let go. */
export function setBar(name: BarKey, place: FloatPlace | null, save = true): void {
  const state = slot.state();
  const places = { ...state[name].places };
  if (place !== null) places[bucketNow()] = place;
  const next: BarFloatState = { ...state, [name]: { mode: place === null ? 'docked' : 'floating', places } };
  slot.set(next);
  if (save) remember(next);
}

/** Keeps what is on screen: called when a carry ends, after a resize, after a nudge. */
export function keepFloat(): void {
  remember(slot.state());
}

/** Puts a bar's state back as it was (Esc while carrying). */
export function restoreBar(name: BarKey, was: BarFloat): void {
  const state = slot.state();
  const next: BarFloatState = { ...state, [name]: { mode: was.mode, places: { ...was.places } } };
  slot.set(next);
  remember(next);
}

/** Both bars' modes as one word, so a component that only needs "who floats" does not redraw on every pixel of a carry. */
function modesNow(): string {
  const state = slot.state();
  return `${state.personal.mode}|${state.room.mode}`;
}

/** Which bars float now: a stable answer that changes only when a bar docks or floats. */
export function useFloatModes(): { personal: boolean; room: boolean } {
  const word = useSyncExternalStore(slot.subscribe, modesNow, () => 'docked|docked');
  const [personal, room] = word.split('|');
  return { personal: personal === 'floating', room: room === 'floating' };
}
