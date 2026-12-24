/* TRUE SIZES 2: a flight to a world, a line every few pictures: how far, how big, how fast it grew, where the sun and the ruler are; pictures on the way as a strip. node flight.cjs <switches> <out.png> [click|roll] [nth] */
const B = require('./bench.cjs'), { framed } = require('./system.cjs');
const [on = 'trails,bodies', out, how = 'click', nth = '3', sys = '5'] = process.argv.slice(2);
const p = B.start(B.ROOT, { on: on === '-' ? [] : on.split(',') }).open(24), k = framed(p, { nth: Number(sys), open: 0.55, zoom: 0.95 }), g = p.sky, no = Number(nth);
B.settle(p, 50);
const V = p.L.of('starfieldplus/whereabouts.ts'), U = p.L.of('starfieldplus/universe.ts'), O = p.L.of('cyclical/dive.ts'), at = { x: 0, y: 0, z: 0 };
const ruler = () => O.omegaEngine.meters(p.st, p.v, p.env).find((m) => m.id === 'ruler-ly')?.value * 63241;
if (how === 'click') p.P.goTo(g, k, p.gv(), no);
else { p.env.pointer = { x: g.pickX[no], y: g.pickY[no], down: false }; p.act('wheel-in'); }
let was = null, worst = [0, 0, 0], frames = 0; const shots = [];
for (let f = 0; f < 700; f += 1) {
  p.skip(1); p.draw();
  const w = V.planetPlace(g, k, no, at), c = g.camera, s = g.systems[k], d = Math.hypot(w.x - c.x, w.y - c.y, w.z - c.z), sun = Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z), r = ruler();
  if (was !== null) { worst = [Math.max(worst[0], was[0] / d), Math.max(worst[1], was[1] / sun), Math.max(worst[2], Math.abs(Math.log(r / was[2])))]; }
  if (g.visit?.planet === no && g.visit.arrive >= 1 && frames === 0) frames = f;
  if (f % 15 === 0 && (frames === 0 || f < frames + 30)) { console.log(f, 'arrive', g.visit.arrive.toFixed(2), 'd', d.toPrecision(3), 'r cells', (g.pickR[no]).toFixed(2), 'at', g.pickX[no]?.toFixed(0), g.pickY[no]?.toFixed(0), 'sun', sun.toPrecision(3), 'sun cells', g.sunR.toFixed(2), 'ruler AU', r.toPrecision(3)); }
  if (out && f % 12 === 0 && shots.length < 24) shots.push(B.shown(p));
  was = [d, sun, r];
}
console.log(`arrived in ${(frames / 60).toFixed(1)} s; the most nearer in a picture: the world ${worst[0].toFixed(3)}, the sun ${worst[1].toFixed(3)}; the ruler ${Math.exp(worst[2]).toFixed(3)}`);
if (out) { const sharp = require('sharp'); const [w, h] = [B.W * 2, B.H * 2]; sharp({ create: { width: w * 4 + 12, height: (h + 4) * 6, channels: 3, background: '#fff' } }).composite(shots.map((s, i) => ({ input: B.rgb(s, 2), raw: { width: w, height: h, channels: 3 }, left: (i % 4) * (w + 4), top: Math.floor(i / 4) * (h + 4) }))).png().toFile(out).then(() => process.exit(0)); }
