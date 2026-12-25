// A CHOSEN WORLD MADE READY FOR THE BENCH: its whole ball told once (sums, great rivers), and its landing stood on with the trees the record grows there. Whoever wants the bench of it calls `bench(n, minutes)` first, before anything else of the bench is read: the bench learns its world by ROUND_WORLD.
const fs = require('node:fs'), path = require('node:path'); process.env.LAND_HANDS ??= '2';
async function bench(n, minutes, { say = console.log } = {}) {
  const name = `real:${minutes}-${n}`, t = Date.now(), at = () => `${((Date.now() - t) / 1000).toFixed(0)} s`; if (process.env.ROUND_WORLD && process.env.ROUND_WORLD !== name) throw new Error(`this process is ${process.env.ROUND_WORLD}'s`); process.env.ROUND_WORLD = name;
  const { chosen } = require('./choose.cjs'), c = await chosen(n, minutes), below = require('../record-alive/below.cjs'); await below.ready(name); say(`${name} ${c.kind}: its ball told`, at());
  const W = require('../round-ground/world.cjs'), file = path.join(W.KEPT, 'river.json');
  if (!fs.existsSync(file)) { const Q = require('./land.cjs'), l = Q.lib(), { land } = Q.begin(c.made); W.start(); land.wood = (x, y, z) => W.RECORD.woodAt(x, y, z); const b = Q.stand(l, land, c.land.river, c.land.water) ?? c.land; /* (none better with its trees: where it was chosen) */ say(`its bank: skyline ${b.top.toFixed(1)}, ${(b.height - b.level).toFixed(1)} m over a river ${(2 * b.half).toFixed(0)} m wide, ${(1000 * 6371 * Math.acos(Math.min(1, Q.dot(b.at, c.land.at)))).toFixed(0)} m from where it was chosen`, at()); fs.writeFileSync(file, JSON.stringify(b)); }
  return { c, W, q: JSON.parse(fs.readFileSync(file)), name };
}
/** The galaxy a choice is of, by its patch, and its world there. */
function skyOf(c, detail = 'high') { const K = require('./sky.cjs'), g = K.galaxyAt(c.n, c.patch, detail), w = K.worldsOf(g).find((v) => v.system === c.system && v.planet === c.planet); return { K, g, w }; }
/** Its sun over a place `t` seconds into its universe: height in degrees, and the way (degrees from north by east). */
function sunOver(K, g, w, q, t) { const { frameAt } = require('./land.cjs'), s = K.sunAt(g, w, t), [e, n] = frameAt(q), d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return { high: (Math.asin(Math.max(-1, Math.min(1, d(s, q)))) * 180) / Math.PI, az: (Math.atan2(d(s, e), d(s, n)) * 180) / Math.PI, sun: s }; }
/** The first moment, once its sun shines, when that stands so many degrees over the landing and to one side of the view, so that its form is lit. */
function moment(K, g, w, q, minutes, high = 28) { const [a, b] = w.day.map((f) => f * minutes * 60); let best = null; for (let t = a + 2; t < b; t += 0.5) { const s = sunOver(K, g, w, q.at, t), way = 90 - (q.yaw * 180) / Math.PI, off = Math.abs(((s.az - way + 540) % 360) - 180), worse = Math.abs(s.high - high) + Math.max(0, 50 - off) * 0.4 + Math.max(0, off - 140) * 0.2 + ((t - a) / (b - a)) * 2; if (best === null || worse < best.worse) best = { t, ...s, off, worse }; } return best; }
module.exports = { bench, skyOf, sunOver, moment };
