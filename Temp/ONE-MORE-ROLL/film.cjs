/* THE FILM: out and in again with one slow quarter turn at the shape, by the page's own wheel notches and right button. Pictures into a folder, 20 a second.
   node --max-old-space-size=4000 Temp/ONE-MORE-ROLL/film.cjs <folder> [--w 640] [--h 360] [--by 2] [--minute 27] [--fast 1 (every so many of them)] ; then film.sh. Says how each galaxy of the map went from picture to picture. */
'use strict';
const { page, opt } = require('./kit.cjs'), fs = require('node:fs'), out = process.argv[2], w = Number(opt('w', 640)), h = Number(opt('h', 360)), by = Number(opt('by', 2)); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const p = page({ w, h, minute: Number(opt('minute', 27)), cycle: Number(opt('cycle', 60)) }).stand(), W = p.words.ROLL, seconds = 25; let shot = 0; const rows = [];
/* The hand: a notch every 1.05 s from 1 s on (six: the last does no more than go to the end), the right button from 6.6 to 16.6 s, a notch in every 1.25 s from 17 s. */
for (let f = 0; f < seconds * 60; f += 1) {
  const t = f / 60; if (f >= 60 && (f - 60) % 63 === 0 && t < 7) p.act('wheel-out'); if (t >= 17 && t < 23.8 && (f - 1020) % 75 === 0) p.act('wheel-in');
  if (f === 396) p.act(`${W.hold} 0.5 0.5`); if (f > 396 && f < 996) p.act(`${W.turn} ${(0.5 / 600) * (Math.PI / 2) * Math.sin(Math.PI * (f - 396) / 600)} 0`); if (f === 996) p.act(W.let);
  p.tick(); if (f % 3 === 0) { p.draw(); p.png(`${out}/${String(shot++).padStart(4, '0')}.png`, by); if (f % 60 === 0) rows.push(`${t}s k ${p.out().pose.k.toFixed(3)} turn ${p.out().pose.turn.toFixed(2)}`); }
}
console.log(rows.join('\n'));
