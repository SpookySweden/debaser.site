/**
 * MY PALETTES (SPEC-pixel-mode.md, "Palettes"): palettes a person keeps, named, ordered, starred ones on top, and the last one used,
 * which a new pixel project opens with. Kept in this browser, and signed in also on the server (push 5, `palette-sync.ts`).
 */
import { create } from 'zustand';
import type { Swatch } from './types';

/** `serverId` and `serverOwner`: its row on the server once it has gone up (push 5), and whose account that is. */
export type KeptPalette = { id: string; name: string; swatches: Swatch[]; starred: boolean; serverId?: string; serverOwner?: string };

type Library = { palettes: KeptPalette[]; last: Swatch[] | null; loaded: boolean };

const KEY = 'debaser.animate.palettes';
export const MAX_PALETTE = 256;

export const useLibrary = create<Library>(() => ({ palettes: [], last: null, loaded: false }));

function readStored(): Omit<Library, 'loaded'> {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== null) {
      const stored = JSON.parse(raw) as Partial<Library>;
      const palettes = Array.isArray(stored.palettes) ? stored.palettes.filter((p) => typeof p?.id === 'string' && Array.isArray(p.swatches)) : [];
      return { palettes, last: Array.isArray(stored.last) ? stored.last : null };
    }
  } catch {
    // A blocked store: start empty.
  }
  return { palettes: [], last: null };
}

/** Reads MY PALETTES from the browser, once, when the colours panel first opens. */
export function loadLibrary(): void {
  if (useLibrary.getState().loaded) return;
  useLibrary.setState({ ...readStored(), loaded: true });
}

function write(change: Partial<Library>): void {
  loadLibrary();
  useLibrary.setState(change);
  const { palettes, last } = useLibrary.getState();
  try {
    localStorage.setItem(KEY, JSON.stringify({ palettes, last }));
  } catch {
    // Kept for this visit only.
  }
}

/** One swatch per colour, in the order they came, at most 256: a palette strip has no use for the same colour twice. */
export function uniqueSwatches(swatches: Swatch[]): Swatch[] {
  const seen = new Set<string>();
  const out: Swatch[] = [];
  for (const swatch of swatches) {
    const colour = swatch.colour.toLowerCase();
    if (seen.has(colour) || out.length >= MAX_PALETTE) continue;
    seen.add(colour);
    out.push({ name: (swatch.name || colour.slice(1)).toUpperCase().slice(0, 24), colour });
  }
  return out;
}

export function swatchesOf(colours: string[]): Swatch[] {
  return uniqueSwatches(colours.map((colour) => ({ name: colour.slice(1), colour })));
}

/** Starred first, otherwise in the order the person put them. */
export function shownOrder(palettes: KeptPalette[]): KeptPalette[] {
  return [...palettes.filter((p) => p.starred), ...palettes.filter((p) => !p.starred)];
}

export function keepPalette(name: string, swatches: Swatch[]): string {
  loadLibrary();
  const id = `pal_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const palettes = useLibrary.getState().palettes;
  const clean = name.trim().toUpperCase().slice(0, 32) || `MY PALETTE ${palettes.length + 1}`;
  write({ palettes: [...palettes, { id, name: clean, swatches: uniqueSwatches(swatches), starred: false }] });
  return id;
}

export function renamePalette(id: string, name: string): void {
  const clean = name.trim().toUpperCase().slice(0, 32);
  if (clean === '') return;
  write({ palettes: useLibrary.getState().palettes.map((p) => (p.id === id ? { ...p, name: clean } : p)) });
}

export function toggleStar(id: string): void {
  write({ palettes: useLibrary.getState().palettes.map((p) => (p.id === id ? { ...p, starred: !p.starred } : p)) });
}

export function deletePalette(id: string): void {
  write({ palettes: useLibrary.getState().palettes.filter((p) => p.id !== id) });
}

/** Moves a palette one place up (-1) or down (1) among those shown with it (starred among starred, the rest among the rest). */
export function movePalette(id: string, by: -1 | 1): void {
  const shown = shownOrder(useLibrary.getState().palettes);
  const at = shown.findIndex((p) => p.id === id);
  const to = at + by;
  if (at < 0 || to < 0 || to >= shown.length || shown[to].starred !== shown[at].starred) return;
  [shown[at], shown[to]] = [shown[to], shown[at]];
  write({ palettes: shown });
}

/** The whole list at once: the server copy's merge (`palette-sync.ts`) and its answers (a palette's server id). */
export function replacePalettes(palettes: KeptPalette[]): void {
  write({ palettes });
}

/** Remembers the palette just loaded into the strip, for the next new pixel project. */
export function markUsed(swatches: Swatch[]): void {
  write({ last: uniqueSwatches(swatches) });
}

/** The palette a new pixel project opens with: the last one used, or null for the house palette. */
export function lastUsedPalette(): Swatch[] | null {
  const last = readStored().last;
  return last !== null && last.length > 0 ? last : null;
}
