import { YEAR_S } from './shared/time-scale';

/**
 * The crash marks the background sends (CYCLICAL OMEGA, TURNS-AND-CRASHES X1, `Engine.marks`): plain data, as it came from the
 * sky's thread (or the page's own step). The hookup (`../../components/backdrops/CanvasBackdrop.tsx`) writes it; the marks'
 * mount (`CyclicalMarks.tsx`) and the strip's key read it.
 */
export type MarkOut = {
  key: string;
  /** Where on the screen, in cells. */
  x: number;
  y: number;
  /** Coming (red) or past (purple). */
  soon: boolean;
  strength: number;
  looked: boolean;
  /** Galaxy seconds since the crash (past) or until it (coming, negative). */
  ago: number;
  /** The lighter body's words, then the heavier's. */
  words: [string, string];
  fast: boolean;
  outcome: string;
  made: number;
  /** A crash foreseen from a partial flight: its time and place are about, not exact. */
  about?: boolean;
};

export type Marks = {
  mode: 'smart' | 'all' | 'off';
  /** Galaxy seconds a real second. */
  rate: number;
  marks: MarkOut[];
  /** Screen pixels a cell, and the page's clock (ms) when it came: the hover's time ticks on from there. */
  cell: number;
  at: number;
};

let current: Marks | null = null;
const listeners = new Set<() => void>();

export const marksNow = (): Marks | null => current;

const isMode = (v: unknown): v is Marks['mode'] => v === 'smart' || v === 'all' || v === 'off';

/** What the sky sent, kept (null, or anything that is not marks, clears them). */
export function setBackdropMarks(next: unknown, cell: number): void {
  const raw = next as { mode?: unknown; rate?: unknown; marks?: unknown } | null;
  const ok = raw !== null && typeof raw === 'object' && isMode(raw.mode) && typeof raw.rate === 'number' && Array.isArray(raw.marks);
  const marks: Marks | null = ok ? { mode: raw.mode as Marks['mode'], rate: raw.rate as number, marks: raw.marks as MarkOut[], cell, at: performance.now() } : null;
  if (marks === null && current === null) return;
  current = marks;
  for (const listener of listeners) listener();
}

export function subscribeToMarks(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** A stretch of the galaxy's time in plain words: `3 MIN 12 S`, `2 H 5 MIN`, `4 D 3 H`, `1.2 YEARS`. */
export function spanWords(seconds: number): string {
  const s = Math.abs(seconds);
  if (!Number.isFinite(s)) return '';
  if (s < 90) return `${Math.floor(s)} S`;
  if (s < 5400) return `${Math.floor(s / 60)} MIN ${String(Math.floor(s % 60)).padStart(2, '0')} S`;
  if (s < 172_800) return `${Math.floor(s / 3600)} H ${Math.floor((s % 3600) / 60)} MIN`;
  if (s < 86_400 * 90) return `${Math.floor(s / 86_400)} D ${Math.floor((s % 86_400) / 3600)} H`;
  return `${(s / YEAR_S).toFixed(s < YEAR_S * 10 ? 2 : 0)} YEARS`;
}

/** The word a mark's click sends the sky, then the mark's key (X3). */
export const GO_ACTION = 'crashgo:';
