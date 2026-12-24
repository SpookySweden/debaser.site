/*
 * The hole's own drawing alone (`drawGrand`), several versions of `grand.ts` in turn, on what the sky hands it at the laptop's four views, 384 x 216.
 *   node Temp/hot-disc-2/bench.cjs [file ...]     main and HOT DISC always; then each file; then the code as it stands.   --rounds 60   --share 1
 * Also says whether each draws HOT DISC's picture, cell for cell.
 */
const K = require('../hot-disc/kit.cjs');
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : Number(process.argv[i + 1]); };
const [W, H, ROUNDS, SHARE] = [384, 216, arg('--rounds', 60), arg('--share', 1)];
const files = process.argv.slice(2).filter((f) => /\.(ts|txt)$/.test(f));
const VERSIONS = [['main', K.BEFORE], ['hot', K.read(__dirname + '/../hot-disc/grand-hot.ts.txt')], ...files.map((f) => [f.split('/').pop(), K.read(f)]), ['now', K.read(K.ROOT + '/app/lib/backdrops/starfieldplus/grand.ts')]];
const VIEWS = [['close', 0.2], ['its disc', 0.5], ['arrived', 1], ['from far', 2.4]];
const p = K.into(K.load(K.BEFORE), { dot: 11506, w: W, h: H });
p.grand.CARE.on = false;
K.toHeart(p);
const real = p.grand.drawGrand;
const heart = p.sky.visit.heart, at = [heart.x, heart.y, heart.z, p.grand.grandRadius(heart.r)];
const views = VIEWS.map(([name, zoom]) => {
  const looks = [];
  p.grand.drawGrand = (px, w, h, look, ink) => { looks.push({ ...look, share: SHARE, camera: { ...look.camera } }); return real(px, w, h, look, ink); };
  K.stand(p, zoom);
  for (let k = 0; k < 7; k += 1) { p.sky.visit.yaw += 0.002; p.skip(1); p.draw(); }
  return { name, looks };
});
const mods = VERSIONS.map(([name, text]) => { const G = K.load(text)('starfieldplus/grand.ts'); G.setArms([0.4, 2.3, 4.4]); return { name, G }; });
const px = new Uint32Array(W * H);
const paint = (m, look) => { px.fill(0xff112233); m.G.setGrand(look.camera, ...at, W, H); const a = performance.now(); m.G.drawGrand(px, W, H, m.name === 'main' ? look : m.name.startsWith('grand') || m.name === 'hot' ? { ...look, page: p.env.ground, seed: undefined } : { ...look, page: p.env.ground, seed: 13968681, big: 1 }); return performance.now() - a; };
const mid = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)];
for (const { name, looks } of views) {
  const took = mods.map(() => []);
  const same = mods.map(() => true);
  looks.forEach((look) => { let hot = null; mods.forEach((m, k) => { paint(m, look); if (m.name === 'hot') hot = px.slice(); if (hot && px.some((c, i) => c !== hot[i])) same[k] = false; }); });
  for (let r = -15; r < ROUNDS; r += 1) for (let k = 0; k < mods.length; k += 1) { const n = (k + r + 99 * mods.length) % mods.length; const t = paint(mods[n], looks[(r + 16) % looks.length]); if (r >= 0) took[n].push(t); }
  console.log(name.padEnd(9), mods.map((m, k) => `${m.name} ${mid(took[k]).toFixed(2)}/${mid(took[k], 0.95).toFixed(2)} ${(100 * (mid(took[k]) / mid(took[0]) - 1)).toFixed(0)}%${k > 1 && !same[k] ? ' OTHER PICTURE' : ''}`).join('  |  '));
}
