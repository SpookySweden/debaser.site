/*
 * THE PICKER (docs/lanes/picker/REPORT.md): OMEGA in plain node, come to a sun of a galaxy as one comes to it, and to a world of it. The engine itself is ../hearth/kit.cjs's.
 *   open({ picker, k, w, h, plants })    `picker`: what is set in PICKER before it starts ({}: all off)      me.sun(k), me.world(k, p): flown to and at rest      me.near(share): so much nearer than one arrives (above 1: farther)
 */
'use strict';
const { side, dotOf, into, png, ROOT } = require('../hearth/kit.cjs');
function open({ picker = {}, kind = 'spiral', nth = 3, w = 600, h = 323, plants = [], over = {}, root = ROOT, before = () => {} } = {}) {
  let P = null;
  const me = side(root, { hearth: true, plants, w, h, over, before: (L) => { try { P = L('starfieldplus/picker.ts'); Object.assign(P.PICKER, picker); } catch (e) { if (Object.keys(picker).length > 0) throw e; } before(L); } });
  const g = into(me, dotOf(me, kind, nth)), F = me.L('starfieldplus/flights.ts'), R = me.L('starfieldplus/framing.ts');
  Object.assign(me, { g, P, w, h });
  me.values = () => me.O.galaxyValues(me.state, me.v);
  me.rest = (n = 60) => { for (let j = 0; j < n; j += 1) { me.step(); me.draw(); } };
  me.fly = (k, p) => { F.goTo(g, k, me.values(), p); for (let n = 0; n < 700 && g.visit.arrive < 1; n += 1) { me.step(); me.draw(); } me.rest(); };
  me.sun = (k) => me.fly(k, -1);
  me.world = (k, p) => me.fly(k, p);
  me.near = (zoom, rest = 60) => { Object.assign(g.visit, { zoom, shown: zoom, swing: 0 }); me.rest(rest); };
  me.most = () => R.planetMost(g, g.visit, me.values());
  return me;
}
/** Systems that shine now, by what they have: { k, p } of the `nth` with so many worlds whose world `p` is as asked. */
function find(me, worlds, good, nth = 0) {
  const { g } = me, { sunHere } = me.L('starfieldplus/sun-now.ts'), { sunOn } = me.L('starfieldplus/state.ts'), count = Number(me.values().systems);
  let left = nth;
  for (let k = 0; k < g.systems.length; k += 1) {
    const { planets } = g.systems[k], sun = sunHere(g, k);
    // (One that shines now, in its long quiet life.)
    if (!sunOn(g, k, count) || g.sb.how[k] !== 0 || (sun !== null && (sun.state !== 'shining' || sun.size > 1.5))) continue;
    if (planets.length < worlds[0] || planets.length > worlds[1] || planets.some((q) => q.gone || q.lost)) continue;
    const p = planets.findIndex((q, n) => n > 0 && n < planets.length - 1 && good(q));
    if (p >= 0 && (left -= 1) < 0) return { k, p };
  }
  throw new Error('no such system');
}
module.exports = { open, find, png, ROOT };
