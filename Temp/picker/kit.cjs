/*
 * THE PICKER (docs/lanes/picker/REPORT.md): OMEGA in plain node, come to a sun of a galaxy as one comes to it, and to a world of it. The engine itself is ../hearth/kit.cjs's.
 *   open({ picker, k, w, h, plants })    `picker`: what is set in PICKER before it starts ({}: all off)      me.sun(k), me.world(k, p): flown to and at rest      me.near(share): so much nearer than one arrives (above 1: farther)
 */
'use strict';
const { side, dotOf, into, png, ROOT } = require('../hearth/kit.cjs');
function open({ picker = {}, kind = 'spiral', nth = 3, stages, w = 600, h = 323, plants = [], over = {}, root = ROOT, before = () => {} } = {}) {
  let P = null, tick = 0;
  // (Work done in slices goes by a clock of ours: two engines brought the same way draw the same picture.)
  performance.now = () => (tick += 0.01);
  const me = side(root, { hearth: true, plants, w, h, over, before: (L) => { try { P = L('starfieldplus/picker.ts'); Object.assign(P.PICKER, picker); } catch (e) { if (Object.keys(picker).length > 0) throw e; } before(L); } });
  const g = into(me, dotOf(me, kind, nth, stages)), F = me.L('starfieldplus/flights.ts'), R = me.L('starfieldplus/framing.ts');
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
/** Systems that shine now, by what they have: { k, p }, so many worlds, world `p` of them as asked. */
function* those(me, worlds, good) {
  const { g } = me, { sunHere } = me.L('starfieldplus/sun-now.ts'), { sunOn } = me.L('starfieldplus/state.ts'), count = Number(me.values().systems);
  for (let k = 0; k < g.systems.length; k += 1) {
    const { planets } = g.systems[k], sun = sunHere(g, k);
    // (One that shines now, in its long quiet life.)
    if (!sunOn(g, k, count) || g.sb.how[k] !== 0 || (sun !== null && (sun.state !== 'shining' || sun.size > 1.5))) continue;
    if (planets.length < worlds[0] || planets.length > worlds[1] || planets.some((q) => q.gone || q.lost)) continue;
    const p = planets.findIndex((q, n) => n > 0 && n < planets.length - 1 && good(q, g.systems[k]));
    if (p >= 0) yield { k, p };
  }
}
/** The `nth` of them, flown to, and its worlds truly in the picture (some of the first are dealt odd things, and have none). */
function find(me, worlds, good, { nth = 0, hottest = false } = {}) {
  let left = nth;
  const all = [...those(me, worlds, good)], heat = (it) => me.g.systems[it.k].heat;
  if (hottest) all.sort((a, b) => heat(b) - heat(a));
  for (const it of all) {
    me.sun(it.k);
    if (Number.isFinite(me.g.pickX[it.p]) && Number.isFinite(me.g.lastX[it.k]) && (left -= 1) < 0) return it;
  }
  throw new Error(`no such system: ${JSON.stringify(all)}, worlds a sun: ${me.g.systems.map((s) => s.planets.length).join('')}`);
}
/** Suns that shine now and have so many worlds, the first `n`. */
function suns(me, n, least = 2) {
  const { g } = me, { sunHere } = me.L('starfieldplus/sun-now.ts'), { sunOn } = me.L('starfieldplus/state.ts'), count = Number(me.values().systems), out = [];
  for (let k = 0; k < g.systems.length && out.length < n; k += 1) { const sun = sunHere(g, k); if (sunOn(g, k, count) && g.sb.how[k] === 0 && (sun === null || (sun.state === 'shining' && sun.size <= 1.5)) && g.systems[k].planets.length >= least) out.push(k); }
  return out;
}
module.exports = { open, find, suns, png, ROOT };
