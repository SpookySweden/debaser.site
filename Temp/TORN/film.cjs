/* The film: 30 seconds near and 30 at rest, from the site's own engine at the pace of CYCLE 10 (nothing sped up): 1920 x 1080, DOT SIZE 4.
     node Temp/TORN/film.cjs near|rest <out.mp4> [cycle] [which fall] */
'use strict';
const { open, ROOT } = require('./kit.cjs'), PK = require(`${ROOT}/scripts/omega-pair-kit.cjs`), [, , mode, out, cycle = 498, which = 0] = process.argv, [w, h, FPS, SECONDS] = [480, 270, 30, 30], O = open({ w, h, minutes: 10 }), { L } = O;
void (async () => { const m = O.sky(+cycle, 0.3), fall = m.falls()[+which], ms = (t) => fall.date + (t - (L.liveOf(m.c, fall)?.torn?.there ?? 31.5)) * L.UNIT;
  m.at(fall.date - 80 * L.UNIT); m.step(1); m.onHole(fall.hole, mode === 'near' ? 21 : 7, 0.8); m.at(fall.date - 75 * L.UNIT); m.step(3);
  // (Stood a little aside, so that the way in and the stream have room.)
  m.at(ms(-2)); m.step(3); const from = ms(-2); const film = PK.writer(out, w, h, 4, FPS, ['-crf', '20']); const draws = [];
  for (let i = 0; i < FPS * SECONDS; i += 1) { for (const q of [0.5, 1]) { m.at(from + ((i - 1 + q) / FPS) * (1000 / O.LEN)); m.step(1); } const a = performance.now(); const px = m.draw(); draws.push(performance.now() - a); await film.frame(PK.rgb(px, O.floor)); }
  await film.end(); draws.sort((a, b) => a - b); console.log(`${mode}: ${out}, zoom ${m.c.root.cam.z.toFixed(1)}, picture ${draws[draws.length >> 1].toFixed(1)} ms in the middle, ${draws[Math.floor(draws.length * 0.95)].toFixed(1)} one in twenty; seen from moment -2 to ${L.momentOfFall(fall, m.c.rails.f, L.liveOf(m.c, fall)?.torn).toFixed(0)}`); process.exit(0); })();
