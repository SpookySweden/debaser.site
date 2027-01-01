// ONE LIVING PLACE: which valleys there are. node Temp/living/scan.cjs temperate:3 ...   Each world's lean, and its pieces of level 5 that have a winter, a dry time and hills.
const path = require('node:path'), X = require('../metre/lib.cjs'), L = X.open(), T = path.join(X.ROOT ?? path.join(__dirname, '..', '..'), 'app/lib/backdrops/starfieldplus/terrain'), sky = L.get(path.join(T, 'grown', 'rough.ts'));
for (const name of process.argv.slice(2)) {
  const t = Date.now(), W = X.world(L, name), w = W.w, lean = (w.axis * 180) / Math.PI, out = [], P = [0, 0, 0], high = (f, a, b) => { L.TL.facePoint(f, a, b, P); L.ground.groundAt(W.land, ...P, L.ball.SIZE[2]); return L.TL.UNDER[0] * L.DEEP.METRES; };
  for (let f = 0; f < 6; f += 1) for (let J = 0; J < 48; J += 1) for (let I = 0; I < 48; I += 1) {
    const i = Math.floor(((I + 0.5) / 48) * 1024), j = Math.floor(((J + 0.5) / 48) * 1024), a = ((i + 0.5) / 1024) * 2 - 1, b = ((j + 0.5) / 1024) * 2 - 1, h = high(f, a, b); if (h < 40) continue;
    L.TL.facePoint(f, a, b, P); sky.skyAt(w, ...P); const heat = sky.SKY[0], mm = sky.SKY[1] * 2000, lat = (Math.asin(P[1]) * 180) / Math.PI, s = 0.0009, hs = [[s, 0], [-s, 0], [0, s], [0, -s], [s, s], [-s, -s]].map(([u, v]) => high(f, a + u, b + v)).concat(h), rise = Math.max(...hs) - Math.min(...hs), here = heat - (6.5 * h) / 1000;
    const swing = (16 * Math.abs(Math.sin(lat * Math.PI / 180)) * Math.sin(Math.abs(w.axis))) / 0.398; out.push({ at: `5/${f}/${i}/${j}`, lat: +lat.toFixed(0), heat: +here.toFixed(1), swing: +swing.toFixed(1), mm: Math.round(mm), h: Math.round(h), rise: Math.round(rise) });
  }
  const good = out.filter((o) => Math.min(...[o]) !== 0 && Math.abs(lean) > 17 && Math.abs(lean) < 32 && o.heat - o.swing < 3 && o.heat + o.swing > 16 && o.mm > 400 && o.mm < 850 && o.rise > 40 && Math.abs(o.lat) < 56 && !/^5\/[23]/.test(o.at)).sort((p, q) => q.rise - p.rise);
  console.log(`WORLD ${name} lean ${lean.toFixed(1)} land ${out.length} of 13824 good ${good.length} mm ${[0.1, 0.5, 0.9].map((q) => out.map((o) => o.mm).sort((p, r) => p - r)[Math.floor(q * out.length)]).join('/')} heat ${[0.1, 0.5, 0.9].map((q) => out.map((o) => o.heat).sort((p, r) => p - r)[Math.floor(q * out.length)]).join('/')} ${((Date.now() - t) / 1000).toFixed(0)} s`);
  for (const o of good.filter((_, k) => k % Math.max(1, Math.floor(good.length / 12)) === 0).slice(0, 12)) console.log('  ', JSON.stringify(o));
}
