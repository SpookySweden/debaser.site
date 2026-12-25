/*
 * The block as the engine draws it, a still each (600 by 323 cells, each cell 2 dots), in plain node: the map; turning; at rest on another cut
 * (made into a map); home. Pictures: Temp/shots/<name>-*.png. Quick: a light step.
 *   node Temp/BLOCK/stills.cjs [--f 0.45] [--n 463] [--angles 45] [--name still] [--only map,turning,rest,home] [--size 600x323]
 */
'use strict';
const { block, png, sky } = require('./run.cjs');
const opt = (name, fallback) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : fallback);
const [CW, CH] = opt('size', '600x323').split('x').map(Number);
const FOOT = 23;
const e = block();
const { B, BLOCK } = e;
const GROUND = e.lib('theme.ts').themeGround('signal', true);
const name = opt('name', 'still');
const only = opt('only', 'map,turning,rest').split(',');
const run = sky(e, { f: Number(opt('f', 0.45)), n: Number(opt('n', 463)), w: CW, h: CH, ground: GROUND, solids: [{ x0: 0, y0: CH - FOOT, x1: CW, y1: CH }] });
const t0 = Date.now();
const shot = (what) => {
  if (!only.includes(what.split('-')[0])) return;
  const file = `Temp/shots/${name}-${what}.png`;
  png(file, run.draw(), CW, CH, 2, GROUND);
  const b = B.blockOf(run.state);
  console.log(`${file}  angle ${b.angle.toFixed(1)} off ${b.off.toFixed(2)} cut ${b.cut !== null} rung ${run.state.rung}  ${((Date.now() - t0) / 1000).toFixed(1)} s`);
};
run.step(2);
run.act(BLOCK.on);
run.step(110);
const b = B.blockOf(run.state);
shot('map');
for (const angle of opt('angles', '45').split(',').map(Number)) {
  run.act(BLOCK.turn);
  for (let k = 0; k < 2000 && Math.abs(b.angle) < angle - 3; k += 1) run.step(1, 4);
  shot(`turning-${angle}`);
  run.act(BLOCK.turnStop);
  for (let k = 0; k < 200 && !(b.cut !== null && b.off <= 0); k += 1) run.step(1, 4);
  for (let k = 0; k < 40; k += 1) {
    run.step(1, 4);
    if (k % 8 === 0) run.draw();
  }
  shot(`rest-${angle}`);
}
for (const cuts of opt('cuts', '').split(',').filter(Boolean).map(Number)) {
  // LET MORE IN, from where it is.
  run.act(BLOCK.more);
  for (let k = 0; k < 2000 && b.cuts < cuts; k += 1) run.step(1, 4);
  run.act(BLOCK.moreStop);
  run.step(60, 4);
  only.push('more');
  shot(`more-${cuts}`);
}
if (only.includes('home')) {
  run.act(BLOCK.map);
  run.step(60, 4);
  shot('home-on-the-way');
  run.step(300, 4);
  shot('home');
}
if (process.argv.includes('--counts')) {
  const { places, dust, placedMs, madeMs } = b.places;
  const { PUT } = e.lib('cyclical/block-room.ts');
  run.act(BLOCK.turn);
  for (let k = 0; k < 90; k += 1) run.step(1, 4);
  run.draw();
  console.log(`galaxies ${places.count}, grains on threads ${dust.tint.length}, on the cut ${PUT.is}, in the room ${PUT.room}; made ${madeMs.toFixed(0)} ms, placed ${placedMs.toFixed(0)} ms; asked ${e.made.asked}`);
}
