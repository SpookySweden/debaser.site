import { CYCLE_EPOCH, CYCLE_MINUTES, STILL_FROM, cycleAt, phaseAt } from './cycle';

/**
 * CYCLICAL OMEGA's corner readout, in words (SPEC-starfield-2.md, "The phase readout", Luke's "CYCLICAL OMEGA + phase
 * readout"): the title line, the clock and the three strips, worked out here so the check reads exactly what the page shows.
 * Type only: no emblem, mark or glyph (a `cyclical-omega-mark` slot waits for his drawing if he ever wants one).
 */

/** How many cells a strip has. */
export const STRIP_CELLS = 10;

/** The strips, in the SPEC's order: the background's own meters by id (0 to 100, from the sky's thread). */
export const STRIPS = [
  { id: 'entropy', label: 'ENTROPY' },
  { id: 'potential', label: 'POTENTIAL' },
  { id: 'friction', label: 'FRICTION' },
] as const;

export type ReadoutLines = {
  /** `CYCLICAL OMEGA · CYCLE 7 · FRICTION`. */
  title: string;
  /** `TIME 34:12` into the cycle; `TIME —` while the universe holds still (POINT B, and the zoom after it). */
  clock: string;
  /** Each strip as a label and a text-cell bar, `■■■■······`; empty cells until the sky's thread has said its numbers. */
  strips: { id: string; label: string; bar: string; value: number | null }[];
  /**
   * With PARALLEL on (push 4), each pane's own line, `CYCLE 7 · FRICTION`, first pane first; the title is then just
   * `CYCLICAL OMEGA`, shown once (SPEC: "each pane has its own one-line readout ... and the title shows once"). The clock
   * and the strips stay the first pane's: the main timeline's. Empty when PARALLEL is off.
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
  return {
    title: panes > 1 ? 'CYCLICAL OMEGA' : `CYCLICAL OMEGA · CYCLE ${n} · ${phase.word}`,
    // From whole milliseconds, not `f` (19:48 times a fraction came out 19:47.999 and read 19:47).
    clock: still ? 'TIME —' : `TIME ${clockOf(nowMs - CYCLE_EPOCH - n * length)}`,
    strips: STRIPS.map(({ id, label }) => {
      const meter = meters?.find((m) => m.id === id);
      const value = meter === undefined ? null : meter.value;
      return { id, label, bar: strip(value), value };
    }),
    panes:
      panes > 1
        ? Array.from({ length: panes }, (_, i) => {
            const pane = cycleAt(nowMs, minutes, inStep ? 0 : i / panes);
            return `CYCLE ${pane.n} · ${phaseAt(pane.f).word}`;
          })
        : [],
  };
}
