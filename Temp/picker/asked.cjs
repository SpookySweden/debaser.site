/* THE PICKER: at each of the first suns, what is listed and what is drawn, 3, 30 and 120 pictures after one is put there; and by a flight. node Temp/picker/asked.cjs */
'use strict';
const { open, suns } = require('./kit.cjs'), me = open({ w: 384, h: 216, over: { worlds: 'on' } }), g = me.g, F = me.L('starfieldplus/flights.ts'), P = me.L('cyclical/system-says.ts');
const now = () => { const d = []; g.pickX.forEach((x, p) => { if (Number.isFinite(x)) d.push(p); }); return `drawn ${d.join('') || '-'}`; };
for (const k of suns(me, 24)) {
  const out = []; g.visit = null; F.goTo(g, k, me.values(), -1); g.visit.arrive = 1; let n = 0;
  for (const to of [3, 30, 120]) { for (; n < to; n += 1) { me.step(); me.draw(); } out.push(`${to}: ${now()} sun ${Number.isNaN(g.lastX[k]) ? 'not seen' : `${g.lastX[k].toFixed(0)},${g.lastY[k].toFixed(0)}`} stage ${Number(g.stageShown[k]).toFixed(1)} gear ${Number(g.gear[k]).toFixed(2)}`); }
  console.log(k, g.systems[k].name, `listed ${P.pickerOf(g).says.worlds.map((w) => w.p).join('')}`, out.join(' | '), `zoom ${g.visit.shown.toFixed(2)} of ${g.visit.zoom.toFixed(2)}`);
}
for (const k of suns(me, 5)) { me.sun(k); console.log('flown', k, now(), `listed ${P.pickerOf(g).says.worlds.map((w) => w.p).join('')}`); }
