// @serial: measures speed. In Chromium, GAS_WAY off (main's own picture, cell for cell: the check says so) beside on, in turns, down a giant and at rest. node Temp/gas-way/browser.cjs [600x323] [k p]
// ms a picture (step and drawing): the middle / one in twenty / the worst. The air comes from a real helper thread first, and how long that took is said.
'use strict';
setTimeout(() => process.exit(3), 170_000).unref();
const fs = require('node:fs'), path = require('node:path'), { pack, ROOT } = require('../hearth/pack.cjs'), { chromium } = require('./chrome.cjs'), { put } = require('./real.cjs');
const [size = '600x323', k = '7', p = '3'] = process.argv.slice(2);
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dyes = Object.fromEntries([...css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
async function inPage({ dyes, size, k, p, code }) {
  const [w, h] = size.split('x').map(Number), L = window.__new;
  const E = L('engine.ts'), O = L('cyclical/dive.ts'), G = L('cyclical/galaxies.ts'), S = L('starfieldplus/sim.ts'), D = L('cyclical/def.ts').CYCLICAL_DEF, K = L('knobs.ts'), W = L('starfieldplus/gas/way.ts').GAS_WAY, T = L('starfieldplus/gas/helper.ts'), V = L('starfieldplus/gas/live.ts'), SEE = L('seeing/looking.ts');
  L('starfieldplus/hearth.ts').HEARTH.on = false;
  const palette = Object.fromEntries(E.DYES.filter((n) => dyes[n]).map((n) => [n, E.pixelFromHex(dyes[n])])), env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: E.pixel(18, 8, 14) };
  const values = K.parseValues(D, { music: 0, moments: 0, detail: 'high', twinkle: 0, colours: 'true' }), px = new Uint32Array(w * h), en = S.starfieldplusEngine;
  T.gasThread.start = () => new Worker(URL.createObjectURL(new Blob([`${code};{const h=self.__new('starfieldplus/gas/hand.ts').gasHand((m)=>self.postMessage(m));let going=false;const on=()=>{going=h.goOn();if(going)setTimeout(on,0)};self.onmessage=(e)=>{h.take(e.data);if(!going){going=true;setTimeout(on,0)}}}`], { type: 'text/javascript' })));
  const pic = (s) => { W.on = s.on; const t = performance.now(); en.step(s.state, values, env); SEE.seeThrough(values); px.fill(0); en.render(s.state, values, px, palette, env); SEE.seeThrough(null); return performance.now() - t; };
  const sides = [false, true].map((on) => { W.on = on; const state = O.galaxyOf(G.HOME_SEED, env), s = { on, state }; pic(s); S.goTo(state, k, values, p); for (let n = 0; n < 900 && state.visit.arrive < 1; n += 1) pic(s); return s; });
  const t0 = performance.now(), one = V.gasKnown(sides[1].state.systems, k, p); let came = null, late = 0;
  while (performance.now() - t0 < 40000 && came === null) { for (let n = 0; n < 10; n += 1) { const ms = pic(sides[1]); if (ms > 50) late += 1; } await new Promise((r) => setTimeout(r, 30)); if (T.skinOf(one) !== null) came = performance.now() - t0; }
  for (let n = 0; n < 190; n += 1) for (const s of sides) pic(s);
  const out = [];
  for (let leg = 0; leg < 7; leg += 1) {
    const took = [[], []], roll = [[], []];
    for (let turn = 0; turn < 3; turn += 1) for (const [n, s] of sides.entries()) for (let i = 0; i < 24; i += 1) { const ms = pic(s); if (s.on) await new Promise(requestAnimationFrame); if (i > 3) took[n].push(ms); }
    out.push([`rest ${sides[1].state.visit.shown.toFixed(4)}`, took]);
    for (let r = 0; r < 4; r += 1) for (const [n, s] of sides.entries()) { W.on = s.on; en.action(s.state, 'zoom-in', values, env); for (let i = 0; i < 12; i += 1) { const ms = pic(s); if (s.on) await new Promise(requestAnimationFrame); if (i > 1) roll[n].push(ms); } }
    out.push(['  rolling on', roll]);
    await new Promise((r) => setTimeout(r, 5));
  }
  return { out, came, late };
}
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage(); page.on('pageerror', (e) => console.log(String(e)));
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' })); await page.goto('http://localhost/');
  const code = pack(ROOT, '__new'); await put(page, code, '__new');
  const { out, came, late } = await page.evaluate(inPage, { dyes, size, k: +k, p: +p, code: code.replaceAll('window.', 'self.') });
  const all = [[], []], say = (a) => { const s = [...a].sort((x, y) => x - y); return [s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]].map((v) => v.toFixed(1).padStart(5)).join(' /'); };
  console.log(`Chromium ${browser.version()}, ${size}, HOME ${k} ${p}; its air came ${came === null ? 'NOT AT ALL' : `after ${(came / 1000).toFixed(1)} s`}, ${late} pictures over 50 ms meanwhile\n${''.padEnd(16)}${'today'.padEnd(24)}the way`);
  for (const [name, t] of out) { console.log(name.padEnd(16) + say(t[0]).padEnd(24) + say(t[1])); all[0].push(...t[0]); all[1].push(...t[1]); }
  console.log('ALL'.padEnd(16) + say(all[0]).padEnd(24) + say(all[1]));
  await browser.close();
})();
