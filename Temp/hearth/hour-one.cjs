/*
 * HEARTH, hour one: its drawing beside main's own body (`drawBody`) in a real browser, in turns, on the pictures of a real roll out of a spiral, 384 x 216.
 *   node Temp/hearth/hour-one.cjs [--turns 60] [--nth 0]
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { pack, ROOT } = require('./pack.cjs'), { chromium } = require('playwright');
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dyes = Object.fromEntries([...css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
function inPage({ dyes, turns, nth }) {
  const L = window.__new, [E, S, O, C, K] = ['engine.ts', 'cyclical/sim.ts', 'cyclical/dive.ts', 'cyclical/cycle.ts', 'knobs.ts'].map(L), D = L('cyclical/def.ts').CYCLICAL_DEF, H = L('starfieldplus/hearth.ts'), M = L('cyclical/hearth-map.ts'), B = L('starfieldplus/body.ts');
  S.AUTO.on = false; let now = C.CYCLE_EPOCH + 414.3 * 600000; S.CYCLICAL_CLOCK.now = () => now;
  const palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixelFromHex(dyes[n])])), v = K.parseValues(D, { ...D.defaults, cell: 5, detail: 'high', readout: 'off', minutes: 10 }), w = 384, h = 216, ground = E.pixel(3, 7, 5), env = { w, h, pointer: null, solids: [], random: () => 0.5, ground }, px = new Uint32Array(w * h), st = O.omegaEngine.init(env, v);
  const step = () => { now += 1000 / 60; O.omegaEngine.step(st, v, env); }, draw = () => O.omegaEngine.render(st, v, px, palette, env);
  for (let k = 0; k < 5; k += 1) { step(); draw(); }
  const m = st.cosmos.cycle.matter, G = L('cyclical/galaxies.ts'); let dot = -1, left = nth, spec;
  for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) { if (st.cosmos.rails.matterIn[i] === 1) continue; const p = O.dotPlace(st.cosmos, i, v); if (p.stage !== 'young' && p.stage !== 'burning') continue; const seed = G.galaxySeed(st.cosmos.u, st.cosmos.n, m, i); spec = G.specOfDot(st.cosmos.cycle, m, i, seed); if (spec.kind === 'spiral' && (left -= 1) < 0) dot = i; }
  S.centreOnDot(st.cosmos, dot, S.ZOOM.most); O.dive(st, dot, v, env); for (let k = 0; k < 900 && st.rung !== 'galaxy'; k += 1) { step(); draw(); }
  const g = st.galaxy, t0 = performance.now(), map = M.coarseMap('spiral', st.seed), tMap = performance.now() - t0, inks = H.inksAt((n) => palette[n], 0.4), unit = M.unitOf('spiral', g.portrait.radius);
  const real = B.drawBody; let kept = null; B.drawBody = (...a) => { kept = a; return real(...a); };
  const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], late = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length * 0.95)], said = [`coarse maps ${tMap.toFixed(0)} ms`], heart = H.heartTable(inks), at = [];
  // Out to the end first, then in, a stop every other roll.
  for (let r = 0; r < 14; r += 1) {
    kept = null; draw(); if (kept === null) break; const a = kept, cam = { ...a[3] }, args = [...a]; args[3] = cam; args[0] = new Uint32Array(px.length);
    const high = Math.abs(cam.y) / Math.hypot(cam.x, cam.y, cam.z), slant = 1 / Math.max(0.14, high); let d = H.dress(map, H.SIDE, slant, inks); const old = [], fresh = [], dresses = [], q = new Uint32Array(px.length);
    for (let k = 0; k < turns; k += 1) { args[0].fill(0); let t = performance.now(); for (let j = 0; j < 4; j += 1) real(...args); old.push((performance.now() - t) / 4); q.fill(0); t = performance.now(); for (let j = 0; j < 4; j += 1) H.drawDisc(q, w, h, cam, unit, d, heart, 1, ground); fresh.push((performance.now() - t) / 4); if (k % 6 === 0) { t = performance.now(); d = H.dress(map, H.SIDE, slant, inks, d); dresses.push(performance.now() - t); } }
    at.push({ p: g.outer.p, away: Math.hypot(cam.x, cam.y, cam.z) / unit, old: mid(old), oldLate: late(old), fresh: mid(fresh), freshLate: late(fresh), dress: mid(dresses), px: Array.from(q) });
    for (let k = 0; k < 3; k += 1) { O.omegaEngine.action(st, 'wheel-in', v, env); for (let j = 0; j < 8; j += 1) step(); }
  }
  return { said, at };
}
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage(); await page.setContent('<canvas></canvas>'); page.on('pageerror', (e) => console.error(String(e)));
  await page.addScriptTag({ content: pack(ROOT, '__new') });
  const { said, at } = await page.evaluate(inPage, { dyes, turns: Number(opt('turns', 50)), nth: Number(opt('nth', 0)) });
  console.log(`Chromium ${browser.version()}, ${require('node:os').cpus()[0].model.trim()}, 384 x 216; ${said}`); console.log('how far out | off, in radii | main\'s body, ms (one in 20) | HEARTH, ms (one in 20) | its dress, once a slant');
  for (const a of at) console.log(`${a.p.toFixed(2).padStart(11)} | ${a.away.toFixed(2).padStart(13)} | ${a.old.toFixed(2).padStart(8)} (${a.oldLate.toFixed(2)}) | ${a.fresh.toFixed(2).padStart(8)} (${a.freshLate.toFixed(2)}) | ${a.dress.toFixed(1)}`);
  if (opt('out')) { const { png } = require('./kit.cjs'); at.forEach((a, n) => png(`${opt('out')}/h1-${n}.png`, a.px, 384, 216, 3)); }
  await browser.close();
})();
