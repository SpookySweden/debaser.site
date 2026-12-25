/** By the wheel from a system whole to a world, a still at every roll, and the way told: node Temp/true-worlds/ride.cjs <out folder> <case> <now | true> [size,trails] [world] [w x h, 600x323] */
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp'), { stand } = require('../near-ways/kit.cjs');
const [out, which, kind, parts = 'size,trails', world, size = '600x323'] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const T = stand(which, { w, h, worlds: kind === 'true' }), { g, who } = T; for (const p of ['size', 'trails']) T.W[p] = parts.includes(p);
const planet = world === undefined || world === '' ? who.planet : Number(world), words = []; fs.mkdirSync(out, { recursive: true });
const save = async (name, say) => { const b = Buffer.alloc(w * h * 3); for (let i = 0; i < T.pixels.length; i += 1) { const q = T.pixels[i]; b[i * 3] = q & 255; b[i * 3 + 1] = (q >>> 8) & 255; b[i * 3 + 2] = (q >>> 16) & 255; } const file = `${kind}-${which}-${name}.png`; await sharp(b, { raw: { width: w, height: h, channels: 3 } }).png().toFile(path.join(out, file)); words.push({ name, file, ...say }); };
(async () => {
  T.atSun(who.sun); T.go(60, 2);
  // (Its world may stand outside the picture, or before its sun: from farther out, or a little later.)
  for (let k = 0; k < 40; k += 1) { const p = T.spot(who.sun, planet), s = T.spot(who.sun, -1), wide = p !== null && p.x > 8 && p.x < w - 8 && p.y > 8 && p.y < h - 8; if (wide && Math.hypot(p.x - s.x, p.y - s.y) > 14 + g.sunR) break; if (!wide) { T.point(null); T.act('wheel-out'); } T.go(20, 10); }
  await save('00', {});
  let n = 0;
  for (; n < 45 && !(g.visit.planet === planet && g.visit.zoom < 1.02 * (g.visit.first ?? 1)); n += 1) {
    const p = T.spot(who.sun, planet), s = T.spot(who.sun, -1), clear = p !== null && s !== null && Math.hypot(p.x - s.x, p.y - s.y) >= 12 + g.sunR;
    if (g.visit.planet < 0) T.point(clear ? p : s); T.act('wheel-in'); T.go(24, 2);
    const d = T.away(who.sun, planet).d, q = T.spot(who.sun, planet);
    await save(String(n + 1).padStart(2, '0'), { d, r: q?.r, on: g.visit.planet, zoom: g.visit.zoom });
  }
  T.go(60, 2); await save('there', { d: T.away(who.sun, planet).d, r: T.spot(who.sun, planet)?.r });
  fs.writeFileSync(path.join(out, `${kind}-${which}.json`), JSON.stringify(words));
  console.log(which, kind, `${n} rolls; world`, planet, words.map((x) => `${x.name}:${x.on ?? ''}/${x.r?.toFixed(2) ?? '-'}`).join(' '));
})();
