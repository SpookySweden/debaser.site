/** The disc of dust, a still at every roll from the system whole into the dust, on to its world, and out again: node Temp/near-ways/plate.cjs <out folder> <case> [another tree] (WORLDS=1: true worlds on). Told: how far off in the dust's own reach, the light. */
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp'), { stand } = require('./kit.cjs');
const [out, which, root] = process.argv.slice(2), w = 600, h = 323, T = stand(which, { w, h, root, fixed: true }), { g, who } = T, told = T.K.at('starfieldplus/system-dust').DUST_TOLD, words = [];
fs.mkdirSync(out, { recursive: true });
const save = async (name) => { const b = Buffer.alloc(w * h * 3); let light = 0; for (let i = 0; i < T.pixels.length; i += 1) { const q = T.pixels[i]; b[i * 3] = q & 255; b[i * 3 + 1] = (q >>> 8) & 255; b[i * 3 + 2] = (q >>> 16) & 255; light += Math.max(b[i * 3], b[i * 3 + 1], b[i * 3 + 2]); } await sharp(b, { raw: { width: w, height: h, channels: 3 } }).png().toFile(path.join(out, `${which}-${name}.png`)); const s = T.spot(who.sun, who.planet); words.push(`${name}=${name} away ${(told.away / told.far).toFixed(2)} height ${(told.high / told.away).toFixed(2)} r ${s?.r.toFixed(2) ?? '-'}`); console.log(words[words.length - 1].split('=')[1], 'light', (light / T.pixels.length).toFixed(2), 'on', g.visit.planet); };
(async () => {
  T.atSun(who.sun); T.go(60, 2);
  for (let n = 0; n < 3; n += 1) { T.act('wheel-out'); T.go(24, 2); }
  await save('in00');
  let n = 0;
  for (; n < 34 && !(g.visit.planet === who.planet && g.visit.zoom < 1.05 * (g.visit.first ?? 1)); n += 1) { const p = T.spot(who.sun, who.planet), s = T.spot(who.sun, -1), clear = p !== null && s !== null && p.x > 3 && p.x < w - 3 && p.y > 3 && p.y < h - 3 && Math.hypot(p.x - s.x, p.y - s.y) >= 13 + g.sunR; if (g.visit.planet < 0) T.point(clear ? p : s); T.act('wheel-in'); T.go(24, 2); await save(`in${String(n + 1).padStart(2, '0')}`); }
  for (let k = 0; k < n + 4; k += 1) { T.act('wheel-out'); T.go(24, 2); await save(`out${String(k + 1).padStart(2, '0')}`); }
  fs.writeFileSync(path.join(out, `${which}.json`), JSON.stringify(words));
})();
