/*
 * THE GALAXY'S MAP (docs/lanes/galaxy-map/BRIEF.md): a galaxy come to rest at, in plain node. The engine itself is ../hearth/kit.cjs's.
 *   open({ on, ... })   the engine with GALAXY_MAP on or off, flown into the `nth` of a kind and rolled in to its post, as near as the whole of it is in the picture       me.far()  how far off its middle, in its radii       me.roll(way, pictures)
 */
'use strict';
const { side, dotOf, into, png, ROOT } = require('../hearth/kit.cjs');
/** The nearest one stands (radii) with the whole of it in the picture. */
const NEAREST = { spiral: 1.62, giant: 2, dwarf: 2.3 };
function open({ on = true, kind = 'spiral', nth = 3, w = 384, h = 216, plants = [], over = {}, root = ROOT, post, far = 0, hour, f, stages, still = false, meeting = false, at = [0.5, 0.5], hearth = true, before } = {}) {
  const me = side(root, { hearth, plants, w, h, over, ...(before === undefined ? {} : { before }), ...(hour === undefined ? {} : { hour }), ...(f === undefined ? {} : { f }) }); let P = null; try { P = me.L('starfieldplus/posts.ts'); } catch (e) { if (on) throw e; } if (P !== null) P.GALAXY_MAP.on = on; me.P = P; if (still) me.env.still = true;
  for (let k = 0; k < 3; k += 1) me.step();
  const g = into(me, meeting ? metOf(me, nth) : dotOf(me, kind, nth, stages)), W = me.L('starfieldplus/whereabouts.ts'); Object.assign(me, { g, W, w, h, R: g.portrait.radius });
  me.cam = () => W.galaxyCameraOf(g); me.far = () => { const c = me.cam(); return Math.hypot(c.x, c.y, c.z) / me.R; };
  me.point = (x, y) => (me.env.pointer = { x, y, down: false });
  me.roll = (way, pictures = 14, each = null) => { me.act(way > 0 ? 'wheel-in' : 'wheel-out'); for (let j = 0; j < pictures; j += 1) { me.step(); if (each !== null) each(j); } };
  const kin = me.L('cyclical/structure.ts').STRUCTURE_OF.get(g).kind, to = post ?? NEAREST[kin]; me.kind = kin;
  me.point(w * at[0], h * at[1]); for (let k = 0; k < 40 && me.far() / 1.25 > to; k += 1) me.roll(1, 30);
  // (As near as the whole of it is in the picture, which hangs on how it leans.)
  if (P !== null && far !== null) { const M = me.L('cyclical/post-map.ts'); for (let k = 0; k < 3; k += 1) { for (let j = 0; j < 90 && !M.restsNow(g); j += 1) me.step(); if (M.restsNow(g)) break; me.roll(-1, 30); } }
  return me;
}
/** The `nth` lit galaxy that is in a meeting now. */
function metOf(me, nth) { for (let k = 0; k < 40; k += 1) { me.step(); me.draw(); } const { inMeeting } = me.L('cyclical/pair-map.ts'), n = me.state.cosmos.cycle.matter.n; let left = nth; for (let i = 0; i < n; i += 1) if (inMeeting(me.state.cosmos, i) && ['young', 'burning', 'fading'].includes(me.O.dotPlace(me.state.cosmos, i, me.v).stage) && (left -= 1) < 0) return i; throw new Error('none in a meeting'); }
module.exports = { open, png, ROOT, NEAREST, side, dotOf, into };
