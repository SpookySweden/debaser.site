// Makes public/land/: the prepared world's squares (the coarse ball first, then what one meets on the way down, by level) and what stands at the landing. node Temp/fly-the-land/pack.cjs   (needs Temp/round-ground/fall.cjs and things.cjs run once: the land and the things)
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), W = require('../round-ground/world.cjs'), P = require('../round-ground/pack.cjs'), T = require('../round-ground/things.cjs'), { need } = require('../round-ground/need.cjs'), { hour } = require('../round-ground/hour.cjs'), { all } = require('./eyes.cjs');
const OUT = path.join(W.ROOT, 'public/land');
/** What stands there, all round, as one who stands there could tell it. (Its bytes come sorted by place, each number's last byte first: here by place alone.) */
const things = (q) => { const th = P.packThings(T.read(), 1.7, q.yaw, 180), was = zlib.gunzipSync(th.body), rows = Buffer.alloc(was.length), n = th.n; for (let p = 0; p < 32; p += 1) was.copy(rows, ((p & ~3) + 3 - (p & 3)) * n, p * n, (p + 1) * n); const wet = th.head.water ? zlib.gunzipSync(Buffer.from(th.head.water.body, 'base64')) : Buffer.alloc(0); put('things.bin', { at: th.head.at, parts: th.head.parts, rows: n, water: th.head.water && { ...th.head.water, body: undefined } }, zlib.gzipSync(Buffer.concat([rows, wet]), { level: 9 })); return n; };
const put = (name, head, body) => { const h = Buffer.from(JSON.stringify(head)), n = Buffer.alloc(4); n.writeUInt32LE(h.length); const b = Buffer.concat([n, h, body]); fs.writeFileSync(path.join(OUT, name), b); console.log(name, (b.length / 1e6).toFixed(2), 'MB'); return b.length; };
if (process.argv.includes('--things')) { things(W.river()); process.exit(0); }
/** Where the page opens, and over which world. */
const placed = (q) => { const L = require('../world-ladder/lib.cjs').open(), got = L.bench.worldOf(L, 'temperate', 3), { id, kind, radius, air, spin, axis, starDistance } = got.body; return { at: q.at, height: q.height, yaw: q.yaw, sun: hour(q.at, { yaw: q.yaw, az: 330, high: 38 }).look.sun, world: { body: { id, kind, radius, air, spin, axis, starDistance }, sun: { heat: got.sun.heat }, seed: L.bench.UNIVERSE_SEED ?? +got.w.key.split(':')[0], age: got.w.age } }; };
/** A WORLD FROM AFAR: its small sheet, a file of its own that comes before all others (`--small`: this one alone; needs level 0 and its shares, which Temp/record-alive/pack.cjs makes). */
const small = (q, laid) => { const A = require('../world-afar/lib.cjs'), t = A.afar().smallSheet(A.faces()); return put('small.bin', { place: laid ?? placed(q) }, zlib.gzipSync(Buffer.from(t.buffer), { level: 9 })); };
if (process.argv.includes('--small')) { /* (the site's own place, as ball.bin has it: a clean copy lands some metres aside) */ const b = fs.readFileSync(path.join(OUT, 'ball.bin')); console.log(small(W.river(), JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0))).place), 'bytes'); process.exit(0); }
(async () => {
  const t0 = Date.now(), C = W.code(), q = W.river(), names = new Set(await need(C, all(C, q), { say: console.log })); fs.mkdirSync(OUT, { recursive: true });
  for (let f = 0; f < 6; f += 1) { names.add(`0/${f}/0/0`); for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) names.add(`1/${f}/${i}/${j}`); }
  await W.many([...names]); W.rest(); const of = (a, b) => [...names].filter((n) => +n[0] >= a && +n[0] <= b).sort();
  const place = placed(q); small(q, place);
  const first = P.pack(of(0, 2)); put('ball.bin', { place, heads: first.heads, more: ['far.bin', 'middle.bin', 'low.bin', 'near.bin'], things: 'things.bin' }, first.body);
  for (const [name, a, b] of [['far.bin', 3, 4], ['middle.bin', 5, 6], ['low.bin', 7, 7], ['near.bin', 8, 8]]) { const p = P.pack(of(a, b)); put(name, { heads: p.heads }, p.body); }
  const n = things(q);
  console.log([...names].length, 'squares,', n, 'things,', (fs.readdirSync(OUT).reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0) / 1e6).toFixed(1), 'MB in all,', Date.now() - t0, 'ms', JSON.stringify(place.world)); process.exit(0);
})();
