import type { EngineEnv } from '../engine';
import { STILL_FROM, scaleAt } from './cycle';
import { BY_HOLE } from './drawing-in';
import { YEARS_PER_CYCLE } from './fate';
import { oneWith } from './pair-map';
import { holeThere } from './rim-look';
import { dotAt, panesShown, swallowWords, type CyclicalState } from './sim';

/**
 * CRASH MARKS, X4's web (TURNS-AND-CRASHES.md; Luke, 2026-12-11: "future or past collisions"): on the universe's web, late in the
 * cycle, a red `x` on a galaxy a great hole will take within two minutes of the real clock, and a purple one where one went in
 * the last two minutes. From zoom 3 up, never in POINT B (nothing changes there), at most 8 of each colour, the ones nearest the
 * middle of the view. `swallow` is a share of the cycle (rails.ts), so the time left is `(swallow - f)` cycles at the cycle's own
 * length: one compare a dot, and only the few inside the window are put on the screen.
 */
export const WEB_LEAD_S = 120;
export const WEB_ZOOM_FROM = 3;
export const WEB_MOST = 8;

export type WebMark = {
  dot: number;
  /** Real seconds until the hole takes it (negative: it did, that long ago). */
  left: number;
  /** The same in years of the cycle's own story. */
  years: number;
  x: number;
  y: number;
  /** `KNOT 41'S HOLE`, `SPIRAL`. */
  knot: string;
  kind: string;
};

/** The galaxies of the web the holes take within `WEB_LEAD_S` real seconds, or took within it, on the screen (empty when it is not the time or place). */
export function webMarksOf(state: CyclicalState, env: EngineEnv, minutes: number): WebMark[] {
  if (panesShown(state) !== 1 || scaleAt(state.rails.f) < 1) return [];
  if (state.root.cam.z < WEB_ZOOM_FROM) return [];
  const f = state.rails.f;
  if (f >= STILL_FROM) return [];
  const cycleS = Math.max(1, minutes) * 60;
  const column = state.cycle.swallow;
  const n = state.cycle.matter.n;
  const near: WebMark[] = [];
  for (let i = 0; i < n; i += 1) {
    const share = column[i];
    if (!(share <= 1) || state.cycle.by[i] !== BY_HOLE) continue; // Infinity or NaN: never swallowed; and no hole takes what the edge of the dark does
    const left = (share - f) * cycleS;
    if (left > WEB_LEAD_S || left < -WEB_LEAD_S) continue; // a taken dot sits at its hole: that is where the purple one goes
    if (oneWith(state, i) !== i) continue; // one with the galaxy it met (GALAXIES MEET): only that one is taken
    if (left <= 0 && holeThere(state.cycle, f, state.cycle.owner[i]) === 0) continue; // (that hole has gone into the dark: nothing is drawn there)
    const p = dotAt(state, i, env);
    if (p.x < 0 || p.x >= env.w || p.y < 0 || p.y >= env.h) continue;
    const words = swallowWords(state, i);
    near.push({ dot: i, left, years: (share - f) * YEARS_PER_CYCLE, x: p.x, y: p.y, knot: words.knot, kind: words.kind });
  }
  const mid = (m: WebMark): number => Math.hypot(m.x - env.w / 2, m.y - env.h / 2);
  const pick = (soon: boolean): WebMark[] =>
    near
      .filter((m) => m.left > 0 === soon)
      .sort((p, q) => Math.round(mid(p)) - Math.round(mid(q)) || Math.abs(p.left) - Math.abs(q.left)) // nearest the middle, then the soonest or the latest (the taken ones of one hole sit on one place)
      .slice(0, WEB_MOST);
  return [...pick(true), ...pick(false)];
}
