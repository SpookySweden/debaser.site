// DELTAS (docs/lanes/deltas/): what its bench and its check share: the site's own code by LAND BY RAIN's loader, worlds with their mouths, and the pieces a mouth needs.
const path = require('node:path'); const lib = require('../land-by-rain/lib.cjs');
const load = ({ plants = [], seas = false } = {}) => { const L = lib.load({ plants }); const at = (n) => L.of(path.join(lib.GROWN, `${n}.ts`)); L.D = at('deltas'); L.M = at('deltas-make'); L.G = at('ground'); L.S = at('seas'); L.P = L.of(path.join(lib.TERRAIN, 'planet.ts')); L.D.GROWN.deltas = true; L.S.GROWN.seas = seas; L.switch.GROWN.rain = true; return L; };
/** A world with its coarse land (its fans not made yet). */
const world = (L, kind, nth) => { const w = lib.worldOf(L, kind, nth); const land = L.pieces.makeLand(w); land.world = L.pieces.whole(L.pieces.worldSteps(w)); L.T.landUnder.read = (v, x, y, z, wide) => v === w && L.G.groundAt(land, x, y, z, wide); return { w, land, many: (land.world.mouths?.length ?? 0) / L.M.EACH }; };
/** One mouth made and put on its world (null: none stands there). */
const make = (L, { w, land }, k) => { const fan = L.pieces.whole(L.M.fanSteps(land, k)); if (fan !== null) w.deltas.fans.push(fan); return fan; };
/** The place at (x, y) of a delta's square. */
const spot = (L, fan, x, y) => { const u = (x + 0.5) / L.D.PER_RADIAN - L.D.HALF, v = (y + 0.5) / L.D.PER_RADIAN - L.D.HALF; const p = [0, 1, 2].map((m) => fan.at[m] + u * fan.at[3 + m] + v * fan.at[6 + m]); const l = Math.hypot(...p); return p.map((c) => c / l); };
module.exports = { ...lib, load, world, make, spot };
