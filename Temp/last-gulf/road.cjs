/*
 * THE LAST GULF, the road in: OMEGA's real code in plain node (`Temp/hole-far/kit.cjs`), from the nearest sun of a galaxy towards its hole.
 *   node Temp/last-gulf/road.cjs <out.png> [--kind spiral] [--nth 3] [--rolls 6,17,25,32,41,49,59,72] [--ground black] [--off] [--big 2] [--wide 384] [--high 216] [--sun 0] [--middle]
 * Says for each roll: how far off, ms a picture (middle of 15), cells lit, and what of the gulf was drawn. `require` it for `begin` and `roll`.
 */
const K = require('../hole-far/kit.cjs');
const real = process.hrtime.bigint;
const ms = (f) => { const t = real(); f(); return Number(real() - t) / 1e6; };
/** Beside sun `sun` (the nearest: 0) of a galaxy, the pointer on its hole. */
function begin({ on = true, kind = 'spiral', nth = 3, hour = 20, ground = 'black', w = 384, h = 216, sun = 0, plant = null, values = {}, middle = false, suns = null } = {}) {
  const L = K.open({ on: true, plant });
  const G = L.of('starfieldplus/last-gulf');
  G.LAST_GULF.on = on;
  L.of('starfieldplus/last-gulf-help').GULF_NOW.on = true;
  const p = K.into(L, { kind, nth, hour, ground, w, h, values, suns });
  K.stand(p, K.nearest(p)[sun].k, { aside: middle ? 0 : 0.3, rise: middle ? 0 : 0.1 });
  aim(p); p.step(2);
  p.G = G; p.seen = L.of('starfieldplus/last-gulf-draw').GULF_SEEN; p.ly = () => p.off() * 23;
  return p;
}
const roll = (p, steps = 3, way = 'in') => { aim(p); p.act(`wheel-${way}`); p.step(steps); };
/** (The view turns slowly by itself: the pointer is put back on the hole before a roll, as a hand would.) */
function aim(p) { const c = K.heartCell(p); p.env.pointer = { x: Math.round(c.x), y: Math.round(c.y), down: false }; }
module.exports = { K, ms, begin, roll };
if (require.main === module) {
  const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, has = (n) => process.argv.includes(`--${n}`);
  const want = opt('rolls', '6,17,25,32,41,49,59,72').split(',').map(Number), pics = [];
  const p = begin({ on: !has('off'), kind: opt('kind', 'spiral'), nth: +opt('nth', 3), ground: opt('ground', 'black'), w: +opt('wide', 384), h: +opt('high', 216), sun: +opt('sun', 0), middle: has('middle') });
  for (let r = 1; r <= Math.max(...want); r += 1) {
    roll(p); if (!want.includes(r)) continue;
    p.step(12); const took = []; for (let n = 0; n < 15; n += 1) took.push(ms(p.draw)); took.sort((a, b) => a - b);
    let lit = 0; for (const c of p.px) if (c !== 0) lit += 1;
    const { crowd, sheet, last, trail, much } = p.seen;
    console.log(`roll ${r}: ${p.ly().toPrecision(3)} ly, ${took[7].toFixed(1)} ms, lit ${lit}${p.seen.on ? `, crowd ${crowd} sheet ${sheet} last ${last} trail ${trail} cold ${much.cold.toFixed(2)} small ${much.small.toFixed(2)} gold ${much.gold.toFixed(2)}` : ''}`);
    pics.push(p.px.slice());
  }
  K.png(process.argv[2], p, pics, +opt('big', 2), 4);
}
