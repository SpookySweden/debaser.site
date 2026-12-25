/** A few stills of the way in, at their full size, new only: node Temp/near-ways/few.cjs <out.png> <case> <shares of the way to the world, by its logarithm, comma apart> [today]. 0: its system whole; 1: arrived. */
const { stand } = require('./kit.cjs'), path = require('node:path'), fs = require('node:fs'), { execFileSync } = require('node:child_process');
const [out, which, shares, today] = process.argv.slice(2), W = 600, H = 323;
const T = stand(which, { near: today !== 'today', w: W, h: H }), { g, who } = T;
(async () => {
  T.atSun(who.sun);
  const sun = T.K.at('starfieldplus/sun-now').sunHere(g, who.sun); console.log(which, 'sun', JSON.stringify({ state: sun?.state, light: sun?.light, age: sun?.age }));
  const list = []; let top = 0;
  const shoot = async (name) => { const b = Buffer.alloc(W * H * 3); for (let i = 0; i < T.pixels.length; i += 1) { const q = T.pixels[i]; b[i * 3] = q & 255; b[i * 3 + 1] = (q >>> 8) & 255; b[i * 3 + 2] = (q >>> 16) & 255; } const f = path.join(path.dirname(out), `few-${process.pid}-${list.length}.png`); await require('sharp')(b, { raw: { width: W, height: H, channels: 3 } }).png().toFile(f); list.push([f, name]); };
  for (const s of shares.split(',').map(Number)) {
    if (s > 0 && g.visit.planet < 0) { for (let n = 0; n < 60 && g.visit.planet < 0; n += 1) { const p = T.spot(who.sun, who.planet); if (p !== null && p.x > 3 && p.x < W - 3 && p.y > 3 && p.y < H - 3) { T.point(p); T.act('wheel-in'); } T.go(20, 4); } top = g.visit.zoom; if (g.visit.planet < 0) throw new Error('not taken up'); }
    while (g.visit.planet >= 0 && s > 0 && g.visit.zoom > top ** (1 - s) * 1.05) { T.act('wheel-in'); T.go(20, 4); }
    T.go(90, 3); await shoot(`${which} ${s}: ${g.visit.shown.toFixed(1)}`);
  }
  execFileSync(process.execPath, [path.join(__dirname, '..', 'NEAR-WAYS', 'sheet.cjs'), out, '2', '900', ...list.map(([f, n]) => `${f}=${n}`)]);
  for (const [f] of list) fs.rmSync(f);
})();
