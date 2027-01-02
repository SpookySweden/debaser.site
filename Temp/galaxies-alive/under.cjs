/*
 * THE LAST PART OF DECEMBER'S CLAIM 3, which its own tree could not run (it had no near ways): on to a sun far under the disc. `--no-arms`: the near ways alone, to see whose a drop is.
 * Run: node Temp/galaxies-alive/under.cjs [--no-arms]
 */
'use strict';
const path = require('node:path'), { side, dotOf, into } = require('../hearth/kit.cjs');
const ROOT = path.join(__dirname, '..', '..'), NONE = process.argv.includes('--no-arms');
const OUT = process.env.UNDER_OUT;
const plants = OUT ? [['starfieldplus/posts.ts', 'out: [0.000003, 0.015], high:', `out: [${OUT}], high:`]] : NONE ? [['starfieldplus/arms.ts', 'return GALAXIES_LIVE.on && this.way;', 'return false;']] : [];
for (const [age, f, stages] of [['young', 0.3, ['young', 'burning']], ['grown', 0.42, ['burning', 'young']]]) {
  let done = false;
  for (const which of [0.7, 0.4, 0.1, 0.9, 0.55]) {
    if (done) break;
    const me = side(ROOT, { hearth: true, w: 384, h: 216, f, plants });
    me.L('cyclical/galaxies-switch.ts').GALAXIES_LIVE.on = true;
    const g = into(me, dotOf(me, 'spiral', 0, stages)), W = me.L('starfieldplus/whereabouts.ts'), N = me.L('starfieldplus/sun-now.ts'), R = g.portrait.radius, env = me.env;
    const cam = () => W.galaxyCameraOf(g), far = () => { const c = cam(); return Math.hypot(c.x, c.y, c.z) / R; };
    const roll = (way) => { me.act(way); for (let j = 0; j < 26; j += 1) { me.step(); if (j % 4 === 3) me.draw(); } me.draw(); };
    env.pointer = { x: env.w / 2, y: env.h / 2, down: false };
    for (let k = 0; k < 12 && far() < 2.5; k += 1) roll('wheel-out');
    for (let k = 0; k < 120; k += 1) { me.step(); if (k % 4 === 0) me.draw(); }
    let sun;
    const at = (s) => { const c = cam(), d = [s.x - c.x, s.y - c.y, s.z - c.z], q = d[0] * c.fx + d[1] * c.fy + d[2] * c.fz; return q <= 0 ? null : [env.w / 2 + ((d[0] * c.rx + d[1] * c.ry + d[2] * c.rz) * c.focal) / q, env.h / 2 - ((d[0] * c.ux + d[1] * c.uy + d[2] * c.uz) * c.focal) / q]; };
    const aim = () => {
      if (sun === undefined) { const l = g.systems.map((s, k) => [k, s]).filter(([k, s]) => { const r = Math.hypot(s.x, s.z) / R, q = N.sunHere(g, k); return r > 0.35 && r < 0.6 && s.y / R < -0.02 && s.y / R > -0.075 && s.planets.length > 1 && (!q || (q.state === 'shining' && q.light > 0.5)) && at(s); }); sun = l[Math.floor(l.length * which)]?.[0] ?? 0; }
      const now = !g.visit || g.visit.heart || g.visit.spot ? null : g.visit.system; if (now !== null && g.systems[now].y / R < -0.02) sun = now;
      const p = at(g.systems[sun]); if (p) env.pointer = { x: p[0], y: p[1], down: false };
    };
    const light = () => { let s = 0; for (const q of me.px) { const p = q || me.ground; s += 0.3 * (p & 255) + 0.5 * ((p >>> 8) & 255) + 0.2 * ((p >>> 16) & 255) - 5; } return s / me.px.length; };
    const away = () => { const c = cam(), v = g.visit, q = v ? v.heart ?? v.spot ?? g.systems[v.system] : null; return q ? Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z) / R : 9; };
    const seen = [];
    const middle = () => { const c = cam(), p = at(g.systems[sun]); return p ? Math.hypot(p[0] - env.w / 2, p[1] - env.h / 2) : 999; };
    let most = 0;
    for (let n = 0; n < 62 && away() > 0.0002; n += 1) { aim(); roll('wheel-in'); seen.push([away(), light()]); if (away() < 0.03) most = Math.max(most, middle()); }
    const v = g.visit;
    if (!(v && !v.heart && !v.spot && v.system === sun && g.systems[sun].y / R < -0.02 && away() <= 0.022)) continue;
    done = true;
    console.log(`${age}: the sun gone to is at the most ${most.toFixed(1)} cells off the middle of 384 x 216 on the last 30 rolls' worth, ${middle().toFixed(1)} on arriving`);
    if (!NONE) require('fs').mkdirSync(path.join(__dirname, 'out'), { recursive: true }), require('../hearth/kit.cjs').png(path.join(__dirname, 'out', `under-${age}-arrived.png`), me.px, env.w, env.h, 4);
    console.log(`${OUT ? `out ${OUT}: ` : ''}${age}${NONE ? ', near ways alone' : ''}, a sun ${(-g.systems[sun].y / R * 50000).toFixed(0)} light-years under the disc, light-years off: light | ${seen.filter(([d]) => d < 0.03).map(([d, l]) => `${(d * 50000).toFixed(0)}: ${l.toFixed(1)}`).join(', ')}`);
  }
  if (!done) console.log(`${age}: no ride came to a sun far under the disc`);
}
