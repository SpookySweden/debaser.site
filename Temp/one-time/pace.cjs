/* eslint-disable */
// WHAT ONE SLOWING DOES TO A DAY (for the page THE SHARED PACE): from sun to sun over some hundred of our worlds, by how far the whole is slowed. node Temp/one-time/pace.cjs
'use strict';
const B = require('../soft-landing/lib.cjs'), L = B.loader('new', []), U = L('starfieldplus/universe.ts'), { turnBody } = L('starfieldplus/turns.ts'), P = L('starfieldplus/world-pace.ts');
const made = U.makeUniverse(), systems = made.systems ?? made, D = P.DAY_SCALE / P.WORLD_PACE, Y = P.YEAR_SCALE / P.WORLD_PACE, a = Math.log(Y) / Math.log(D);
const worlds = []; systems.forEach((s, k) => s.planets.forEach((p, q) => { const b = turnBody(systems, k, q); if (b && worlds.length < 600) worlds.push({ gas: b.kind === 'gas', spin: b.spin, n: p.n, locked: b.locked === true }); }));
const at = (l, f) => { const s = [...l].sort((x, y) => x - y); return s[Math.floor((s.length - 1) * f)]; }, say = (s) => (s < 90 ? `${s.toFixed(0)} s` : s < 5400 ? `${(s / 60).toFixed(1)} min` : s < 172800 ? `${(s / 3600).toFixed(1)} h` : `${(s / 86400).toFixed(0)} d`);
console.log(`the day is slowed ${D.toFixed(1)} times by ONE TIME, the year ${Y.toFixed(0)} times: the year is the day's slowing to the power ${a.toFixed(2)}`);
const ground = worlds.filter((w) => !w.gas && !w.locked); console.log(`${ground.length} worlds with ground that are not locked; ${worlds.filter((w) => w.locked).length} locked, ${worlds.filter((w) => w.gas).length} gas`);
const row = (name, sd, sy) => { const sun = ground.map((w) => w.spin * sd - w.n * sy), d = sun.map((w) => (2 * Math.PI) / Math.abs(w)), turn = ground.map((w) => (2 * Math.PI) / Math.abs(w.spin * sd)), year = ground.map((w) => (2 * Math.PI) / (w.n * sy)); console.log(`${name.padEnd(46)} sun to sun ${[0.1, 0.5, 0.9].map((f) => say(at(d, f))).join(' / ')}; turning ${say(at(turn, 0.5))}; year ${[0.1, 0.5].map((f) => say(at(year, f))).join(' / ')}; the sun goes the wrong way on ${Math.round((100 * ground.filter((w, i) => w.spin > 0 && sun[i] < 0).length) / ground.filter((w) => w.spin > 0).length)} in 100`); };
row('quick (as today)', 1, 1); row(`one factor for all, ${D.toFixed(1)}`, 1 / D, 1 / D); row(`one factor for all, ${Y.toFixed(0)}`, 1 / Y, 1 / Y);
for (const q of [0.25, 0.5, 0.75, 0.9, 1]) row(`two readings of one pace, ${q} of the way down`, D ** -q, Y ** -q);
// How long an hour of the universe gets, if somebody holds it down for so many minutes of each real hour.
for (const m of [5, 10, 20, 60]) { const u = (60 - m) + m / D; console.log(`held down ${m} minutes of every hour: a cycle of 60 takes ${(3600 / u).toFixed(0)} real minutes`); }
