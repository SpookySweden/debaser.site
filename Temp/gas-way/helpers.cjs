// @serial: measures speed. THE NEAR CLOUDS' TWO HELPER THREADS in Chromium: the engine rolled in and out among the clouds at sixty pictures a second, as a page runs it, with real threads.
//   node Temp/gas-way/helpers.cjs [600x323] [k p]     How long a ring takes to come (steps of a sixtieth), how many a second, how far from its own moment each is shown, how fine, ms a picture on the page, ns a cell
// (stand.cjs, the threads' stand-in for the films, takes its two numbers from the last line). Under a minute.
'use strict';
setTimeout(() => process.exit(3), 120_000).unref();
const fs = require('node:fs'), path = require('node:path'), { pack, ROOT } = require('../hearth/pack.cjs'), { chromium } = require('./chrome.cjs'), { put } = require('./real.cjs');
const [size = '600x323', k = '7', p = '3'] = process.argv.slice(2);
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dyes = Object.fromEntries([...css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
async function inPage({ dyes, size, k, p }) {
  const [w, h] = size.split('x').map(Number), L = window.__new, E = L('engine.ts'), S = L('starfieldplus/sim.ts'), K = L('knobs.ts'), SEE = L('seeing/looking.ts'), HELP = L('starfieldplus/gas/helper.ts'), V = L('starfieldplus/gas/live.ts'), R = L('starfieldplus/gas/rings.ts');
  L('starfieldplus/hearth.ts').HEARTH.on = false; L('starfieldplus/gas/way.ts').GAS_WAY.on = true;
  const palette = Object.fromEntries(E.DYES.filter((n) => dyes[n]).map((n) => [n, E.pixelFromHex(dyes[n])])), env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: E.pixel(18, 8, 14) };
  const values = K.parseValues(L('cyclical/def.ts').CYCLICAL_DEF, { music: 0, moments: 0, detail: 'high', twinkle: 0, colours: 'true' }), px = new Uint32Array(w * h), en = S.starfieldplusEngine, state = L('cyclical/dive.ts').galaxyOf(L('cyclical/galaxies.ts').HOME_SEED, env);
  // (What comes back is written down on its way in.)
  const cells = [], start = R.ringThread.start; let asked = new Map();
  R.ringThread.start = () => { const it = start(), post = it.postMessage.bind(it); it.postMessage = (m, t) => { if (m.id !== undefined) asked.set(m.id, [performance.now(), m.many * (m.r1 - m.r0)]); post(m, t ?? []); }; it.addEventListener('message', (e) => { const a = asked.get(e.data.id); if (a) cells.push([e.data.ms, a[1], performance.now() - a[0]]); asked.delete(e.data.id); }); return it; };
  const pic = (steps = 1) => { const t = performance.now(); for (let n = 0; n < steps; n += 1) en.step(state, values, env); SEE.seeThrough(values); px.fill(0); en.render(state, values, px, palette, env); SEE.seeThrough(null); return performance.now() - t; };
  pic(); S.goTo(state, k, values, p); for (let n = 0; n < 900 && state.visit.arrive < 1; n += 1) pic();
  const one = V.gasKnown(state.systems, k, p); let made = null; { const hand = L('starfieldplus/gas/hand.ts').gasHand((m) => (made = m)); hand.take(one); while (hand.goOn()); } HELP.keep(one.key, L('starfieldplus/gas/skin.ts').makeSkin(made.air, made.curls, made.whole));
  for (let n = 0; n < 130; n += 1) pic();
  state.visit.zoom = 0.03; const next = () => new Promise(requestAnimationFrame);
  // (As the page does it: as many steps as are owed, three at most, and one picture.)
  let last = performance.now(), owed = 0, pictures = 0, turns = R.RING.turns, over = 0; const took = [], late = [], lags = [], fine = [], steps = [];
  const ride = async (ms, keep) => { const end = performance.now() + ms; while (performance.now() < end) { await next(); const now = performance.now(); owed += Math.min(0.25, (now - last) / 1000) * 60; last = now; if (owed < 0.95) continue; const n = Math.max(1, Math.min(3, Math.floor(owed + 0.05))); owed = Math.max(0, Math.min(1, owed - n)); const spent = pic(n); if (keep) { took.push(spent); steps.push(n); late.push(R.RING.late); lags.push(R.RING.lag); fine.push(R.RING.fine); pictures += 1; if (spent > 16.7) over += 1; } } };
  await ride(1500, false); turns = R.RING.turns; cells.length = 0; const t0 = performance.now();
  for (let r = 0; r < 3; r += 1) for (const way of ['zoom-in', 'zoom-out']) for (let n = 0; n < 9; n += 1) { const z = state.visit.zoom; if (way === 'zoom-in' ? z > 0.005 : z < 0.022) en.action(state, way, values, env); await ride(270, true); }
  return { took, late, lags, fine, steps, cells, rings: R.RING.turns - turns, seconds: (performance.now() - t0) / 1000, pictures, over };
}
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage(); page.on('pageerror', (e) => console.log(String(e)));
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' })); await page.goto('http://localhost/');
  await put(page, pack(ROOT, '__new'), '__new');
  const o = await page.evaluate(inPage, { dyes, size, k: +k, p: +p }), at = (a, f) => { const s = [...a].sort((x, y) => x - y); return (s[Math.min(s.length - 1, Math.floor(s.length * f))] ?? 0).toFixed(2); }, say = (a) => `${at(a, 0.5)} / ${at(a, 0.95)} / ${at(a, 1)}`;
  console.log(`Chromium ${browser.version()}, ${size}, HOME ${k} ${p}: ${(o.pictures / o.seconds).toFixed(0)} pictures a second, ${(o.rings / o.seconds).toFixed(0)} rings a second; middle / one in twenty / worst:`);
  console.log(`  ms on the page           ${say(o.took)}, ${o.over} of ${o.pictures} over 16.7`);
  console.log(`  steps till a ring comes  ${say(o.lags)}`);
  console.log(`  steps from its moment    ${say(o.late.map(Math.abs))}`);
  console.log(`  fineness                 least ${at(o.fine, 0)}, one in twenty ${at(o.fine, 0.05)}, middle ${at(o.fine, 0.5)}`);
  console.log(`  ms in a thread           ${say(o.cells.map((c) => c[0]))}; there and back ${say(o.cells.map((c) => c[2]))}`);
  console.log(`  ns a cell                ${say(o.cells.map((c) => (c[0] * 1e6) / c[1]))}; beside that ${say(o.cells.map((c) => c[2] - c[0]))} ms`);
  await browser.close();
})();
