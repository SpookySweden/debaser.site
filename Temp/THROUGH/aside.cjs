/* How far the ball stands from the middle of the picture (degrees), from the moment one is set beside the centre: with and without a pointer, panels, in two universes. node Temp/THROUGH/aside.cjs */
'use strict';
const { crossing } = require('./kit.cjs');
const size = { w: 400, h: 225 };
for (const [name, n, change] of [['674', 674, {}], ['4123', 4123, {}], ['4123 pointer', 4123, { pointer: { x: 225, y: 100, down: false } }], ['4123 panels', 4123, { solids: [{ x0: 3, y0: 155, x1: 150, y1: 198 }, { x0: 0, y0: 202, x1: 400, y1: 225 }] }], ['674 pointer', 674, { pointer: { x: 225, y: 100, down: false } }]]) {
  const c = crossing({ n, ...size });
  Object.assign(c.env, change);
  const W = c.e.lib('starfieldplus/whereabouts.ts'), O = c.e.O, said = [];
  const off = () => { const g = c.state.galaxy; if (!g) return 'no galaxy'; const k = W.galaxyCameraOf(g), m = O.TO_MIDDLE.get(g); if (!m) return 'no middle'; const side = Math.atan2(m.x * k.rx + m.y * k.ry + m.z * k.rz, m.x * k.fx + m.y * k.fy + m.z * k.fz), up = Math.asin(m.x * k.ux + m.y * k.uy + m.z * k.uz); return `${(side * 57.3).toFixed(1)}/${(up * 57.3).toFixed(1)}`; };
  for (const k of [1, 1, 3, 20, 60, 120]) { c.step(k); said.push(off()); }
  for (let k = 0; k < 8; k += 1) { c.act('wheel-out'); c.step(15); }
  said.push(`rolled ${off()}`);
  console.log(name, 'dot', c.state.dot, said.join('  '));
}
