/* What seam.cjs can leave out: [file, line, instead]. */
'use strict';
const SHARE = ['toward-pane.ts', '  const share = shareOf(way);', '  const share = (globalThis as { __share?: number }).__share ?? shareOf(way);'];
module.exports = {
  /** (Not left out: which patches and pictures of the map's web there are, for the bench.) */
  near: [['under-pane.ts', '  const first = near.patches.find((it) => it.patch.depth === DEPTHS.first && !it.goes);\n  if (first === undefined) return null;', '  (globalThis as { __its?: Pane }).__its = its;\n  const first = near.patches.find((it) => it.patch.depth === DEPTHS.first && !it.goes);\n  if (first === undefined) return null;'], ['under-pane.ts', '      caster.glide(web, w, h, rests, ground,', '      (globalThis as { __laid?: object }).__laid = { rests, slow: performance.now() - BEGUN.at, even };\n      caster.glide(web, w, h, rests, ground,']],
  /** (Not left out but told: how much of the way's web is laid, for the benches.) */
  told: [SHARE],
  /** Nothing of the way to one galaxy is ever asked for: the web under the map alone. */
  way: [['toward-pane.ts', '  if (its.done || its.out || goes === null', '  if (its.done || its.out || goes !== undefined || goes === null']],
  /** What that way keeps isn't taken off what the leaves may have. */
  hold: [['web-hold.ts', '(PAGE.makes ? HOLDS.toward : 0)) * MB - PAGE.bytes', '0) * MB']],
  /** The leaves lie by the depth one is at, never earlier. */
  early: [['under-pane.ts', 'early: [0.15, 0.3]', 'early: [0, 0]']],
  /** No strand is looked for, no patch slides. */
  slide: [['under-pane.ts', 'const MOVES = [0.035, 0.05]', 'const MOVES = [0, 0]']],
  /** The galaxy doesn't pull. */
  pull: [['toward-pull.ts', 'const much = (mass * g) / top / (4 * Math.PI);', 'const much = (0 * mass * g) / top / (4 * Math.PI);']],
  /** The way's pictures as large as the map is at its widest, whatever the hour. */
  widest: [['toward-pane.ts', 'const by = WIDTH.widest / widthAt(f);', 'const by = 1 + 0 * f * WIDTH.widest * widthAt(f);']],
  /** Leaves are never drawn afresh from their dots, however near. */
  afresh: [['web-throw.ts', 'afresh: 1.6', 'afresh: 1e9']],
  /** (Not left out but put in: what `under-hairs.ts` has to hand over for the way's cloth to be laid by the map's bend.) */
  bent: [
    ['under-hairs.ts', 'pin: number; at: V3 | null };', 'pin: number; at: V3 | null; levels?: readonly Level[]; to?: V3 };'],
    ['under-hairs.ts', 'at: last?.piece ?? null };', 'at: last?.piece ?? null, levels: chain.levels, to: last === undefined ? undefined : bentAt(chain.levels, last.piece) };'],
  ],
};
