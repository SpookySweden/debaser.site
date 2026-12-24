/*
 * How long a picture takes, today and new in turn in ONE run, 384 x 216, two minutes at the most; everything it needs is in this folder.
 *   node Temp/hole-far/laptop.cjs
 * The places: beside the nearest sun looking in; on the way; at the heart; the whole galaxy. ms: middle / one in twenty / worst.
 */
const K = require('./kit.cjs');
const real = process.hrtime.bigint;
const ms = (f) => { const t = real(); f(); return Number(real() - t) / 1e6; };
const make = (on) => {
  const L = K.open({ on });
  const p = K.into(L, { nth: 3, hour: 20 });
  L.of('starfieldplus/grand').CARE.on = false; // (All of its detail always: nothing shed, on either side.)
  return { on, L, p, k: K.nearest(p)[0].k };
};
const both = [make(false), make(true)];
const at = {
  'the nearest sun, looking in': ({ p, k }) => K.stand(p, k, { aside: 0.2 }),
  'half the way in': ({ p, L, k, on }) => { K.stand(p, k, { aside: 0.2 }); L.of('starfieldplus/sim').goToHeart(p.sky, k, p.gv()); p.step(700); const v = p.sky.visit; v.zoom = v.shown = on ? 7e3 : 1.5; for (let n = 0; n < 60; n += 1) { p.step(); p.draw(); } },
  'at the heart': ({ p }) => { const v = p.sky.visit; v.zoom = v.shown = 1; for (let n = 0; n < 60; n += 1) { p.step(); p.draw(); } },
  'the galaxy, half out': ({ p, L, k }) => { K.stand(p, k); const S = L.of('starfieldplus/sim'), v = p.sky.visit; v.zoom = v.shown = S.zoomMost(p.sky, v, p.gv()) ** 0.8; for (let n = 0; n < 60; n += 1) { p.step(); p.draw(); } },
};
for (const [name, go] of Object.entries(at)) {
  both.forEach(go);
  const took = [[], []];
  for (let round = 0; round < 260; round += 1) for (const n of round % 2 ? [1, 0] : [0, 1]) { const { p } = both[n]; const t = ms(() => { p.step(); p.draw(); }); if (round >= 60) took[n].push(t); }
  const say = took.map((l) => { l.sort((a, b) => a - b); return [l[l.length >> 1], l[Math.floor(l.length * 0.95)], l[l.length - 1]].map((v) => v.toFixed(1)).join(' / '); });
  console.log(name.padEnd(30), 'today', say[0].padEnd(20), 'new', say[1]);
}
