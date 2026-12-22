'use client';

import { createContext, useContext, useSyncExternalStore } from 'react';
import { noteSettingChanged, subscribeToAccountSettings } from '../settings/settings-bus';

/**
 * MEDIA's VIEW setting (Luke, 2026-11-14: "settings for the media ui that show the current view and a few others such
 * as a more thumbnail view like youtube has"): how a list of results is laid out. Kept in this browser only; a browser
 * that won't keep it, or never chose, gets GRID (MEDIADETAILS, Luke 2026-11-20: "make grid view default view in media page
 * too"; it was LIST). A reader's own choice still wins, signed in from their account (settings-bus.ts). No database here.
 */

export type MediaView = 'list' | 'grid' | 'shelves' | 'large' | 'editorial' | 'dense';

/** The choices, in order. `preview` is a tiny picture made of text characters (never drawn art), read as decoration. */
export const MEDIA_VIEWS: readonly { value: MediaView; label: string; line: string; preview: readonly string[] }[] = [
  { value: 'list', label: 'LIST', line: 'A PICTURE, THE TITLE AND THE DETAILS', preview: ['▣ ═════', '▣ ═════'] },
  { value: 'grid', label: 'GRID', line: 'BIG PICTURES IN ROWS, LIKE YOUTUBE', preview: ['▣ ▣ ▣ ▣', '═ ═ ═ ═'] },
  // SHELVES (MEDIA redesign piece 5, Luke 2026-12-16: "a more netflix style theme for the media view"): the feed as one big pick, then named rows.
  { value: 'shelves', label: 'SHELVES', line: 'ONE BIG PICK ON TOP, THEN ROWS THAT SCROLL SIDEWAYS', preview: ['██ ════', '▣ ▣ ▣ ▣ ▸'] },
  { value: 'large', label: 'LARGE', line: 'ONE BIG CARD AT A TIME, EASY TO READ', preview: ['█▣ ════', '██ ════'] },
  { value: 'editorial', label: 'EDITORIAL', line: 'ONE FEATURED RESULT BIG, THE NEXT ONES BESIDE IT', preview: ['██ ▪ ──', '██ ▪ ──'] },
  { value: 'dense', label: 'CATALOGUE', line: 'ONE CATALOGUE LINE EACH: TITLE, SOURCE, KIND, DATE, TAGS', preview: ['─ ─ ─ ─ ─', '─ ─ ─ ─ ─'] },
];

const KEY = 'debaser.media.view.v1';
/** What a reader who never chose sees (MEDIADETAILS, 2026-11-20). */
export const DEFAULT_VIEW: MediaView = 'grid';
const listeners = new Set<() => void>();

function read(): MediaView {
  try {
    const kept = viewFromParam(window.localStorage.getItem(KEY));
    return kept !== null ? kept : DEFAULT_VIEW;
  } catch {
    return DEFAULT_VIEW;
  }
}

export function setMediaView(view: MediaView): void {
  try {
    window.localStorage.setItem(KEY, view);
  } catch {
    // Kept for this visit only: the listeners still hear it.
  }
  memo = view;
  listeners.forEach((listener) => listener());
  noteSettingChanged('mediaView');
}

let memo: MediaView | null = null;

// Signed in, the account's view is written into storage on sign-in (SPEC-forum-v3.md, F2A): read it again then.
if (typeof window !== 'undefined') {
  subscribeToAccountSettings(() => {
    memo = read();
    listeners.forEach((listener) => listener());
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * A part of the page drawn in a view of its own whatever was chosen: SHELVES draws its big pick as a LARGE card and its rows'
 * cards as GRID cards, so they are the very same cards with the same keys (WebShelves.tsx).
 */
export const MediaViewIn = createContext<MediaView | null>(null);

/** The view this browser chose; GRID, the default, on the server's draw and until the browser has been read. */
export function useMediaView(): MediaView {
  const inside = useContext(MediaViewIn);
  const chosen = useSyncExternalStore(
    subscribe,
    () => (memo ??= read()),
    () => DEFAULT_VIEW,
  );
  return inside ?? chosen;
}

export function viewLabel(view: MediaView): string {
  return MEDIA_VIEWS.find((one) => one.value === view)?.label ?? 'GRID';
}

/**
 * The list's own layout: GRID lays its rows out in columns, four across on a computer, fewer only where a card would be
 * too narrow for its keys (`.media-grid` in app/globals.css; MEDIACARD, 2026-11-17); the rest stack. SHELVES shapes only the
 * default feed into rows; any other list under it (a search, the picks, YOUR YOUTUBE) is a GRID.
 */
export function viewListClass(view: MediaView): string {
  return view === 'grid' || view === 'shelves' ? 'media-grid' : view === 'editorial' ? 'media-editorial' : '';
}

/**
 * How a row draws itself in a view (MEDIA redesign phase 1): EDITORIAL's rows are LIST rows (the featured one is made big by
 * `.media-editorial` in app/globals.css), and DENSE's are small lines (`compact`) drawn by their own body. SHELVES' cards are
 * GRID cards. The rest are themselves.
 */
export function layoutView(view: MediaView): 'list' | 'grid' | 'large' | 'compact' {
  return view === 'editorial' ? 'list' : view === 'dense' ? 'compact' : view === 'shelves' ? 'grid' : view;
}

/**
 * A `view=` from an address (or what this browser kept), or null: a value that is not one of the views is ignored, never an error.
 * COMPACT went into DENSE (Luke, 2026-12-16): an old link or an old choice of it opens DENSE.
 */
export function viewFromParam(value: string | null | undefined): MediaView | null {
  if (value === 'compact') return 'dense';
  return MEDIA_VIEWS.find((view) => view.value === value)?.value ?? null;
}

/** An address (`?q=...` or a bare path with a query) with `view=` (or `density=`) set, the rest of it untouched. */
export function addressWithView(address: string, view: string, name: 'view' | 'density' = 'view'): string {
  const [path, query = ''] = address.split('?');
  const params = new URLSearchParams(query);
  params.set(name, view);
  return `${path}?${params.toString()}`;
}
