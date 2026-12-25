/*
 * SAME FOR ALL, what a picture costs: the engine of a commit and the one here, side by side in one process, a picture of each in turn, at a system and over the ground.
 *   node Temp/same-for-all/depths-cost.cjs <commit> [pictures=600]
 */
'use strict';
const path = require('node:path');
const { side } = require('../no-hitch/kit.cjs');
const ROOT = path.join(__dirname, '..', '..');
const base = process.argv[2];
const many = Number(process.argv[3] ?? 600);
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
for (const place of ['galaxy', 'system', 'ground']) {
  const two = [base, ROOT].map((root) => {
    const me = side(root, { w: 600, h: 323, f: 32 / 60 });
    me.O.dive(me.state, 40, me.v, me.env);
    while (me.state.rung !== 'galaxy') me.picture();
    const { goTo } = me.L('starfieldplus/flights.ts');
    const gv = () => me.O.galaxyValues(me.state, me.v);
    if (place !== 'galaxy') goTo(me.state.galaxy, 0, gv(), place === 'system' ? -1 : 1);
    else for (let k = 0; k < 10; k += 1) { me.act('zoom-in'); for (let j = 0; j < 6; j += 1) me.picture(); }
    for (let k = 0; k < 300; k += 1) me.picture();
    const { terrainAway } = me.L('starfieldplus/step-ground.ts');
    for (let k = 0; place === 'ground' && k < 400 && !(terrainAway(me.state.galaxy) < 1.02); k += 1) { if (k % 6 === 0) me.act('zoom-in'); me.picture(); }
    for (let k = 0; k < 200; k += 1) me.picture();
    return { me, took: [] };
  });
  for (let k = 0; k < many; k += 1) for (const one of k % 2 === 0 ? two : [...two].reverse()) one.took.push(one.me.picture());
  const [was, is] = two.map((one) => one.took);
  console.log(`${place}: ${middle(was).toFixed(2)} ms a picture before, ${middle(is).toFixed(2)} after; the middle of the difference, picture by picture ${middle(was.map((ms, k) => is[k] - ms)).toFixed(3)} ms`);
}
