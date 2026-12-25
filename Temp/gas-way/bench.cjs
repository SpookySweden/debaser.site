// THE BENCH: a world at five depths, today's picture (the real engine, a giant of HOME rolled down to) beside the new one, 600 x 323 each, on near-black.
//   node Temp/gas-way/bench.cjs <out.png> <name> seed turn kind lat lon k p [ring]
// The four worlds of the sheets: a Jupiter 23 1 ammonia -9 2.4 · a cold one 5 .6 cold 12 .5 · a hot one 11 .2 hot 12 0 · one with a ring 7 .9 pale -22 -.8 (ring).
setTimeout(() => process.exit(3), 170_000).unref();
const K = require('./kit.cjs'), world = require('../gasgiants/world.cjs');
const DEPTHS = [['whole', 2.3], ['a third of the ball', 0.42], ["over a belt's edge", 0.075], ['over the towers', 0.0042], ['between them', -0.0014]];
const SEE = K.kit.of('seeing', 'looking.ts');
const seen = (w, state) => { SEE.seeThrough({ ...w.values, seen: 'natural' }); try { return world.picture(w, state); } finally { SEE.seeThrough(null); } };
(async () => {
  const [out, name, seed, turn, kind, lat, lon, k, p, ring] = process.argv.slice(2);
  const [W, H] = [600, 323], parts = [];
  const text = (s, x, y) => parts.push({ input: Buffer.from(`<svg width="600" height="20"><text x="2" y="14" font-family="DejaVu Sans Mono, monospace" font-size="13" fill="#bbb">${s}</text></svg>`), left: x, top: y });
  const w = world.open(W, H), state = world.follow(w, +k, +p);
  const away = () => state.visit.deck ?? 99;
  for (const [n, [what, height]] of DEPTHS.entries()) {
    while (away() > 1 + Math.max(0.0302, height) && world.notch(w, state));
    world.run(w, state, 120);
    const y = n * (H + 28) + 24, f = `${out}.o${n}.png`, g = `${out}.n${n}.png`;
    await K.png(seen(w, state), W, H, f);
    const s = K.still(W, H, { seed: +seed, turn: +turn, kind, lat: +lat, at: K.atLon(+lat, +lon), ...(ring ? { view: { ring: [1.45, 2.3] } } : {}) }, height);
    await K.png(s.px, W, H, g);
    text(`today: ${what}${height < 0.03 ? ' (its stop, nearer it does not go)' : ''}`, 0, y - 20); text(`new: ${name}, ${what}`, W + 12, y - 20);
    parts.push({ input: f, left: 0, top: y }, { input: g, left: W + 12, top: y });
  }
  await K.sharp({ create: { width: W * 2 + 12, height: DEPTHS.length * (H + 28), channels: 3, background: '#08080a' } }).composite(parts).png({ palette: true }).toFile(out);
  for (let n = 0; n < DEPTHS.length; n += 1) for (const c of ['o', 'n']) require('node:fs').unlinkSync(`${out}.${c}${n}.png`);
})();
