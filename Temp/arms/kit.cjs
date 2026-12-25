/*
 * GALAXY ARMS, the way of the count kept once: the cameras of the ten slow rolls and of the ride of aim.png, the galaxy's maps, and the march alone behind (starfieldplus's own), so that any way of drawing the clouds is tried on the very same pictures in seconds.
 *   ways(age, nth)   { ride, slow: [camera...], map, seed, unit, left }, made once and kept in the computer's scratch folder
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { side, dotOf, into, png, ROOT } = require('../hearth/kit.cjs'), { CURES } = require('../posts2/within.cjs');
const AGES = { young: [0.3, ['young', 'burning']], old: [0.66, ['fading', 'ember', 'spent', 'burning']] }, KEEP = path.join(os.tmpdir(), 'galaxy-arms'), KEYS = ['x', 'y', 'z', 'yaw', 'pitch', 'focal', 'fx', 'fy', 'fz', 'rx', 'ry', 'rz', 'ux', 'uy', 'uz'];
function ways(age = 'young', nth = 0, w = 384, h = 216) {
  const file = path.join(KEEP, `${age}-${nth}-${w}x${h}.json`); if (fs.existsSync(file)) { const k = JSON.parse(fs.readFileSync(file)); k.map = new Float32Array(k.map); return k; }
  const [f, stages] = AGES[age], me = side(ROOT, { hearth: true, w, h, f, plants: CURES }); me.L('starfieldplus/posts.ts').POSTS.on = true; const g = into(me, dotOf(me, 'spiral', nth, stages)), W = me.L('starfieldplus/whereabouts.ts'), R = g.portrait.radius; let got = null; const HZ = me.L('starfieldplus/posts-haze.ts');
  const cam = () => { const c = W.galaxyCameraOf(g); return KEYS.map((k) => c[k]); }, far = () => { const c = W.galaxyCameraOf(g); return Math.hypot(c.x, c.y, c.z) / R; }, roll = (dir, n) => { me.act(dir); for (let j = 0; j < n; j += 1) { me.step(); if (j % 4 === 0) me.draw(); } };
  for (let n = 0; n < 60; n += 1) me.step(); for (let k = 0; k < 40 && far() > 1.55 * 1.1; k += 1) roll('wheel-in', 12); me.env.pointer = { x: 0.45 * w, y: 0.62 * h, down: false }; for (let k = 0; k < 200; k += 1) { me.step(); if (k % 4 === 0) me.draw(); }
  const slow = [], v = () => g.visit; me.act('wheel-in'); me.step(); for (let n = 0; n < 960; n += 1) { const by = 1.25 ** ((n < 480 ? -1 : 1) / 48); v().zoom = v().shown * by; v().shown = v().zoom; me.step(); if (n % 24 === 0) me.draw(); slow.push(cam()); }
  void got; const LIVE = me.L('starfieldplus/hearth-live.ts'), look = LIVE.armsLook?.(g.portrait.field.seed) ?? globalThis.__look; void HZ; const out = { age, nth, w, h, unit: R, seed: look.seed, map: Array.from(look.lit ?? look.map), slow }; fs.mkdirSync(KEEP, { recursive: true }); fs.writeFileSync(file, JSON.stringify(out)); out.map = new Float32Array(out.map); return out;
}
const camOf = (a, by = 1) => { const c = Object.fromEntries(KEYS.map((k, n) => [k, a[n]])); c.focal *= by; return c; };
module.exports = { ways, camOf, ROOT, side, png, KEEP };
