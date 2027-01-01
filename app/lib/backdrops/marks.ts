import type { BlockSays } from './cyclical/block-words';
import type { PostSays } from './post-names';
import { YEAR_S } from './shared/time-scale';
import type { StormTag } from './starfieldplus/storms';
import { ONE_TIME, WORLD_PACE } from './starfieldplus/world-pace';
import type { SystemSays } from './system-list';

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
  /** On a clock of your own: the same in world seconds on that clock, said instead (it stands with the clock, so the page doesn't count it on). */
  world?: number;
  /** The lighter body's words, then the heavier's. */
  words: [string, string];
  fast: boolean;
  outcome: string;
  made: number;
  /** A crash foreseen from a partial flight: its time and place are about, not exact. */
  about?: boolean;
  /** FATED CRASHES (F2): the universe's own crash, on the cycle's clock (real seconds until it; past, negative), what it is, and how this reader stopped it (0 stopped, 1 spared, -1 not). */
  fated?: { what: string; left: number; stopped: number; world?: number };
  /** X4: the system the crash was in, and how many records that system holds in all (shown or not), for the far view's `×7`. */
  sys?: number;
  all?: number;
  /** X4's web: a galaxy a great hole takes (or took) within two minutes of the real clock: real seconds until it (past, negative), the years of the cycle's story, the knot and the kind of galaxy. */
  web?: { left: number; years: number; knot: string; kind: string; world?: number };
};

const LARGE: readonly [number, string][] = [[1e9, 'BILLION'], [1e6, 'MILLION'], [1e3, 'THOUSAND']];

/** A span of years in words: `310 MILLION YEARS`. */
export function yearsWords(years: number): string {
  const y = Math.abs(years);
  for (const [size, word] of LARGE) if (y >= size) return `${Math.round(y / size)} ${word} YEARS`;
  return `${Math.round(y)} YEARS`;
}

/** A web mark's words, `since` real seconds after it came: `IN 1:07 (310 MILLION YEARS)`, then whose hole and what it takes. */
export function webWords(w: NonNullable<MarkOut['web']>, since: number, world = w.world !== undefined): string[] {
  // (On your own clock the shared clock's countdown is not yours: the world time alone.)
  const own = w.world === undefined ? yearsWords(w.years) : spanWords(w.world);
  if (world) return [w.left > 0 ? `IN ${own}` : `${own} AGO`, `${w.knot} ${w.left > 0 ? 'TAKES' : 'TOOK'} A ${w.kind}`, 'CLICK TO DIVE THERE'];
  const left = w.left - since;
  const s = Math.max(0, Math.floor(Math.abs(left)));
  const clock = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const span = yearsWords(w.years * (left / (w.left === 0 ? 1 : w.left)));
  return [left > 0 ? `IN ${clock} (${span})` : `${clock} AGO (${span})`, `${w.knot} ${left > 0 ? 'TAKES' : 'TOOK'} A ${w.kind}`, 'CLICK TO DIVE THERE'];
}

/** X4: marks nearer than this many screen pixels to each other join into one `×N` in the far views. */
export const JOIN_PX = 6;

export type Joined = {
  /** The one that stands for the group: a coming one before a past one, then the strongest. Hover and click read it. */
  head: MarkOut;
  /** All the marks of the systems in the group, shown or not (one for a lone mark). */
  count: number;
  /** How many marks were drawn into it (1 when it stands alone). */
  joined: number;
  soon: boolean;
};

/**
 * X4, FROM FAR OFF: marks nearer than `JOIN_PX` screen pixels to each other join into one `×` with a count (`×3`), red if any of
 * them is coming. The count is of every record in the systems joined, shown or not. A mark alone stays as it is. Strongest first,
 * so the same marks always join the same way.
 */
export function joinMarks(marks: readonly MarkOut[], cell: number): Joined[] {
  const reach = JOIN_PX / Math.max(1, cell);
  const order = [...marks].sort((p, q) => Number(q.soon) - Number(p.soon) || q.strength - p.strength || (p.key < q.key ? -1 : 1));
  const groups: { head: MarkOut; list: MarkOut[] }[] = [];
  for (const m of order) {
    const home = groups.find((g) => Math.hypot(g.head.x - m.x, g.head.y - m.y) < reach);
    if (home === undefined) groups.push({ head: m, list: [m] });
    else home.list.push(m);
  }
  return groups.map(({ head, list }) => {
    const seen = new Set<number>();
    let count = 0;
    for (const m of list) {
      if (m.sys === undefined || m.all === undefined) count += 1;
      else if (!seen.has(m.sys)) {
        seen.add(m.sys);
        count += Math.max(1, m.all);
      }
    }
    if (list.length === 1 && list[0].sys !== undefined) count = list[0].all ?? 1;
    return { head, count: Math.max(count, list.length), joined: list.length, soon: list.some((m) => m.soon) };
  });
}

/** A FATED mark's words, `since` real seconds after it came: `FATED · IN 4:12 (252 DAYS)` (the readout's 1 S = 1 DAY; ONE TIME: `(10 H 4 MIN)`, its 1 S = 2.4 MIN), then what it is. */
export function fatedWords(f: NonNullable<MarkOut['fated']>, since: number): string[] {
  const left = f.left - since;
  const s = Math.max(0, Math.floor(Math.abs(left)));
  const clock = s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  // (Your own clock: the world time until it, which is what your clock will have run when it happens.)
  const own = f.world === undefined ? null : f.world > 0 ? `IN ${spanWords(f.world)}` : `${spanWords(f.world)} AGO`;
  const there = ONE_TIME.on ? spanWords(s * WORLD_PACE) : `${s} DAYS`;
  const when = own ?? (left > 0 ? `IN ${clock} (${there})` : `${clock} AGO (${there})`);
  const how = f.stopped === 0 ? ['YOU STOPPED IT'] : f.stopped === 1 ? ['SPARED, IT WAS ALREADY YOURS'] : [];
  return [`FATED · ${when}`, f.what, ...how];
}

export type Marks = {
  mode: 'smart' | 'all' | 'off';
  /** Galaxy seconds a real second. */
  rate: number;
  marks: MarkOut[];
  /** STORMS YOU CAN FOLLOW (R1205-20): the followed planet's storms, by name (`StormTags.tsx`); none: not said. */
  storms?: StormTag[];
  /** THE GALAXY'S MAP: the words of a galaxy's map (`post-names.ts`); kept from message to message till another says otherwise. */
  posts?: PostSays;
  /** THE PICKER: the system one is at, its sun and its worlds (`system-list.ts`); kept from message to message, as `posts` is. */
  system?: SystemSays;
  /** What the block has to say, while its switch is on (`cyclical/block.ts`). */
  block?: BlockSays;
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
  const raw = next as { mode?: unknown; rate?: unknown; marks?: unknown; storms?: unknown; posts?: unknown; system?: unknown; block?: unknown } | null;
  const ok = raw !== null && typeof raw === 'object' && isMode(raw.mode) && typeof raw.rate === 'number' && Array.isArray(raw.marks);
  const marks: Marks | null = ok ? { mode: raw.mode as Marks['mode'], rate: raw.rate as number, marks: raw.marks as MarkOut[], storms: Array.isArray(raw.storms) ? (raw.storms as StormTag[]) : undefined, cell, posts: raw.posts === undefined ? current?.posts : (raw.posts as PostSays), system: raw.system === undefined ? current?.system : (raw.system as SystemSays), at: performance.now(), ...(raw.block === undefined ? {} : { block: raw.block as BlockSays }) } : null;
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
  if (s >= 1_000 * YEAR_S) return yearsWords(s / YEAR_S);
  return `${(s / YEAR_S).toFixed(s < YEAR_S * 10 ? 2 : 0)} YEARS`;
}

/** When any other crash is, `since` real seconds after it came: `CRASH IN 12 S`, `CRASH 3 H 5 MIN AGO`. */
export function crashWhen(m: MarkOut, rate: number, since: number): string {
  const ago = m.world ?? m.ago + rate * since;
  return m.soon ? `CRASH IN ${m.about === true ? 'ABOUT ' : ''}${spanWords(Math.max(0, -ago))}` : `CRASH ${spanWords(ago)} AGO`;
}

/** The word a mark's click sends the sky, then the mark's key (X3). */
export const GO_ACTION = 'crashgo:';
