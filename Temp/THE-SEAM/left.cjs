/* What seam.cjs can leave out: [file, line, instead]. */
'use strict';
const SHARE = ['toward-pane.ts', '  const share = shareOf(way);', '  const share = (globalThis as { __share?: number }).__share ?? shareOf(way);'];
module.exports = {
  /** (Not left out: which patches and pictures of the map's web there are, for the bench.) */
  near: [['under-pane.ts', '  const first = near.patches.find((it) => it.patch.depth === DEPTHS.first && !it.goes);\n  if (first === undefined) return null;', '  (globalThis as { __its?: Pane }).__its = its;\n  const first = near.patches.find((it) => it.patch.depth === DEPTHS.first && !it.goes);\n  if (first === undefined) return null;'], ['under-pane.ts', '      caster.glide(web, w, h, rests.slice(0, 3), ground,', '      (globalThis as { __laid?: object }).__laid = { rests, slow: performance.now() - BEGUN.at, even };\n      caster.glide(web, w, h, rests.slice(0, 3), ground,']],
  /** (Not left out but told: how much of the way's web is laid, for the benches.) */
  told: [SHARE],
  /** Nothing of the way to one galaxy is ever asked for: the web under the map alone. */
  way: [['toward-pane.ts', '  if (its.done || its.out || goes === null', '  if (its.done || its.out || goes !== undefined || goes === null']],
  /** Leaves drawn afresh have twice the matter again, and all at once at 1.6 times. */
  twice: [['web-throw.ts', 'KEEPS, (some * leaf.step * leaf.step)', 'KEEPS, (some * leaf.stands * leaf.step * leaf.step)'], ['web-throw.ts', 'afresh: [2.2, 3.2]', 'afresh: [1.599, 1.6]']],
  /** What that way keeps isn't taken off what the leaves may have. */
  none: [],
  /** The helper is told how far the coarser patch has been moved for a strand in a picture. */
  ropes: [['under-pane.ts', 'map });', 'map, slid: SLIDES.get(near.patches.filter((it) => !it.goes && it.patch.depth > 0 && it.patch.depth < patch.depth).at(-1)?.patch as Patch)?.to });']],
  /** A leaf's list of squares is handed over with it, and gone. */
  handed: [['web-weave.ts', 'blocks: which.slice()', 'blocks: which']],
  /** No wider depth stands ready for the way out. */
  narrow: [['web-hold.ts', '(k > 0 ? k === sees - 2 || k === sees - 3 : sees <= 2)', '(k > 9 && sees > 9)']],
  /** The whole box is laid in lines as well, over two cells each. */
  thin: [['web-throw.ts', 'const long = P === SIDE ? 0 :', 'const long = P === SIDE ? 1 :']],
  /** The first leaf of the second patch can't be woven, once. */
  fault: [['web-thread.ts', "    if (data.type === 'leaf') return woven(data.told);\n", "    if (data.type === 'leaf') {\n      const own = globalThis as { __fault?: boolean };\n      if (data.told.name !== 2 || own.__fault === true) return woven(data.told);\n      own.__fault = true;\n      return worker.onmessage?.({ data: { type: 'failed', id: 0, message: 'planted' } } as MessageEvent<FromWebThread>);\n    }\n"]],
  /** Nobody hears of a leaf that couldn't be woven. */
  deaf: [['web-thread.ts', "if (data.type === 'failed' && data.id === 0) return unwoven();", '']],
  /** As it was: the leaves have what the others leave, and while the way to one galaxy is made that is nothing. */ tight: [['web-hold.ts', 'Math.max(HOLDS.least * MB, (HOLDS.most - HOLDS.weaver - (PAGE.makes ? HOLDS.toward : 0)) * MB - PAGE.bytes)', '(HOLDS.most - 460 - (PAGE.makes ? HOLDS.toward : 0)) * MB - PAGE.bytes']],
  hold: [['web-hold.ts', 'Math.max(HOLDS.least * MB, (HOLDS.most - HOLDS.weaver - (PAGE.makes ? HOLDS.toward : 0)) * MB - PAGE.bytes)', '1e12']],
  /** The leaves lie by the depth one is at, never earlier. */
  early: [['under-pane.ts', 'early: [0.15, 0.3]', 'early: [0, 0]']],
  /** No strand is looked for, no patch slides. */
  slide: [['under-pane.ts', 'const MOVES = [0.035, 0.05]', 'const MOVES = [0, 0]']],
  /** The galaxy doesn't pull. */
  pull: [['toward-pull.ts', 'const much = (mass * g) / top / (4 * Math.PI);', 'const much = (0 * mass * g) / top / (4 * Math.PI);']],
  /** The way's pictures as large as the map is at its widest, whatever the hour. */
  widest: [['toward-pane.ts', 'const by = WIDTH.widest / widthAt(f);', 'const by = 1 + 0 * f * WIDTH.widest * widthAt(f);']],
  /** Parts are laid as dots, however near one is. */
  dots: [['web-throw.ts', 'const long = P === SIDE ? 0 : view.fine === 0 ? 1 :', 'const long = view.fine < 9 ? 0 :']],
  /** Leaves are never drawn afresh from their dots, however near. */
  afresh: [['web-throw.ts', 'afresh: [2.2, 3.2]', 'afresh: [1e8, 1e9]']],
  /** The way's cloth isn't laid by the map's bend. */
  bend: [['toward-make.ts', 'bend = !had.to ? null :', 'bend = had.to !== undefined ? null :']],
  /** The galaxy pulls all it can at every width; and the way's own light and inks everywhere. */
  own: [['toward-make.ts', 'near: [1.05e7, 1.1e6]', 'near: [1e10, 1e9]']],
  /** A web takes over from the other in one picture. */
  cuts: [['toward-pane.ts', 'const most = steps * quick;', 'const most = quick < 0 ? 0 : 1;'], ['toward-pane.ts', 'its.next.much += its.moved / PANE.turns;', 'its.next.much = 1;']],
  /** A picture that has cost much is laid in a hurry, whatever lies under it. */
  hurry: [['under-pane.ts', 'env.still !== true && even &&', 'env.still !== true && (even || true) &&'], ['under-pane.ts', '  dear: 9,', '  dear: 0,']],
  /** A web is drawn out as far as you like, as bright as ever. */
  blocks: [['under-pane.ts', 'blocks: [2.4, 4]', 'blocks: [1e8, 1e9]'], ['toward-pane.ts', 'veils: { from: 1.3e7, by: 1 }', 'veils: { from: 1.3e7, by: 0 }']],
  /** Nothing is kept for the way out. */
  bare: [['under-pane.ts', 'keeps: { every: 1.8, most: 10 }', 'keeps: { every: 1.8, most: 0 }']],
  /** A patch slides as quickly as it likes. */
  leaps: [['under-pane.ts', '  slides: 0.08,', '  slides: 1e9,']],
  /** The way's leaves aren't drawn into strands by the tide. */
  tide: [['toward-make.ts', 'take(partsOf(room, sheet, many, true, laid));', 'void laid; take(partsOf(room, sheet, many, true));']],
  /** The way's eye stands as near as the map's would if it had not spread. */
  lens: [['toward-pane.ts', '(baseOf(w, h) * widthAt(f))', '(baseOf(w, h) + 0 * f)']],
  /** What the picture waits for counts as any other: it may come only if there is room, and nobody ends the wait. */
  stands: [['web-hold.ts', 'if (seen) return names.includes(name) ? 0 : 1;', 'if (seen) return 1 + 0 * names.length;'], ['under-pane.ts', 'const WAITS_MOST = [1200, 3600]', 'const WAITS_MOST = [1e9, 1e9]']],
  /** (Not left out: what may come is written down each time it is asked.) */
  told2: [['web-hold.ts', '  return { may: (name, way) => fits.has(`${name} ${way}`), goes };', '  (globalThis as { __shared?: (s: string) => void }).__shared?.(`sees ${looks.sees} names ${looks.names.join()} most ${(most / MB).toFixed(0)} | ${all.map((it) => `d${it.depth}n${it.name}:${(it.bytes[2] / MB).toFixed(0)}/${(it.full[2] / MB).toFixed(0)}${fits.has(`${it.name} 2`) ? "+" : "-"}`).join(" ")} goes ${goes.map((g) => g.name).join()}`);\n  return { may: (name, way) => fits.has(`${name} ${way}`), goes };']],
};
