/*
 * WHY THE HELPER'S BEND IS TAKEN OR NOT, picture by picture, and how far it is from the one asked for (at GitHub):  node Temp/ending/why-bend.cjs [--n 456] [--at 42,46] [--uneven 1.5] [--pictures 20]
 * For each moment: how many bends are asked for, in how many pictures the two lists are the very same, what the others differ by, and how many cells of the picture then differ from one that adds up its own.
 */
'use strict';
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [n, uneven, pictures, ats] = [Number(opt('n', 456)), Number(opt('uneven', 0)), Number(opt('pictures', 20)), opt('at', '42,44,46,47.5,50').split(',').map(Number)];
const { sky, apart } = require('../check-omega-ending-rings.cjs');
for (const m of ats) {
  const [a, b] = [sky({ m, universe: n }), sky({ m, universe: n, how: {} })];
  // (b's own files: `lib` gives what was loaded last, and b was; its thread's world is only made at the first picture.)
  const O = b.e.lib('cyclical/one-hole.ts'), H = b.e.lib('cyclical/mass-rings-helper.ts');
  if (O.BEND_AHEAD !== b.ahead || a.ahead === b.ahead) throw new Error('not this sky\'s own files');
  a.ahead.on = false;
  const real = { bend: H.ringsBend, all: O.bendOne }; let [made, list] = [null, []];
  H.ringsBend = () => (made = real.bend());
  O.bendOne = (w, h, cx, cy, ring, thins) => { list.push([cx, cy, ring, thins ? 1 : 0]); return real.all(w, h, cx, cy, ring, thins); };
  const tally = { same: 0, none: 0, count: 0, cell: 0, far: 0, ring: 0, taken: 0 }, lines = []; let bends = 0, worst = 0;
  for (let k = 0; k < pictures; k += 1) {
    const ms = 1000 / 60 + uneven * [0, 1, -1, 0.5][k % 4]; made = null; list = []; const was = O.BEND_AHEAD.taken; a.go(ms); b.go(ms);
    // (Only those that reach the picture are in the helper's list: as `bendOne` has it.)
    const on = list.filter(([cx, cy, ring]) => { const far = Math.ceil(ring * O.BEND.reach) + 1, [x, y] = [Math.floor(cx), Math.floor(cy)]; return ring >= 1 && x + far >= 0 && x - far < 600 && y + far >= 0 && y - far < 323; });
    bends = Math.max(bends, on.length); const taken = O.BEND_AHEAD.taken > was; if (taken) tally.taken += 1;
    const d = apart(a.px, b.px).off; worst = Math.max(worst, d); let said = '';
    if (made === null) { tally.none += 1; said = 'no bend of the helper\'s'; }
    else if (made.list.length !== on.length * 8) { tally.count += 1; said = `${on.length} asked for, ${made.list.length / 8} made`; }
    else {
      const off = on.map(([cx, cy, ring], j) => ({ j, x: Math.floor(cx) - made.list[j * 8], y: Math.floor(cy) - made.list[j * 8 + 1], ring, of: made.list[j * 8 + 2] }));
      const cell = off.filter((o) => Math.abs(o.x) + Math.abs(o.y) > 0), far = off.filter((o) => Math.abs(o.x) > 1 || Math.abs(o.y) > 1), ring = off.filter((o) => Math.abs(o.ring - o.of) > o.ring / 32);
      if (far.length) tally.far += 1; else if (ring.length) tally.ring += 1; else if (cell.length) tally.cell += 1; else tally.same += 1;
      said = `${cell.length} of ${on.length} on another cell, ${far.length} farther than one, ${ring.length} of another size` + [...far, ...ring].slice(0, 3).map((o) => ` [${o.j}: ${o.x},${o.y} ring ${o.ring.toFixed(2)} for ${o.of.toFixed(2)}]`).join('');
    }
    lines.push(`   ${k}: ${taken ? 'taken' : 'here '} ${d} cells differ; ${said}`);
  }
  console.log(`WHY ${n} ${m}:00 uneven ${uneven}: ${bends} bends; taken ${tally.taken} of ${pictures}; lists the same ${tally.same}, a cell off ${tally.cell}, farther ${tally.far}, another size ${tally.ring}, another number ${tally.count}, none ${tally.none}; worst ${worst} cells`);
  console.log(lines.slice(0, 12).join('\n'));
}
