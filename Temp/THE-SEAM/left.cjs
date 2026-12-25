/* What seam.cjs can leave out: [file, line, instead]. */
'use strict';
const SHARE = ['toward-pane.ts', '  const share = shareOf(way);', '  const share = (globalThis as { __share?: number }).__share ?? shareOf(way);'];
module.exports = {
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
  /** THE WAY'S CLOTH LAID BY THE MAP'S BEND, as the web under the map is (`bentLeaf`), which it isn't. */
  widest: [['toward-pane.ts', 'const by = WIDTH.widest / widthAt(f);', 'const by = 1 + 0 * f * WIDTH.widest * widthAt(f);']],
  /** Leaves are never drawn afresh from their dots, however near. */
  afresh: [['web-throw.ts', 'afresh: 1.6', 'afresh: 1e9']],
  bent: [
    ['under-hairs.ts', 'pin: number; at: V3 | null };', 'pin: number; at: V3 | null; levels?: readonly Level[]; to?: V3 };'],
    ['under-hairs.ts', 'at: last?.piece ?? null };', 'at: last?.piece ?? null, levels: chain.levels, to: last === undefined ? undefined : bentAt(chain.levels, last.piece) };'],
    ['toward-make.ts', "import { wideOf } from './web-hairs';", "import { bentLeaf } from './under-bend';\nimport { wideOf } from './web-hairs';"],
    ['toward-make.ts', 'let work: Work | null = null;', 'let work: Work | null = null;\n  let bend: { levels: Parameters<typeof bentLeaf>[0]; to: Parameters<typeof bentLeaf>[3] } | null = null;'],
    ['toward-make.ts', 'const { law, at } = had;', 'const { law, at } = had;\n      bend = had.levels === undefined || had.to === undefined ? null : { levels: had.levels.slice(), to: had.to };'],
    ['toward-make.ts', '(sheet) => void come.push(partsOf(room, sheet, its.many[k], true))', '(sheet) => { if (bend !== null) { bentLeaf(bend.levels, sheet.at, sheet.middle, bend.to, sheet.wide); sheet.middle = bend.to; } come.push(partsOf(room, sheet, its.many[k], true)); }'],
  ],
};
