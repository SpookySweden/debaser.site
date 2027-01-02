/* How far the ball stands from the middle of the picture (degrees), when the picture's size in cells changes (the dots grow, a window is dragged): before the first roll, and after it. node Temp/THROUGH/aside.cjs */
'use strict';
const { crossing } = require('./kit.cjs');
const sizes = [[400, 225], [320, 180], [200, 112], [400, 300]];
for (const when of ['never', 'before', 'after']) for (const [w, h] of when === 'never' ? [[400, 225]] : sizes.slice(1)) {
  const c = crossing({ n: 4123, w: 400, h: 225 }), W = c.e.lib('starfieldplus/whereabouts.ts'), said = [];
  const off = () => { const g = c.state.galaxy; if (!g) return 'no galaxy'; const k = W.galaxyCameraOf(g), m = c.e.O.TO_MIDDLE.get(g); const side = Math.atan2(m.x * k.rx + m.y * k.ry + m.z * k.rz, m.x * k.fx + m.y * k.fy + m.z * k.fz), up = Math.asin(Math.max(-1, Math.min(1, m.x * k.ux + m.y * k.uy + m.z * k.uz))); return `${(side * 57.3).toFixed(1)}/${(up * 57.3).toFixed(1)}`; };
  const resize = () => Object.assign(c.env, { w, h });
  c.step(30); said.push(off());
  if (when === 'before') resize();
  for (const k of [1, 30, 200]) { c.step(k); said.push(off()); }
  for (let k = 0; k < 4; k += 1) { c.act('wheel-out'); c.step(10); }
  said.push('rolled', off());
  if (when === 'after') resize();
  for (const k of [1, 30, 200, 600]) { c.step(k); said.push(off()); }
  console.log(`${when} to ${w}x${h}:`, said.join('  '));
}
