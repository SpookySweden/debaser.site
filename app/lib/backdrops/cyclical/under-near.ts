import type { Laid } from './web-cast';
import { eyeOf, type Stand } from './web-eye';
import { DEPTHS } from './under-strands';
import { depthOf, holds, NEAR, runsAt, standIn, type Near } from './web-near';
import type { Look } from './web-paint';
import { ease } from './web-ripples';

/** INTO THE ROPE, how much of each patch is seen, as `web-near.ts` had it before the web of `?journey=1` was woven. All else about patches (how they come, go, and follow one another) is that file's own. */
export const SEEN = { /** The layer in full light about what one looks at, in its distance: nothing nearer than, all from, then to a third in, beginning at. */ slab: [0.12, 0.75, 0.22, 1.05], /** By depth, so that each comes in as bright as the one it comes out of. */ light: [0, 0, 7.5, 2.3, 0.8, 0.45] };
const clear = (v: number): number => Math.max(0, Math.min(1, v));
/** How much of a depth has come in, by how deep one looks. */
const comes = (depth: number, k: number): number => clear(k === DEPTHS.first ? (depth - (k - NEAR.first)) / NEAR.first : (depth - (k - NEAR.from)) / NEAR.over);
/** What is laid over the web at this stand, and how much of the web itself is left. */
export function layersOf(near: Near, stand: Stand, w: number, h: number, minute: number): { base: number; over: Laid[] } {
  const depth = depthOf(stand.size);
  const over: Laid[] = [];
  let base = 1;
  // (How far a depth is there: while one takes another's place there is no less of it.)
  const here = (k: number): number => near.patches.reduce((most, it) => (it.patch.depth === k ? Math.max(most, (it.goes ? it.left : it.age) * holds(it.patch, stand)) : most), 0);
  for (const { patch, shown, age, goes, left } of near.patches) {
    const k = patch.depth;
    const next = near.patches.filter((it) => it.patch.depth === k + 1 && !it.goes);
    // (Where the finer one stands this one gives way to it, as far as it has come; and once it is all there, everywhere.)
    const there = next.length === 0 ? 0 : comes(depth, k + 1) * here(k + 1);
    const own = goes ? left * (1 - Math.max(0, ...near.patches.filter((it) => it.patch.depth === k && !it.goes).map((it) => it.age))) : age;
    const much = comes(depth, k) * own * (1 - (there >= 1 ? clear((depth - k - NEAR.gone) / 0.5) * holds(next[0].patch, stand) : 0));
    if (k === DEPTHS.first && !goes) base = 1 - ease(clear((depth - (k - 0.4)) / 0.45) * here(k));
    if (much <= 0.01) continue;
    const s = standIn(patch, stand);
    shown.runs = runsAt(patch, minute);
    over.push({ shown, measure: 2 * patch.ball, eye: eyeOf(s, w, h), look: lookIn(s), much, there, light: SEEN.light[k] });
  }
  return { base: base < 0.06 ? 0 : base, over: over.reverse() };
}
/** In a patch: a layer about what one looks at in full light, what lies before and behind it dimmer. */
const lookIn = (s: Stand): Look => ({ about: [0, 0, 0], open: 1, near: SEEN.slab[0] * s.size, clear: SEEN.slab[1] * s.size, haze: SEEN.slab[2] * s.size, from: SEEN.slab[3] * s.size, cap: 8, cut: null });
