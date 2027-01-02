/**
 * Which background is behind the site window, as a store outside React - the cursor's arrangement (`./cursor-slot.ts`), and for
 * the same reason: changing it must not re-render the board. The choice is the `data-backdrop` attribute on `<html>`, which
 * globals.css reads, and the aquarium itself is drawn once in `layout.tsx` (`../../components/Aquarium.tsx`) while it is the one on.
 *
 * The simulated backgrounds (SPEC-backgrounds.md: `sand`, `fluid`, `starfield`, `starfieldplus`, `mystify`) are drawn by `../../components/backdrops/`.
 * `aquarium` is the Windows 98 Underwater screensaver's sea (Luke, 2026-11-15: "the animated windows 98 fish background ... as the
 * new default"); `tile` is the desktop tile every theme colours, which was the only background before it.
 */
import { noteSettingChanged, subscribeToAccountSettings } from '../settings/settings-bus';
import { createWindowSlot } from './window-slot';

export type BackdropId = 'aquarium' | 'sand' | 'fluid' | 'starfield' | 'starfieldplus' | 'mystify' | 'cyclical' | 'tile';

export type Backdrop = {
  id: BackdropId;
  label: string;
  /** The row's hover tip. */
  note: string;
};

export const BACKDROPS: readonly Backdrop[] = [
  { id: 'aquarium', label: 'AQUARIUM', note: 'THE WINDOWS 98 UNDERWATER SEA: FISH SWIM BEHIND THE WINDOW' },
  { id: 'sand', label: 'SAND', note: 'FALLING SAND: IT HEAPS ON THE WINDOW, AND YOU POUR MORE WITH THE POINTER' },
  { id: 'fluid', label: 'FLUID', note: 'INK IN WATER: STIR IT WITH YOUR POINTER' },
  { id: 'starfield', label: 'STARFIELD', note: 'THE WINDOWS 98 FLIGHT THROUGH THE STARS' },
  { id: 'starfieldplus', label: 'STARFIELDPLUS', note: 'A UNIVERSE OF STAR SYSTEMS: PLANETS GO ROUND THEIR SUNS AS YOU DRIFT THROUGH' },
  { id: 'mystify', label: 'MYSTIFY', note: 'THE WINDOWS 98 BOUNCING SHAPES AND THEIR TRAILS' },
  { id: 'cyclical', label: 'CYCLICAL OMEGA', note: 'ONE UNIVERSE ON THE REAL CLOCK: IT GROWS, BURNS, IS SWALLOWED AND BEGINS AGAIN' },
  { id: 'tile', label: 'TILE', note: "THE DOTTED DESKTOP, IN THE THEME'S OWN COLOURS" },
];

/**
 * What a browser with no choice stored gets. CYCLICAL OMEGA since 2026-12-25 (Luke, 2026-12-25: "make my accounts 'sweden' site preferances the default now";
 * a background somebody picked stays theirs). STARFIELDPLUS from 2026-12-01 (R1201-34; Luke, of his own settings: "default them
 * for all users", "The look only", "Everyone once"); FLUID from 2026-11-16, the sea before. "Everyone once" is the key below
 * going from `.v2` to `.v3`, as "reset everyone" was `.v1` to `.v2`. Its starting numbers are STARFIELDPLUS's own (`def.ts`).
 */
export const DEFAULT_BACKDROP: BackdropId = 'cyclical';

/** `.v3`: everyone's `.v2` choice is left behind on purpose, so each browser lands on the new default once and can choose again. */
const STORAGE_KEY = 'debaser.site.backdrop.v3';

export type BackdropState = { id: BackdropId };

/** A stored id that is no longer offered falls back to the default rather than throwing. */
function backdropId(stored: string | null): BackdropId {
  return BACKDROPS.find((backdrop) => backdrop.id === stored)?.id ?? DEFAULT_BACKDROP;
}

function readStored(): BackdropId {
  try {
    return backdropId(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    // No storage (private mode, blocked cookies): the default stands.
    return DEFAULT_BACKDROP;
  }
}

// Read straight away in a browser, so a reader who chose TILE never has the sea drawn for a frame before the store catches up.
const slot = createWindowSlot<BackdropState>({ id: typeof window === 'undefined' ? DEFAULT_BACKDROP : readStored() });

/*
 * WORN, NOT SAVED (SPEC-profile-pages.md, part 2): a profile's owner's background, drawn while the profile is open. Every
 * renderer reads `backdropState()`, so the worn one is drawn; the reader's own stays in the store (`savedBackdropState`),
 * and the backgrounds' save (`../backdrops/store.ts`) listens to the store only, so wearing never writes anything. A choice
 * of the reader's own ends it.
 */
let worn: BackdropState | null = null;
const wornListeners = new Set<() => void>();

/** A game that is the background while it runs (`../games/background-game.ts`): ahead of both, and never saved. */
let played: BackdropState | null = null;

/** The background as drawn now (a game's ahead of a worn one, that ahead of the reader's own), for `useSyncExternalStore`. */
export const backdropState = (): BackdropState => {
  const under = worn ?? slot.state();
  // (The very same object where the game is the background already: nothing behind the site hears of it, and nothing starts again.)
  return played === null || played.id === under.id ? under : played;
};

/** The reader's own background, whatever is worn: what is saved, and what PREFERENCES and the LOOK tab start from. */
export const savedBackdropState = slot.state;

/** Hears the reader's own background change, never a worn one: what the backgrounds' save listens to. */
export const subscribeToSavedBackdrop = slot.subscribe;

/** Draws from the background: the listener fires when it changes, or when a worn one goes on or off. */
export function subscribeToBackdrop(listener: () => void): () => void {
  const unsubscribe = slot.subscribe(listener);
  wornListeners.add(listener);
  return () => {
    unsubscribe();
    wornListeners.delete(listener);
  };
}

/** Wears a background without saving it; `null` puts the reader's own back. */
export function wearBackdrop(id: BackdropId | null): void {
  if ((worn?.id ?? null) === id) return;
  worn = id === null ? null : { id };
  for (const listener of wornListeners) listener();
}

/** Lays a game over the background, or takes it away with `null`. What was chosen, and what a profile wears, stay as they are. */
export function playBackdrop(id: BackdropId | null): void {
  const was = backdropState();
  played = id === null ? null : { id };
  if (backdropState() !== was) for (const listener of wornListeners) listener();
}

/** Puts the stored background on the document and applies every later write, as `initCursor` does. */
export function initBackdrop(root: HTMLElement = document.documentElement): () => void {
  const apply = () => {
    root.dataset.backdrop = backdropState().id;
  };

  apply();
  const unsubscribe = subscribeToBackdrop(apply);
  // The account's background, written into storage on sign-in (SPEC-forum-v3.md, F2A).
  const unsubscribeAccount = subscribeToAccountSettings(() => slot.set({ id: readStored() }));
  slot.set({ id: readStored() });

  return () => {
    unsubscribe();
    unsubscribeAccount();
  };
}

/** Switches the background and remembers it. */
export function setBackdrop(id: BackdropId, from: 'reader' | 'account' = 'reader'): void {
  // The reader's own choice ends a worn background. The account's, loaded by the backgrounds' store while a profile's look
  // is worn, changes the saved one underneath and leaves the worn one on screen.
  const wasWorn = from === 'reader' && worn !== null;
  if (from === 'reader') worn = null;
  if (slot.state().id === id) {
    if (wasWorn) for (const listener of wornListeners) listener();
    return;
  }

  slot.set({ id });

  try {
    window.localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // The background still applies for this session; it just will not be remembered.
  }
  noteSettingChanged('backdrop3');
}

/**
 * The stored background, as JavaScript for `<head>`, so the first paint already has it (no tile flashing up before the sea).
 * Unlike the cursor's, it always writes the attribute: the default is a background of its own, not the stylesheet's fallback.
 */
export function backdropBootScript(): string {
  return [
    '(function(){var b=',
    JSON.stringify(DEFAULT_BACKDROP),
    ';try{',
    `var c=localStorage.getItem(${JSON.stringify(STORAGE_KEY)});`,
    `if(${JSON.stringify(BACKDROPS.map((backdrop) => backdrop.id))}.indexOf(c)>=0)b=c;`,
    '}catch(e){}',
    'document.documentElement.setAttribute("data-backdrop",b);',
    '})();',
  ].join('');
}
