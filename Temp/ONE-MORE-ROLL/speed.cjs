/* A PICTURE OF THE WAY OUT AGAINST TODAY'S MAP, in turns, in the three windows; the view slides a little so that every picture is made. With nothing beside it.
   node --max-old-space-size=4000 Temp/ONE-MORE-ROLL/speed.cjs [--size 384x216,480x258,600x323] [--cycle 60] [--turns 40] */
'use strict';
const { page, opt } = require('./kit.cjs'), cycle = Number(opt('cycle', 60)), turns = Number(opt('turns', 40)), at = [1.02, 1.2, 1.35, 1.45, 1.6, 2, 3];
console.log(`ms at a cycle of ${cycle} minutes: the middle picture / one in twenty / the longest`);
for (const size of opt('size', '384x216,480x258,600x323').split(',')) {
  const [w, h] = size.split('x').map(Number), p = page({ w, h, cycle, slow: 0.1 }).stand(), rows = {}, one = (name, f) => { const t = performance.now(); f(); (rows[name] ??= []).push(performance.now() - t); };
  const hold = p.out().web.caster.hold; let held = []; p.out().web.caster.hold = (l) => hold(l); p.at(1.3); for (let i = 0; i < 60; i += 1) { p.chart(); p.tick(); p.draw(); }
  for (const q of at) { p.at(q); const o = p.out(); for (let i = 0; i < turns; i += 1) { const t = performance.now(), had = o.web.before, aft = o.web.after; p.tick(); const took = performance.now() - t; if (o.web.before !== had || o.web.after !== aft) held.push(took); else (rows['(a step)'] ??= []).push(took); o.of = ''; one('the map', () => p.chart()); one(`at ${q}`, () => p.draw()); } }
  const map = rows['the map'].sort((a, b) => a - b)[rows['the map'].length >> 1]; console.log(size); for (const [name, l] of Object.entries(rows)) { l.sort((a, b) => a - b); console.log(`  ${name.padEnd(9)} ${l[l.length >> 1].toFixed(1).padStart(6)} ${l[Math.floor(l.length * 0.95)].toFixed(1).padStart(6)} ${l.at(-1).toFixed(1).padStart(6)}   ${(l[l.length >> 1] / map).toFixed(2)} of the map`); } if (held.length) console.log(`  a step in which a moment of the web comes or goes: ${held.map((v) => v.toFixed(0)).join(' ')} ms`);
}
