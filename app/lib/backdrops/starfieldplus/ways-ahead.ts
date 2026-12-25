/**
 * THE WAYS OF SEEING, PRACTISED BEFORE THEY ARE ASKED FOR. Code is slow the first time it is gone through, and each way of seeing a galaxy is code of its own: the very first press of GASES, WEIGHT or THE GOO
 * was one picture of 30 to 47 ms, a stumble one sees; from the second on none was over 14. So while one rests in a galaxy each is gone through beforehand on a small sheet nobody sees, one small piece a picture.
 * Nothing of it is kept but the code's own speed, and no picture is another for it. (On the map there is no time for it: ten seconds there, and a quarter of what is practised there already was done.)
 */
import type { Values } from '../knobs';
import { newPassage, passageBegins, passageFades, passageOver } from '../seeing/passage';
import { SEEING } from '../seeing/layers';
import { practiseWeight } from '../seeing/weigh';
import { HEARTH } from './hearth';
import { PRACTISED, practiseWay } from './hearth-live';
import type { StarState } from './state';

/** So many times round, one way after another each time (made quick for one way alone, it is slow again at the next); once round again after so many seconds (a browser throws code away that is long unused). */
export const WAYS_AHEAD = { on: true as boolean, rounds: 4, again: 40, pieces: 0, done: 0 };
/** So long a picture may be at it (ms): small pieces, as many as fit, one at the least. */
const EACH = 1.2;
const SHEET = { w: 96, h: 54 };

let at: Generator<void, void> | null = null;
let last = -Infinity;
/** Where the galaxy was a picture ago: practised only at rest, for on the way in and out the pictures have enough to do. */
const was = { p: Number.NaN, zoom: Number.NaN };

function* round(state: StarState, times: number): Generator<void, void> {
  const { portrait } = state;
  if (portrait === null) return;
  const passage = newPassage();
  const sheet = new Uint32Array(SHEET.w * SHEET.h);
  let n = 0;
  for (let k = 0; k < times; k += 1) for (const way of [...PRACTISED, 'weight'] as const) {
    if (way === 'weight') yield* practiseWeight(portrait, sheet, SHEET.w, SHEET.h);
    else yield* practiseWay(way, {}, k);
    n += 1;
    passageBegins(passage, sheet, `${n}`, n, false);
    sheet.fill(0xff000000 | (n * 0x050301));
    for (let t = 1; t < 4; t += 1) passageFades(passage, sheet, n + t / 8, false, false, 0);
    passageOver(passage, sheet, SHEET.w, SHEET.h, n + 0.3, false);
    yield;
  }
}

/** Some of it, if there is any left to do and the galaxy is at rest. `seconds`: any clock that runs; `ms`: a fine one. */
export function waysAhead(state: StarState, values: Values, seconds: number, ms: () => number): void {
  if (!WAYS_AHEAD.on || !HEARTH.on || SEEING.lens !== null || state.portrait === null) return;
  const { visit, outer } = state;
  const zoom = visit?.shown ?? 0;
  const rests = outer.p === was.p && Math.abs(zoom - was.zoom) <= 1e-4 * Math.abs(zoom) && (visit === null || visit.arrive >= 1);
  [was.p, was.zoom] = [outer.p, zoom];
  // (Seen another way already, what is on the screen is the practice; and down at a world the ground has the time.)
  if (!rests || visit?.terrain || (values.layer !== undefined && values.layer !== 'natural')) return;
  if (at === null) {
    if (seconds - last < WAYS_AHEAD.again) return;
    at = round(state, last === -Infinity ? WAYS_AHEAD.rounds : 1);
  }
  try {
    for (const from = ms(); ;) {
      WAYS_AHEAD.pieces += 1;
      if (at.next().done === true) {
        at = null;
        last = seconds;
        WAYS_AHEAD.done += 1;
        return;
      }
      if (ms() - from > EACH) return;
    }
  } catch {
    // (A practice that fails must not stop the sky: none from now on, and a first press is as slow as it was.)
    WAYS_AHEAD.on = false;
    at = null;
  }
}
