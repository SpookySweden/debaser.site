// The hole in the middle of a galaxy, as one comes to it: today's above, the new one below. node Temp/black-holes/hearts.cjs <out> <kind> <nth>
'use strict';
const K = require('../hole-far/kit.cjs');
const [out, kind, nth] = process.argv.slice(2);
const pics = [], info = [];
let p;
for (const on of [false, true]) {
  const L = K.open({ on: true });
  L.of('cyclical/one-hole').ONE_HOLE.on = on;
  p = K.into(L, { kind, nth: Number(nth), hour: 24, w: 480, h: 270, ground: 'black' });
  const g = p.sky, S = L.of('starfieldplus/sim');
  K.stand(p, K.nearest(p)[0].k);
  S.goToHeart(g, K.nearest(p)[0].k, p.gv());
  p.step(900);
  for (let n = 0; n < 30; n += 1) { p.step(); p.draw(); }
  const { grand } = L.of('starfieldplus/grand');
  for (const [zoom, yaw, pitch] of [[1, 0.4, -0.3], [2.5, 2, -0.16], [0.5, 4, -0.5], [0.21, 1, 0.2]]) {
    for (let n = 0; n < 4; n += 1) { Object.assign(g.visit, { zoom, shown: zoom, yaw, pitch, swing: 0, behind: false, arrive: 1 }); p.step(); }
    pics.push(p.draw().slice());
    info.push(`${on ? 'new' : 'today'} zoom ${zoom}: half width ${(p.camera().focal * Math.tan(Math.min(1.5, grand.edge))).toFixed(1)}`);
  }
}
K.png(`${out}/hearts-${kind}-${nth}.png`, p, pics, 1, 4);
console.log('COST ' + info.join(' | '));
