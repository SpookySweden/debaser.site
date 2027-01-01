/*
 * HEARTH's nine ways, flown in the engine itself (`kit.cjs`): shared by the sheet, the film, the check and the times.
 *   see(me, way)              seen in it from the next picture on          met(kind, nth, opts)   an engine at a galaxy, its gas come, seen whole
 */
'use strict';
const { side, dotOf, into, ROOT, png } = require('./kit.cjs');
const NINE = ['natural', 'gases', 'heat', 'weight', 'left', 'happening', 'goo', 'sealed', 'hot'];
const see = (me, way) => { me.v = Object.freeze({ ...me.v, layer: way }); };
/** Its middle so many radii off (rolled there). */
function near(me, g, kind, away) { const W = me.L('starfieldplus/whereabouts.ts'), R = g.portrait.radius * (kind === 'dwarf' ? 1.5 : 1), off = () => { const c = W.galaxyCameraOf(g); return Math.hypot(c.x, c.y, c.z) / R; }; /* (Counted where the rolls made so far end, not where the glide is just now: else one roll too many is made in the middle of it.) */ const ends = () => { const v = g.visit; return v === null ? off() : off() * Math.min(1, v.zoom / v.shown); }; for (let k = 0; k < 80 && ends() > away; k += 1) { me.act('wheel-in'); for (let j = 0; j < 12; j += 1) me.step(); } }
/** The view turned by the hand till one looks down on it so many degrees (as a reader drags it). */
const down = (me, g) => { const c = me.L('starfieldplus/whereabouts.ts').galaxyCameraOf(g); return (Math.asin(Math.abs(c.y) / Math.hypot(c.x, c.y, c.z)) * 180) / Math.PI; };
function tilt(me, g, deg) {
  const p = { x: 200, y: 60, down: true }; me.env.pointer = p; me.O.omegaEngine.press?.(me.state, p.x, p.y, me.v, me.env); me.step(); let way = 1;
  for (let k = 0; k < 400 && Math.abs(down(me, g) - deg) > 0.4; k += 1) { const was = down(me, g); p.y += way * Math.min(2, Math.abs(was - deg) / 4); me.step(); me.step(); if (Math.abs(down(me, g) - deg) > Math.abs(was - deg) + 1e-3) way = -way; if (process.env.SAY && k % 20 === 0) console.log(k, down(me, g).toFixed(1), p.y); }
  p.down = false; me.step(); me.env.pointer = null;
}
const AWAY = { spiral: 2.35, dwarf: 1.62, giant: 1.75 }, NTH = { spiral: 2, dwarf: 1, giant: 0 };
function met(kind, nth = NTH[kind], { away = AWAY[kind], hearth = true, stages, up = 0, ...o } = {}) {
  const me = side(ROOT, { hearth, ...o }), dot = dotOf(me, kind, nth, stages), g = into(me, dot);
  see(me, 'natural'); me.kind = kind; me.dot = dot; me.g = g;
  if (away !== null) near(me, g, kind, away); if (up) tilt(me, g, up);
  for (let j = 0; j < 200; j += 1) { me.step(); if (j % 10 === 0) me.draw(); }
  return me;
}
module.exports = { NINE, see, met, near, tilt, down, side, dotOf, into, ROOT, png };
