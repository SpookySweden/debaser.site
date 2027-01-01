/*
 * THE PICKER looked at, at the size of the owner's window (600 x 323 cells), names and all: the whole family, and beside one of its worlds. Two ways the orbits may look: fine dots with the picked world's line unbroken; every line unbroken.
 *   node Temp/picker/look.cjs <out folder> [--way fine|solid] [--system many|ring|few]        one engine a way and a system. Out: <system>-<stage>-<way>.png, three dots a cell
 */
'use strict';
const fs = require('node:fs'), { open, find, png } = require('./kit.cjs'), W = 600, H = 323, out = process.argv[2], opt = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
const SYSTEMS = { many: [[5, 12], (q) => q.moons.length > 0 && !q.ring], ring: [[3, 6], (q) => q.ring && q.moons.length > 1], few: [[3, 5], (q) => q.moons.length > 0 && !q.ring, { hottest: true }, ['young']] };
fs.mkdirSync(out, { recursive: true });
const way = opt('--way', 'fine'), name = opt('--system', 'many'), [worlds, good, how, stages] = SYSTEMS[name], me = open({ picker: way === 'solid' ? { solid: true } : {}, stages, over: { worlds: 'on', cell: 4 }, w: W, h: H });
const { k, p } = find(me, worlds, good, how), keep = (stage) => { me.rest(60); png(`${out}/${name}-${stage}-${way}.png`, me.draw(), W, H, 3); };
keep('family');
const marks = () => { const m = me.O.omegaEngine.marks(me.state, me.v, me.env); return m?.system; };
fs.writeFileSync(`${out}/${name}-says.json`, JSON.stringify(marks(), null, 1));
me.act(`world-pick:${p}`); for (let n = 0; n < 900 && me.g.visit.arrive < 1; n += 1) { me.step(); me.draw(); if (n % 60 === 59) png(`${out}/way/${name}-${way}-${String(n).padStart(3, '0')}.png`, me.draw(), W, H, 1); } keep('beside');
if (me.g.systems[k].planets[p].moons.length > 0) { me.act('world-moon:0'); me.rest(120); keep('moons'); }
console.log(name, way, JSON.stringify({ k, p, worlds: me.g.systems[k].planets.length }));
