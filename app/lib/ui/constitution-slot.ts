/**
 * CONSTITUTION: what the site's surfaces are made of (SPEC-constitution.md; Luke, 2026-11-30: "New setting in preferences
 * above themes. Called constitution, with different styles for the site such as liquid glass and dithered look into at
 * least 7 unique options. Themes apply to these as well as backgrounds.").
 *
 * A theme picks the colours; a constitution picks the material (outline, depth, see-through, texture, corners). It is the
 * cursor's arrangement (`./cursor-slot.ts`) exactly: a store outside React, one `data-constitution` attribute on `<html>`,
 * a `<head>` boot script so the first paint already has it, remembered in this browser and following the account
 * (`SYNCED_KEYS.constitution`, no database change). The materials themselves are `app/theme/constitution.css`, every
 * rule under `html[data-constitution='<id>']`; ORIGINAL has no rule at all, so it is today's site to the pixel.
 */
import { noteSettingChanged, subscribeToAccountSettings } from '../settings/settings-bus';
import { createWindowSlot } from './window-slot';

export type ConstitutionId = 'original' | 'glass' | 'dithered' | 'bevel' | 'phosphor' | 'blueprint' | 'riso' | 'plastic';

export type Constitution = {
  id: ConstitutionId;
  label: string;
  /** The row's hover tip: what the reader will see, in a line. */
  note: string;
};

/** In the order the setting lists them. A style joins this list in the step that builds it (SPEC-constitution.md). */
export const CONSTITUTIONS: readonly Constitution[] = [
  { id: 'original', label: 'ORIGINAL', note: 'THE SITE AS IT WAS MADE: FLAT PAPER SURFACES, THE NOTCHED INK OUTLINE' },
  { id: 'glass', label: 'LIQUID GLASS', note: 'CLEAR GLASS: THE BACKGROUND SHOWS THROUGH FAINTLY; ROUNDED CORNERS, A SHEEN AND A LIGHT RIM' },
  { id: 'dithered', label: 'DITHERED', note: 'A 1-BIT SCREEN: CHECKERED BARS, SQUARE OUTLINES, A HARD SHADOW; THE PAGE STAYS SOLID' },
  { id: 'bevel', label: 'BEVEL', note: 'A 90S DESKTOP: WINDOWS AND KEYS RAISED, LIT ALONG THE TOP AND LEFT; FIELDS AND PRESSED KEYS SINK IN' },
  { id: 'phosphor', label: 'PHOSPHOR', note: "A CRT MONITOR: FAINT SCANLINES, OUTLINES AND WORDS GLOWING SOFTLY IN THE THEME'S COLOURS" },
  { id: 'blueprint', label: 'BLUEPRINT', note: "DRAUGHTSMAN'S PAPER: DASHED OUTLINES AND A FAINT MEASURING GRID UNDER THE PAGE" },
  { id: 'riso', label: 'RISOGRAPH', note: 'PRINTED ON A RISO: A SOFT GRAIN, AND A SECOND INK A HAIR OFF REGISTER ALONG EVERY OUTLINE' },
  { id: 'plastic', label: 'SOFT PLASTIC', note: 'MOULDED PLASTIC: ROUND CORNERS, NO HARD OUTLINE, SOFT SHADOWS; KEYS ARE RUBBER BUTTONS' },
];

/** What a browser with no choice stored gets, and what an unknown stored id falls back to. */
export const DEFAULT_CONSTITUTION: ConstitutionId = 'original';

const STORAGE_KEY = 'debaser.site.constitution.v1';

export type ConstitutionState = { id: ConstitutionId };

const slot = createWindowSlot<ConstitutionState>({ id: DEFAULT_CONSTITUTION });

/** The constitution as it is now, for `useSyncExternalStore`. */
export const constitutionState = slot.state;

/** Draws from the constitution: the listener fires when it changes. */
export const subscribeToConstitution = slot.subscribe;

/** A stored id that is no longer offered falls back to the default rather than throwing. */
function constitutionId(stored: string | null): ConstitutionId {
  return CONSTITUTIONS.find((constitution) => constitution.id === stored)?.id ?? DEFAULT_CONSTITUTION;
}

function readStored(): ConstitutionId {
  try {
    return constitutionId(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    // No storage (private mode, blocked cookies): the default stands.
    return DEFAULT_CONSTITUTION;
  }
}

/** Puts the stored constitution on the document and applies every later write, as `initCursor` does. */
export function initConstitution(root: HTMLElement = document.documentElement): () => void {
  const apply = () => {
    root.dataset.constitution = slot.state().id;
  };

  apply();
  const unsubscribe = slot.subscribe(apply);
  // The account's choice, written into storage on sign-in (as the cursor's and the theme's are).
  const unsubscribeAccount = subscribeToAccountSettings(() => slot.set({ id: readStored() }));
  slot.set({ id: readStored() });

  return () => {
    unsubscribe();
    unsubscribeAccount();
  };
}

/** Switches the constitution and remembers it. */
export function setConstitution(id: ConstitutionId): void {
  if (slot.state().id === id) return;

  slot.set({ id });

  try {
    window.localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // It still applies for this visit; it just will not be remembered.
  }
  noteSettingChanged('constitution');
}

/**
 * The stored constitution, as JavaScript for `<head>`, so the first paint is already made of it (a glass window that
 * flashed paper first would read as a glitch). An unknown or missing choice writes the default.
 */
export function constitutionBootScript(): string {
  return [
    '(function(){var b=',
    JSON.stringify(DEFAULT_CONSTITUTION),
    ';try{',
    `var c=localStorage.getItem(${JSON.stringify(STORAGE_KEY)});`,
    `if(${JSON.stringify(CONSTITUTIONS.map((constitution) => constitution.id))}.indexOf(c)>=0)b=c;`,
    '}catch(e){}',
    'document.documentElement.setAttribute("data-constitution",b);',
    '})();',
  ].join('');
}
