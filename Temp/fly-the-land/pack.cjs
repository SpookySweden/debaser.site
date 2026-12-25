// Makes public/land/: the prepared world's squares (the coarse ball first, then what one meets on the way down, by level) and what stands at the landing. node Temp/fly-the-land/pack.cjs   (needs Temp/round-ground/fall.cjs and things.cjs run once: the land and the things)
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), W = require('../round-ground/world.cjs'), P = require('../round-ground/pack.cjs'), T = require('../round-ground/things.cjs'), { need } = require('../round-ground/need.cjs'), { hour } = require('../round-ground/hour.cjs'), { all } = require('./eyes.cjs');
const OUT = path.join(W.ROOT, 'public/land');
/** What stands there, all round, as one who stands there could tell it. (Its bytes come sorted by place, each number's last byte first: here by place alone.) */
const things = (q) => { const th = P.packThings(T.read(), 1.7, q.yaw, 180), was = zlib.gunzipSync(th.body), rows = Buffer.alloc(was.length), n = th.n; for (let p = 0; p < 32; p += 1) was.copy(rows, ((p & ~3) + 3 - (p & 3)) * n, p * n, (p + 1) * n); const wet = th.head.water ? zlib.gunzipSync(Buffer.from(th.head.water.body, 'base64')) : Buffer.alloc(0); put('things.bin', { at: th.head.at, parts: th.head.parts, rows: n, water: th.head.water && { ...th.head.water, body: undefined } }, zlib.gzipSync(Buffer.concat([rows, wet]), { level: 9 })); return n; };
const put = (name, head, body) => { const h = Buffer.from(JSON.stringify(head)), n = Buffer.alloc(4); n.writeUInt32LE(h.length); const b = Buffer.concat([n, h, body]); fs.writeFileSync(path.join(OUT, name), b); console.log(name, (b.length / 1e6).toFixed(2), 'MB'); return b.length; };
if (process.argv.includes('--things')) { things(W.river()); process.exit(0); }
if (process.argv.includes('--maps')) { const b = fs.readFileSync(path.join(OUT, 'far.bin')), c = fs.readFileSync(path.join(OUT, 'ball.bin')), h = (x) => JSON.parse(x.subarray(4, 4 + x.readUInt32LE(0))).heads.map((v) => v[0]); setImmediate(() => { maps([...h(c), ...h(b)].filter((n) => +n[0] > 1)); process.exit(0); }); return; }
/**
 * What the map is drawn from, beside the heights: for levels 2 and 3 each sample's ink and its rivers (from and to in 32nds of a sample, the land they drain in sixths of a doubling), for levels 2 to 4 how wide the cuts of the packed lines are (half metres). Numbers lie by place, one kind after another. (Levels 0 and 1 have theirs in paper.bin, `Temp/record-alive/pack.cjs`.)
 */
function maps(names) {
  void W.RECORD.S; const code = W.code(), courses = require('../ball-map/courses.cjs'), heads = [], inks = [], P = Array.from({ length: 9 }, () => []), cuts = [[], []];
  for (const name of names) { const l = +name[0], S = W.read(name), step = (2 / 4 ** l) * 6371000 / 128; let ways = 0, cut = 0;
    if (l < 4) { const c = courses.coursesOf(W, name, S.lines); inks.push(Buffer.from(code.paperOf(W.RECORD.seen(name), S.h, c, step))); for (let k = 0; k < c.length; k += 5) { if (Math.sqrt(c[k + 4]) < step * 2) continue; const [x, y] = [0, 1].map((q) => Math.round((c[k + q] + 64) * 32)), [u, v] = [2, 3].map((q) => Math.round((c[k + q] + 64) * 32)), a = u - x + 32768, b = v - y + 32768; [x & 255, x >> 8, y & 255, y >> 8, a & 255, a >> 8, b & 255, b >> 8, Math.round(Math.log2(c[k + 4]) * 6)].forEach((q, m) => P[m].push(q)); ways += 1; } }
    const f = W.RECORD.cutsOf(name); if (fs.existsSync(f)) { const b = fs.readFileSync(f), a = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); for (let k = 0; k < S.lines.length; k += 6) if (Math.sqrt(S.lines[k + 5]) / step >= 6) { /* (pack.cjs keeps the same lines) */ const w = Math.min(65535, Math.round(a[k / 6] * 2)); cuts[0].push(w & 255); cuts[1].push(w >> 8); cut += 1; } }
    heads.push([name, ways, cut]); }
  put('maps.bin', { heads }, zlib.gzipSync(Buffer.concat([...inks, ...P.map((v) => Buffer.from(v)), ...cuts.map((v) => Buffer.from(v))]), { level: 9 }));
}
(async () => {
  await require('../land-record/ball.cjs').ready(W); await require('../ball-map/courses.cjs').ready(W);
  const t0 = Date.now(), C = W.code(), q = W.river(), names = new Set(await need(C, all(C, q), { say: console.log })); fs.mkdirSync(OUT, { recursive: true });
  for (let f = 0; f < 6; f += 1) { names.add(`0/${f}/0/0`); for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) names.add(`1/${f}/${i}/${j}`); }
  await W.many([...names]); W.rest(); const of = (a, b) => [...names].filter((n) => +n[0] >= a && +n[0] <= b).sort();
  const L = require('../world-ladder/lib.cjs').open(), got = L.bench.worldOf(L, 'temperate', 3), { id, kind, radius, air, spin, axis, starDistance } = got.body;
  const place = { at: q.at, height: q.height, yaw: q.yaw, sun: hour(q.at, { yaw: q.yaw, az: 330, high: 38 }).look.sun, world: { body: { id, kind, radius, air, spin, axis, starDistance }, sun: { heat: got.sun.heat }, seed: L.bench.UNIVERSE_SEED ?? +got.w.key.split(':')[0], age: got.w.age } };
  const first = P.pack(of(0, 2)); maps(of(2, 4)); put('ball.bin', { place, heads: first.heads, more: ['far.bin', 'middle.bin', 'low.bin', 'near.bin'], things: 'things.bin' }, first.body);
  for (const [name, a, b] of [['far.bin', 3, 4], ['middle.bin', 5, 6], ['low.bin', 7, 7], ['near.bin', 8, 8]]) { const p = P.pack(of(a, b)); put(name, { heads: p.heads }, p.body); }
  const n = things(q);
  console.log([...names].length, 'squares,', n, 'things,', (fs.readdirSync(OUT).reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0) / 1e6).toFixed(1), 'MB in all,', Date.now() - t0, 'ms', JSON.stringify(place.world)); process.exit(0);
})();
