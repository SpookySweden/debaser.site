/**
 * The band and the heart as they are judged: a still of each of five places by the real engine, how long the band takes there, and its sky's own numbers. node Temp/near-ways/band-view.cjs <folder> <case> [tag, new] [places, by commas] (SUN: another sun of that galaxy's)
 * Places: far out in the gulf, near in it, the system whole, half way to a world, beside a world with the galaxy's heart behind it.
 */
const { stand } = require('./kit.cjs'), path = require('node:path'), fs = require('node:fs');
const [out, which, tag = 'new', only] = process.argv.slice(2), W = 600, H = 323;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const T = stand(which, { w: W, h: H }), { g, who } = T; if (process.env.SUN) who.sun = Number(process.env.SUN);
  const B = T.K.at('starfieldplus/sky-band'), Fa = T.K.at('starfieldplus/faraway').farNow, told = [];
  const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
  const time = { bandInto: [], bandGrains: [], heartInto: [], heartSuns: [] };
  for (const name of Object.keys(time)) { const real = B[name]; Object.defineProperty(B, name, { value: (...a) => { const t = process.hrtime.bigint(); real(...a); time[name].push(Number(process.hrtime.bigint() - t) / 1e6); } }); }
  const save = async (name) => {
    for (const l of Object.values(time)) l.length = 0; T.go(30, 1);
    const b = Buffer.alloc(W * H * 3); let lit = 0, sum = 0; T.pixels.forEach((q, i) => { b[i * 3] = q & 255; b[i * 3 + 1] = (q >>> 8) & 255; b[i * 3 + 2] = (q >>> 16) & 255; const m = Math.max(b[i * 3], b[i * 3 + 1], b[i * 3 + 2]); if (m > 0) lit += 1; sum += m; });
    const f = path.join(out, `${which}-${name}-${tag}.png`); await require('sharp')(b, { raw: { width: W, height: H, channels: 3 } }).png().toFile(f);
    told.push(`${name}: along ${Fa.along.toFixed(2)}, lit ${((100 * lit) / (W * H)).toFixed(1)}%, light ${(sum / (W * H)).toFixed(1)}; ms ${Object.entries(time).map(([n, l]) => `${n} ${(l.length ? mid(l) : 0).toFixed(2)}`).join(' ')}`);
  };
  const want = (n) => only === undefined || only.split(',').includes(n);
  const s = g.systems[who.sun], home = Math.atan2(-s.x, -s.z);
  T.atSun(who.sun); T.point(null);
  for (const [name, zoom, pitch] of [['1-far', 300, -0.12], ['2-near', 20, -0.12], ['2b-side', 20, -0.05], ['3-whole', 1, -0.35]]) if (want(name)) { Object.assign(g.visit, { zoom, shown: zoom, yaw: home + (name === '2b-side' ? 1.3 : 0.45), pitch }); T.go(200, 4); await save(name); }
  if (want('4-half') || want('5-world')) {
    T.St.goTo(g, who.sun, T.gv(), who.planet); for (let q = 0; q < 900 && g.visit.arrive < 1; q += 20) T.go(20, 10);
    const near = g.visit.zoom;
    for (const [name, by] of [['4-half', 30], ['5-world', 2.2]]) if (want(name)) { Object.assign(g.visit, { zoom: near * by, shown: near * by }); for (let k = 0; k < 40; k += 1) { Object.assign(g.visit, { yaw: home + (name === '4-half' ? 0.9 : 0.3), pitch: -0.08 }); T.go(5, 5); } await save(name); }
  }
  console.log(`${which} ${tag}\n${told.join('\n')}`);
})();
