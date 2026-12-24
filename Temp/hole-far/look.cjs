// A first look: from the nearest sun, then in, roll by roll. node Temp/hole-far/look.cjs out.png on|off way kind ground
const K = require('./kit.cjs');
const [out, on = 'on', way = '1', kind = 'spiral', ground = 'brown'] = process.argv.slice(2);
const L = K.open({ on: on === 'on', way: Number(way) });
const p = K.into(L, { kind, ground, nth: Number(process.env.NTH ?? 0), hour: Number(process.env.HOUR ?? 24) });
const [{ k, d }] = K.nearest(p);
K.stand(p, k);
const pics = [p.px.slice()];
const h = K.heartCell(p);
console.log('hour', kind, 'nearest', d.toFixed(0), 'units', (d * 23).toFixed(0), 'ly; heart r', p.heart().r.toFixed(1), JSON.stringify(p.heart().truly), 'cell', h, '|', p.said(), K.blacks(p.px, p.w));
p.env.pointer = { x: Math.round(h.x), y: Math.round(h.y), down: false };
const every = Number(process.env.EVERY ?? 8), rolls = Number(process.env.ROLLS ?? 96);
for (let r = 1; r <= rolls; r += 1) {
  p.act('wheel-in'); p.step(3);
  if (r % every === 0) { p.step(20); p.draw(); pics.push(p.px.slice()); console.log(r, 'off', p.off().toExponential(2), 'visit', p.sky.visit?.heart ? 'heart' : p.sky.visit?.spot ? 'spot' : 'sun', 'zoom', p.sky.visit?.shown.toExponential(2), p.said(), JSON.stringify(K.blacks(p.px, p.w)), JSON.stringify(K.heartCell(p))); }
}
K.png(out, p, pics, 2, 4);
