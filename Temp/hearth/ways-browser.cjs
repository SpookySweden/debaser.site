/*
 * HEARTH's ways in a real browser (Chromium): NATURAL beside each other way, in turns, at one galaxy seen whole. ms a picture, its step and its drawing: the middle one / one in twenty / the worst; then the picture a
 * way is asked for in and the 60 after it (what it needs once is made there, in pieces): the worst, and how many of all go over 16.7 ms.
 *   node Temp/hearth/ways-browser.cjs [--kind spiral|dwarf|giant]
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { pack, ROOT } = require('./pack.cjs'), { chromium } = require('playwright'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dyes = Object.fromEntries([...css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
async function inPage({ dyes, kind }) {
  const L = window.__new, [E, S, O, C, K] = ['engine.ts', 'cyclical/sim.ts', 'cyclical/dive.ts', 'cyclical/cycle.ts', 'knobs.ts'].map(L), D = L('cyclical/def.ts').CYCLICAL_DEF; S.AUTO.on = false; let now = C.CYCLE_EPOCH + 414.3 * 600000; S.CYCLICAL_CLOCK.now = () => now; L('starfieldplus/hearth.ts').HEARTH.on = true;
  // (The gas run here, by hand: a spiral's own maps.)
  L('starfieldplus/hearth-helper.ts').hearthThread.start = () => { const it = { onmessage: null, terminate() {}, postMessage({ seed }) { setTimeout(() => { const w = L('cyclical/hearth-gas.ts').gasSteps(seed); let q; do q = w.next(); while (!q.done); it.onmessage?.({ data: { seed, map: q.value } }); }, 0); } }; return it; };
  const palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixelFromHex(dyes[n])])), base = K.parseValues(D, { ...D.defaults, cell: 5, detail: 'high', readout: 'off', minutes: 10 }), w = 384, h = 216, env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: E.pixel(3, 7, 5) }, px = new Uint32Array(w * h), ways = Object.fromEntries(['natural', 'gases', 'heat', 'weight', 'left', 'happening', 'goo', 'sealed', 'hot'].map((l) => [l, { ...base, layer: l }])); let v = ways.natural; const st = O.omegaEngine.init(env, v);
  const pic = () => { const t = performance.now(); now += 1000 / 60; O.omegaEngine.step(st, v, env); O.omegaEngine.render(st, v, px, palette, env); return performance.now() - t; }, breathe = (ms = 0) => new Promise((r) => setTimeout(r, ms));
  for (let k = 0; k < 5; k += 1) pic();
  const m = st.cosmos.cycle.matter, G = L('cyclical/galaxies.ts'); let dot = -1, left = kind === 'spiral' ? 2 : 0; /* (The first spiral of this hour ends its life within the two minutes.) */ for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) { if (st.cosmos.rails.matterIn[i] === 1) continue; const p = O.dotPlace(st.cosmos, i, v); if (p.stage !== 'young' && p.stage !== 'burning') continue; if (G.specOfDot(st.cosmos.cycle, m, i, G.galaxySeed(st.cosmos.u, st.cosmos.n, m, i)).kind === kind && (left -= 1) < 0) dot = i; }
  S.centreOnDot(st.cosmos, dot, S.ZOOM.most); O.dive(st, dot, v, env); for (let k = 0; k < 900 && st.rung !== 'galaxy'; k += 1) pic(); const act = (a) => O.omegaEngine.action(st, a, v, env);
  for (let k = 0; k < (kind === 'spiral' ? 0 : 2); k += 1) { act('wheel-in'); for (let j = 0; j < 12; j += 1) pic(); } await breathe(50); for (let k = 0; k < 240; k += 1) { pic(); if (k % 20 === 0) await breathe(); }
  const out = {}; for (const way of Object.keys(ways)) { v = ways[way]; for (let k = 0; k < 120; k += 1) pic(); }
  for (const way of Object.keys(ways).slice(1)) { const o = (out[way] = { nat: [], own: [], first: [], whole: 1 }); for (let round = 0; round < 6; round += 1) { v = ways.natural; for (let k = 0; k < 70; k += 1) { const t = pic(); if (k >= 40) o.nat.push(t); } await breathe(); v = ways[way]; for (let k = 0; k < 70; k += 1) { const t = pic(); if (k < 40) (o.first[k] ??= []).push(t); else o.own.push(t); if (k >= 40) o.whole = Math.min(o.whole, L('starfieldplus/hearth-live.ts').hearthSeen.by); } await breathe(); } o.first = o.first.map((l) => Math.min(...l)); }
  return { out };
}
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage(); page.on('pageerror', (e) => { console.log(String(e)); process.exitCode = 1; }); await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' })); await page.goto('http://localhost/'); await page.addScriptTag({ content: pack(ROOT, '__new') });
  const kind = opt('kind', 'spiral'), { out } = await page.evaluate(inPage, { dyes, kind }); const at = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(1).padStart(5);
  console.log(`${kind}, Chromium ${browser.version()}, ${require('node:os').cpus()[0].model.trim()}, 384 x 216\n${''.padEnd(11)}${'NATURAL beside it'.padEnd(24)}${'the way'.padEnd(24)}as it is asked for: worst picture (least of 6)`); await browser.close();
  for (const [way, { nat, own, first, whole }] of Object.entries(out)) { const say = (a) => `${at(a, 0.5)} /${at(a, 0.95)} /${at(a, 1)}`; console.log(`${way.padEnd(11)}${say(nat).padEnd(24)}${say(own).padEnd(24)}${at(first, 1)}   over 16.7: ${first.filter((v) => v > 16.7).length} of ${first.length}${whole < 1 ? `   NOT WHOLE: ${whole.toFixed(2)}` : ''}`); }
})();
