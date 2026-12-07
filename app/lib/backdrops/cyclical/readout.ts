import { CYCLE_EPOCH, CYCLE_MINUTES, STILL_FROM, cycleAt, phaseAt } from './cycle';
import { STAGES, wordsOf } from './fate';

/**
 * CYCLICAL OMEGA's corner readout, in words (SPEC-starfield-2.md, "The phase readout", Luke's "CYCLICAL OMEGA + phase
 * readout"): the title line, the clock and the three strips, worked out here so the check reads exactly what the page shows.
 * Type only: no emblem, mark or glyph (a `cyclical-omega-mark` slot waits for his drawing if he ever wants one).
 */

/** How many cells a strip has (5 since push 4b, the corner label: Luke's "3b", a small corner label above the windows). */
export const STRIP_CELLS = 5;

/** The strips, in the SPEC's order: the background's own meters by id (0 to 100, from the sky's thread). */
export const STRIPS = [
  { id: 'entropy', label: 'ENTROPY', short: 'E' },
  { id: 'potential', label: 'POTENTIAL', short: 'P' },
  { id: 'friction', label: 'FRICTION', short: 'F' },
] as const;

export type ReadoutLines = {
  /** `CYCLICAL OMEGA · CYCLE 7 · FRICTION`: the main timeline's (the first pane's, with PARALLEL on). */
  title: string;
  /** `TIME 34:12` into the cycle; `TIME —` while the universe holds still (POINT B, and the zoom after it). */
  clock: string;
  /** Each strip as a label and a text-cell bar, `■■■··`; empty cells until the sky's thread has said its numbers. */
  strips: { id: string; label: string; short: string; bar: string; value: number | null }[];
  /** The label's second line (push 4b): the clock and the three strips by their first letters, `TIME 34:12 · E ■■··· P ■■■·· F ■····`. */
  status: string;
  /**
   * With PARALLEL on (push 4), each pane's own line, `CYCLE 7 · FRICTION`, first pane first. The first pane is the main
   * timeline, which the label's title already names, so the page draws panes 2 to 4 only, in the sky at their corners.
   * Empty when PARALLEL is off.
   */
  panes: string[];
};

/** A text-cell bar of `cells`, `value` of 100 lit (the site's own `■` and `·`, as the room visualiser's level meter). */
export function strip(value: number | null, cells = STRIP_CELLS): string {
  const lit = value === null ? 0 : Math.min(cells, Math.max(0, Math.round((value / 100) * cells)));
  return '■'.repeat(lit) + '·'.repeat(cells - lit);
}

/** Minutes and seconds (hours too past the hour: CYCLE goes to 3 hours). */
function clockOf(ms: number): string {
  const all = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(all / 3600);
  const m = Math.floor((all % 3600) / 60);
  const s = all % 60;
  const two = (n: number): string => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`;
}

/**
 * The readout at this real time for a cycle of `minutes`, from the meters the sky last published (`null` before any). The
 * cycle and its phase come from the real clock, as the sky's own do, so the words never wait on the thread. `panes` and
 * `inStep`: PARALLEL and SPREAD, placing each pane where the sky does (pane i is i/panes of a cycle ahead, unless in step).
 */
export function readoutAt(
  nowMs: number,
  minutes: number,
  meters: readonly { id: string; value: number }[] | null,
  panes = 1,
  inStep = false,
): ReadoutLines {
  const { n, f } = cycleAt(nowMs, minutes);
  const phase = phaseAt(f);
  const length = Math.max(CYCLE_MINUTES.least, Math.min(CYCLE_MINUTES.most, minutes)) * 60_000;
  const still = f >= STILL_FROM;
  // From whole milliseconds, not `f` (19:48 times a fraction came out 19:47.999 and read 19:47).
  const clock = still ? 'TIME —' : `TIME ${clockOf(nowMs - CYCLE_EPOCH - n * length)}`;
  const strips = STRIPS.map(({ id, label, short }) => {
    const meter = meters?.find((m) => m.id === id);
    const value = meter === undefined ? null : meter.value;
    return { id, label, short, bar: strip(value), value };
  });
  return {
    title: `CYCLICAL OMEGA · CYCLE ${n} · ${phase.word}`,
    clock,
    strips,
    status: `${clock} · ${strips.map((s) => `${s.short} ${s.bar}`).join(' ')}`,
    panes:
      panes > 1
        ? Array.from({ length: panes }, (_, i) => {
            const pane = cycleAt(nowMs, minutes, inStep ? 0 : i / panes);
            return `CYCLE ${pane.n} · ${phaseAt(pane.f).word}`;
          })
        : [],
  };
}

/** The scales the readout names after the phase (push 3), as OMEGA's quiet `scale` reading's value (dive.ts `scaleOf`). */
export const SCALES = ['COSMOS', 'GALAXY', 'SYSTEM', 'PLANET'] as const;

/**
 * What OMEGA's quiet readings (dive.ts, push 3) add to the readout: the scale in view, named after the phase in the title; inside
 * a galaxy that is not home, the dot's own stage in words (`THIS GALAXY · BURNING · 2.1 BILLION YEARS IN`: why it looks as it
 * does, which is not the shared phase); and the galaxy's time rate for the time scale's line (null: the cosmos's).
 */
export function galaxyLines(meters: readonly { id: string; value: number }[]): { scale: string | null; galaxy: string | null; rate: number | null; live: string | null } {
  const of = (id: string) => meters.find((meter) => meter.id === id)?.value;
  const scale = of('scale');
  const stage = of('galaxy-stage');
  const rate = of('galaxy-rate');
  const live = of('galaxy-live');
  const named = stage === undefined ? undefined : STAGES[stage];
  return {
    scale: scale === undefined ? null : (SCALES[scale] ?? null),
    galaxy: named === undefined ? null : `THIS GALAXY · ${wordsOf({ stage: named, age: of('galaxy-age') ?? 0, years: of('galaxy-years') ?? 0 })}`,
    rate: rate === undefined ? null : rate,
    // Push 4: `[ LIVE ]` with the count, once POWERS has added something for the live gravity to move.
    live: live === undefined || !(live > 0) ? null : `[ LIVE ] ${Math.round(live)} ${Math.round(live) === 1 ? 'BODY' : 'BODIES'}`,
  };
}
