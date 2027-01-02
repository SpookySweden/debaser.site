/*
 * THE POSTS (docs/lanes/the-posts/BRIEF.md): a galaxy come to rest at, and the nine rolls down through its disc, in plain node. The engine itself is ../hearth/kit.cjs's.
 *   open({ on, ... })   the engine with POSTS on or off, flown into spiral `nth`, at the post       me.far()  how far off its middle, in its radii       me.roll(way, pictures)
 */
'use strict';
const { side, dotOf, into, png, ROOT } = require('../hearth/kit.cjs');
const POST = 1.55, LOW = 0.22;
function open({ on = true, kind = 'spiral', nth = 6, w = 384, h = 216, plants = [], over = {}, root = ROOT, at = null, post = POST, hour, still = false, hearth = true, before } = {}) {
  const me = side(root, { hearth, plants, w, h, over, ...(before === undefined ? {} : { before }), ...(hour === undefined ? {} : { hour }) }); let P = null; try { P = me.L('starfieldplus/posts.ts'); } catch (e) { if (on) throw e; } if (P !== null) { P.POSTS.on = on; if (P.GALAXY_MAP) P.GALAXY_MAP.on = on; } me.P = P; if (still) me.env.still = true;
  const g = into(me, dotOf(me, kind, nth)), W = me.L('starfieldplus/whereabouts.ts'); Object.assign(me, { g, W, w, h, R: g.portrait.radius });
  me.cam = () => W.galaxyCameraOf(g); me.far = () => { const c = me.cam(); return Math.hypot(c.x, c.y, c.z) / me.R; };
  me.point = (x, y) => (me.env.pointer = { x, y, down: false });
  me.roll = (way, pictures = 14, each = null) => { me.act(way > 0 ? 'wheel-in' : 'wheel-out'); for (let j = 0; j < pictures; j += 1) { me.step(); if (each !== null) each(j); } };
  if (at !== null) me.point(at[0] * w, at[1] * h);
  for (let k = 0; k < 40 && me.far() > post * 1.1; k += 1) me.roll(1, 12);
  for (let j = 0; j < 40; j += 1) me.step();
  return me;
}
module.exports = { open, png, ROOT, POST, LOW, side, dotOf, into };
