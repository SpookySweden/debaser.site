/* THE PICKER: rolled in and in at a sun, a hand at the middle, as on the page: at each tenth roll what one is at, whether it is drawn, and whether the list is up. node Temp/picker/asked.cjs */
'use strict';
const { open, suns } = require('./kit.cjs'), me = open({ w: 480, h: 270, over: { worlds: 'on', cell: 4 } }), g = me.g, P = me.L('cyclical/system-says.ts'); let n = 0;
for (const k of suns(me, 60, 1)) {
  if (n >= 6) break; me.env.pointer = null; me.sun(k); if (Number.isNaN(g.lastX[k]) || g.systems[k].planets.length > 3) continue; n += 1;
  const out = []; me.env.pointer = { x: 240, y: 135, down: false }; let was = '';
  for (let r = 0; r <= 90; r += 1) {
    const v = g.visit, it = P.pickerOf(g), now = `${v === null ? 'none' : `${v.system}:${v.planet}`} ${it.says.up ? 'UP' : 'down'}`;
    if (now !== was) out.push(`roll ${r}: at ${now}, scale ${me.O.scaleOf(me.state)}, zoom ${v?.shown.toFixed(4)}, sun ${Number.isNaN(g.lastX[v?.system ?? k]) ? 'not drawn' : 'drawn'} ${g.sunR.toFixed(1)}, world ${v !== null && v.planet >= 0 ? g.pickX[v.planet].toFixed(0) : '-'}, deck ${v?.deck?.toFixed(2)}, terrain ${(v?.terrain ?? null) !== null}, arrive ${v?.arrive.toFixed(2)}, k ${it.says.k}, shown ${it.shown.toFixed(2)}`); was = now;
    me.act('wheel-in'); for (let q = 0; q < 15; q += 1) { me.step(); me.draw(); }
  }
  console.log(`${g.systems[k].name}, ${g.systems[k].planets.length} worlds\n  ${out.join('\n  ')}`);
}
