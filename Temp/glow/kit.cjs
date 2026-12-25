/*
 * DOTS AND GLOW (docs/lanes/dots-and-glow/BRIEF.md): HEARTH's kit with the glow's switch on, and a galaxy's gas, dust and glow put in by hand where a test wants them.
 *   met(kind, nth, { glow: true, force: { gas, dust, glow }, ...})    an engine at a galaxy seen whole (`Temp/hearth/ways-kit.cjs`)
 *   force(me, mist)      from now on it has these (null: by the law again)
 */
'use strict';
const K = require('../hearth/kit.cjs'), { ROOT } = K, W = require('../hearth/ways-kit.cjs');
const BASE = 'cf02f5108';
const FORCED = new WeakMap();
/** Before an engine starts: the switch, and the way in for `force`. */
const lit = (on, mist = null) => (L) => { let G; try { G = L('cyclical/glow.ts'); } catch { return; } G.GLOW.on = on; const was = G.glowIn, it = { mist }; G.glowIn = (v) => (G.GLOW.on ? it.mist ?? was(v) : null); FORCED.set(L, it); };
const force = (me, mist) => { FORCED.get(me.L).mist = mist; };
const side = (root, { glow = true, mist = null, ...o } = {}) => K.side(root, { hearth: true, before: lit(glow, mist), ...o });
const met = (kind, nth, { glow = true, mist = null, ...o } = {}) => W.met(kind, nth, { before: lit(glow, mist), ...o });
/** So bright is a picture: the mean of its light, 0 to 100. */
const light = (px, ground = 0) => { let s = 0; for (const p of px) { const q = p || ground; s += 0.3 * (q & 255) + 0.5 * ((q >>> 8) & 255) + 0.2 * ((q >>> 16) & 255); } return (s / px.length / 255) * 100; };
module.exports = { ...K, ...W, side, met, force, light, BASE };
/** An engine at the galaxy of patch `patch` of cycle `n` at `minute` of its hour (an hour's cycle, so that it stays that minute), seen whole. `up`: looked down on by so many degrees. */
function at(patch, minute, { n = 456, away = null, up = 0, w = 384, h = 216, glow = true, mist = null, rest = 200, root = ROOT, ...o } = {}) {
  const me = side(root, { glow, mist, hour: (n + minute / 60) * 6, f: 0, over: { minutes: 60 }, w, h, ...o }), c = me.state.cosmos.cycle, R = me.L('cyclical/rails.ts');
  let dot = -1; for (let i = 0; i < c.matter.n && dot < 0; i += 1) if (R.patchAt(c.matter.qx[i], c.matter.qy[i]) === patch) dot = i;
  const g = K.into(me, dot), kind = g.portrait.field.kind; Object.assign(me, { g, dot, kind, patch });
  W.near(me, g, kind, away ?? { spiral: 2.35, dwarf: 1.62, giant: 1.75 }[kind]); if (up) W.tilt(me, g, up);
  for (let j = 0; j < rest; j += 1) { me.step(); if (j % 10 === 0) me.draw(); }
  return me;
}
/** What the law says of the galaxy now. */
const lawOf = (me) => { const v = me.O.galaxyValues(me.state, me.v); return { gas: v.glowGas, dust: v.glowDust, glow: v.glowShare }; };
Object.assign(module.exports, { at, lawOf });
