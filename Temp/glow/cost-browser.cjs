/*
 * DOTS AND GLOW, timed in Chromium: the code before it (HEARTH on, its gas come) beside a galaxy of nearly single suns, in turns. Each picture by the least of its tries.
 *   node Temp/glow/cost-browser.cjs [--windows 384x216,480x258,600x323] [--kind spiral] [--rounds 5] [--glow 0.05] [--same: the old beside itself, which is how far to trust it]        some 25 s a window, side by side
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { pack, ROOT } = require('../hearth/pack.cjs'), { chromium } = require('playwright'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dyes = Object.fromEntries([...css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
async function inPage({ dyes, kind, w, h, glow, rounds, same }) {
  const make = (L, on) => {
    const [E, S, O, C, K] = ['engine.ts', 'cyclical/sim.ts', 'cyclical/dive.ts', 'cyclical/cycle.ts', 'knobs.ts'].map(L), D = L('cyclical/def.ts').CYCLICAL_DEF; S.AUTO.on = false; let now = C.CYCLE_EPOCH + 414.3 * 600000; S.CYCLICAL_CLOCK.now = () => now; L('starfieldplus/hearth.ts').HEARTH.on = true;
    L('starfieldplus/hearth-helper.ts').hearthThread.start = () => { const it = { onmessage: null, onerror: null, terminate() {}, postMessage({ seed }) { setTimeout(() => { const g = L('cyclical/hearth-gas.ts').gasSteps(seed); let s; do s = g.next(); while (!s.done); it.onmessage?.({ data: { seed, map: s.value } }); }, 0); } }; return it; };
    if (on) { const G = L('cyclical/glow.ts'); G.GLOW.on = true; G.glowIn = () => ({ gas: glow / 2, dust: glow / 3, glow }); }
    const palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixelFromHex(dyes[n])])), v = K.parseValues(D, { ...D.defaults, cell: 5, detail: 'high', readout: 'off', minutes: 10 }), env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: E.pixel(3, 7, 5) }, px = new Uint32Array(w * h), st = O.omegaEngine.init(env, v);
    const me = { st, act: (a) => O.omegaEngine.action(st, a, v, env), pic: () => { const t = performance.now(); now += 1000 / 60; O.omegaEngine.step(st, v, env); O.omegaEngine.render(st, v, px, palette, env); return performance.now() - t; } }; for (let k = 0; k < 5; k += 1) me.pic();
    const m = st.cosmos.cycle.matter, G = L('cyclical/galaxies.ts'); let dot = -1; for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) { if (st.cosmos.rails.matterIn[i] === 1) continue; const p = O.dotPlace(st.cosmos, i, v); if (p.stage !== 'young' && p.stage !== 'burning') continue; if (G.specOfDot(st.cosmos.cycle, m, i, G.galaxySeed(st.cosmos.u, st.cosmos.n, m, i)).kind === kind) dot = i; }
    S.centreOnDot(st.cosmos, dot, S.ZOOM.most); O.dive(st, dot, v, env); for (let k = 0; k < 900 && st.rung !== 'galaxy'; k += 1) me.pic(); return me;
  };
  const sides = [make(window.__old, false), make(same ? window.__old2 : window.__new, !same)], rest = () => new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 2500)); let best;
  for (let round = 0; round <= rounds; round += 1) { if (round <= 1) best = [[[], []], [[], []]]; for (const [leg, many] of [[0, 300], [1, 60]]) for (let f = 0; f < many; f += 20) { for (const k of round % 2 ? [0, 1] : [1, 0]) for (let j = f; j < f + 20; j += 1) { const s = sides[k], p = s.st.galaxy.outer.p; if (leg === 0 && j % 9 === 0) { if (j < 150 && p > 0.1) s.act('wheel-in'); if (j >= 150 && p < 0.72) s.act('wheel-out'); } best[leg][k][j] = Math.min(best[leg][k][j] ?? Infinity, s.pic()); } await rest(); } }
  return best;
}
(async () => {
  const same = process.argv.includes('--same'), codes = [pack(opt('old', '71b1833a'), '__old'), same ? pack(opt('old', '71b1833a'), '__old2') : pack(ROOT, '__new')], browser = await chromium.launch(); console.log(`${require('node:os').cpus()[0].model.trim()}, Chromium ${browser.version()}${same ? ', the old beside itself' : ''}`); let bad = 0;
  await Promise.all(opt('windows', '384x216,480x258,600x323').split(',').map(async (win) => {
    const [w, h] = win.split('x').map(Number), b = await chromium.launch(), page = await b.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e))); await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' })); await page.goto('http://localhost/'); for (const content of codes) await page.addScriptTag({ content });
    const best = await page.evaluate(inPage, { dyes, kind: opt('kind', 'spiral'), w, h, glow: Number(opt('glow', 0.05)), rounds: Number(opt('rounds', 5)), same }); await b.close(); if (errors.length) { bad += 1; console.log(errors.join('\n')); }
    best.forEach((pair, leg) => { const [a, c] = pair.map((l) => { const s = [...l].sort((p, q) => p - q); return [s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]]; }), over = pair.map((l) => l.filter((v) => v > 16.7).length); console.log(`${win} ${leg ? 'whole  ' : 'rolling'} ${a.map((v) => v.toFixed(2)).join(' / ')}   ${c.map((v) => v.toFixed(2)).join(' / ')}   ${[0, 1].map((i) => `${((c[i] / a[i] - 1) * 100).toFixed(0)}%`).join(' ')}   over 16.7: ${over.join(', ')}`); });
  })); await browser.close(); process.exit(bad ? 1 : 0);
})();
