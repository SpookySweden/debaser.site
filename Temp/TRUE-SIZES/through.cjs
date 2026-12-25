/* TRUE SIZES 3: down through the deck by the wheel, from over it to its floor: how high, how pale (the middle picture's mean light), a strip of pictures. node through.cjs <switches> <out.png> [round] [nth] */
const B = require('./bench.cjs'), { over } = require('./low.cjs'), sharp = require('sharp');
const [on, out, round = '0.82', nth = '4'] = process.argv.slice(2), p = B.start(B.ROOT, { on: on === '-' ? [] : on.split(',') }).open(24), it = over(p, { nth: Number(nth), round: Number(round) });
it.to(0.009, Number(round), 0, 0.75); for (let k = 0; k < 30; k += 1) { p.skip(1); p.draw(); }
const shots = []; let f = 0;
for (let n = 0; n < 14; n += 1) { p.act('wheel-in'); for (let k = 0; k < 12; k += 1) { p.skip(1); p.draw(); f += 1; if (f % 7 === 0 && shots.length < 24) { let m = 0; const px = B.shown(p); for (const c of px) m += (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255); shots.push([p.P.terrainAway(p.sky) - 1, px, m / px.length / 3]); } } }
console.log(shots.map(([h, , m]) => `${h.toFixed(5)}:${m.toFixed(0)}`).join(' '));
const [w, h] = [B.W * 1, B.H * 1];
sharp({ create: { width: w * 4 + 12, height: (h + 4) * 6, channels: 3, background: '#fff' } }).composite(shots.map(([, s], i) => ({ input: B.rgb(s, 1), raw: { width: w, height: h, channels: 3 }, left: (i % 4) * (w + 4), top: Math.floor(i / 4) * (h + 4) }))).png().toFile(out).then(() => process.exit(0));
