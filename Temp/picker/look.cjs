/*
 * THE PICKER looked at, at the size of the owner's window (600 x 323 cells), names and all: the whole family, and beside one of its worlds.
 *   node Temp/picker/look.cjs <out folder> [--system many|ring|few]        one engine a system. Out: <system>-<stage>.png, three dots a cell
 */
'use strict';
const fs = require('node:fs'), { open, find, png } = require('./kit.cjs'), W = 600, H = 323, out = process.argv[2], opt = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
const SYSTEMS = { many: [[5, 12], (q) => q.moons.length > 0 && !q.ring], ring: [[3, 6], (q) => q.ring && q.moons.length > 1], few: [[3, 5], (q) => q.moons.length > 0 && !q.ring, { hottest: true }, ['young']] };
fs.mkdirSync(out, { recursive: true });
const name = opt('--system', 'many'), [worlds, good, how, stages] = SYSTEMS[name], me = open({ stages, over: { worlds: 'on', cell: 4 }, w: W, h: H });
const { k, p } = find(me, worlds, good, how), keep = (stage) => { me.rest(60); png(`${out}/${name}-${stage}.png`, me.draw(), W, H, 3); };
keep('family');
const marks = () => { const m = me.O.omegaEngine.marks(me.state, me.v, me.env); return m?.system; };
fs.writeFileSync(`${out}/${name}-says.json`, JSON.stringify(marks(), null, 1));
me.act(`world-pick:${p}`); for (let n = 0; n < 900 && me.g.visit.arrive < 1; n += 1) { me.step(); me.draw(); if (n % 60 === 59) png(`${out}/way/${name}-${String(n).padStart(3, '0')}.png`, me.draw(), W, H, 1); } keep('beside');
if (me.g.systems[k].planets[p].moons.length > 0) { me.act('world-moon:0'); me.rest(120); keep('moons'); }
console.log(name, JSON.stringify({ k, p, worlds: me.g.systems[k].planets.length }));
