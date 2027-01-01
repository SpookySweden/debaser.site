// The lane's own files and the bench's land, for the scripts beside this one.
const path = require('node:path'), W = require('../round-ground/world.cjs'), { makeLoader, TERRAIN } = require('../terrain-bake2/loader.cjs'), LOAD = makeLoader(), of = (n) => LOAD(path.join(TERRAIN, 'round', `${n}.ts`)), { frame, names } = require('./where.cjs');
const LAKE = of('lake'), RAISE = of('raise'), C = W.code(), q = W.river(), F = frame(q.at), raw = (l, f, i, j) => W.read(C.nameOf(l, f, i, j));
/** The river below and above a place: its nearest stretch of so much land, followed at a level. */
function river(G, x, y, { level = 7, half = 1500, least = 2e7, below = 1400, reach = 12 } = {}) { const all = LAKE.stretches(G, level, x, y, half, least); let best = null, by = 1e9; for (const s of all) { const d = Math.hypot((s[0] + s[2]) / 2 - x, (s[1] + s[3]) / 2 - y); if (d < by) { by = d; best = s; } } return { all, best, down: LAKE.follow(all, best, true, below, reach), up: LAKE.follow(all, best, false, below, reach) }; }
module.exports = { W, C, q, F, LAKE, RAISE, raw, river, names, frame, of };
