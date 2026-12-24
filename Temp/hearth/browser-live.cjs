/*
 * HEARTH's hand-over as a visitor gets it: Chromium, with the nebulae made by a real thread of their own (`browser.cjs`, `laptop.cjs` and `split.cjs` have none, and draw the old clouds, which the page has not had since
 * NEBULAE). Main (HEARTH off), HEARTH as it was at a commit and HEARTH now, picture by picture in turn, a spiral rolled out of and into again.
 *   node Temp/hearth/browser-live.cjs [--was ea2fafb47] [--rounds 4] [--nth 6] [--screen 384x216]      ms a picture while HEARTH has between a tenth and nine tenths. It judges nothing.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { pack, ROOT } = require('./pack.cjs'), { chromium } = require('playwright'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dyes = Object.fromEntries([...css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
async function inPage({ dyes, codes, rounds, nth, w, h }) {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const make = (name, hearth) => {
    const L = window[`__${name}`], [E, S, O, C, K] = ['engine.ts', 'cyclical/sim.ts', 'cyclical/dive.ts', 'cyclical/cycle.ts', 'knobs.ts'].map(L), D = L('cyclical/def.ts').CYCLICAL_DEF; S.AUTO.on = false; let now = C.CYCLE_EPOCH + 414.3 * 600000; S.CYCLICAL_CLOCK.now = () => now;
    const palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixelFromHex(dyes[n])])), v = K.parseValues(D, { ...D.defaults, cell: 5, detail: 'high', readout: 'off', minutes: 10 }), env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: E.pixel(3, 7, 5) }, px = new Uint32Array(w * h), st = O.omegaEngine.init(env, v);
    const threadOf = (file) => { const url = URL.createObjectURL(new Blob([codes[name], `\n;__${name}('${file}');`], { type: 'text/javascript' })); return () => new Worker(url); };
    const Y = L('starfieldplus/nebula/live.ts'); L('starfieldplus/nebula/helper.ts').nebulaThread.start = threadOf('starfieldplus/nebula/nebula.worker.ts');
    const me = { name, st, O, L, Y, px, by: 0, act: (a) => O.omegaEngine.action(st, a, v, env), pic: () => { me.by = 0; const t = performance.now(); now += 1000 / 60; O.omegaEngine.step(st, v, env); O.omegaEngine.render(st, v, px, palette, env); return performance.now() - t; } };
    L('starfieldplus/hearth.ts').HEARTH.on = hearth; if (hearth) { L('starfieldplus/hearth-helper.ts').hearthThread.start = threadOf('starfieldplus/hearth.worker.ts'); const H = L('starfieldplus/hearth-live.ts'), was = H.hearthNow; H.hearthNow = (...a) => { const r = was(...a); me.by = r.by; return r; }; }
    for (let k = 0; k < 5; k += 1) me.pic(); const m = st.cosmos.cycle.matter, G = L('cyclical/galaxies.ts'); let dot = -1, left = nth;
    for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) { if (st.cosmos.rails.matterIn[i] === 1) continue; const p = O.dotPlace(st.cosmos, i, v); if (p.stage !== 'young' && p.stage !== 'burning') continue; if (G.specOfDot(st.cosmos.cycle, m, i, G.galaxySeed(st.cosmos.u, st.cosmos.n, m, i)).kind === 'spiral' && left-- === 0) dot = i; }
    S.centreOnDot(st.cosmos, dot, S.ZOOM.most); O.dive(st, dot, v, env); for (let k = 0; k < 900 && st.rung !== 'galaxy'; k += 1) me.pic(); return me;
  };
  const sides = [make('off', false), make('was', true), make('now', true)], p = () => sides[2].st.galaxy.outer.p, pics = [];
  const turn = (f, count) => { const row = { by: 0, ms: [0, 0, 0], seen: 0 }; for (let k = 0; k < 3; k += 1) { const j = (f + k) % 3; row.ms[j] = sides[j].pic(); } row.by = sides[2].by; row.seen = sides[0].Y.NEBULAE_SEEN.drawn; if (count) pics.push(row); };
  const roll = async (way, until, count) => { for (let f = 0; f < 260 && !until(); f += 1) { if (f % 9 === 0) for (const s of sides) s.act(way); turn(f, count); if (f % 4 === 3) await wait(0); } };
  await roll('wheel-in', () => p() <= 0, false); for (let f = 0; f < 700; f += 1) { turn(f, false); await wait(f % 3 === 0 ? 8 : 0); }
  const first = sides[0].Y.NEBULAE_SEEN; const had = { drawn: first.drawn, clouds: first.clouds, cells: first.cells, why: first.why };
  await roll('wheel-out', () => p() >= 0.75, false); await roll('wheel-in', () => p() <= 0.05, false);
  for (let r = 0; r < rounds; r += 1) { for (let f = 0; f < 90; f += 1) { turn(f, false); if (f % 4 === 3) await wait(4); } await roll('wheel-out', () => p() >= 0.75, true); for (let f = 0; f < 60; f += 1) { turn(f, true); if (f % 4 === 3) await wait(4); } await roll('wheel-in', () => p() <= 0.05, true); }
  return { pics, had };
}
(async () => {
  const [w, h] = opt('screen', '384x216').split('x').map(Number), browser = await chromium.launch(), page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.setDefaultTimeout(0);
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' })); await page.goto('http://localhost/');
  const codes = { off: pack(ROOT, '__off'), was: pack(opt('was', 'ea2fafb47'), '__was'), now: pack(ROOT, '__now') }; for (const c of Object.values(codes)) await page.addScriptTag({ content: c });
  const { pics, had } = await page.evaluate(inPage, { dyes, codes, rounds: Number(opt('rounds', 4)), nth: Number(opt('nth', 6)), w, h }); await browser.close();
  const q = (a, x) => [...a].sort((b, c) => b - c)[Math.min(a.length - 1, Math.floor(a.length * x))], over = pics.filter((r) => r.by > 0.1 && r.by < 0.9);
  console.log(`LIVE Chromium ${browser.version()}, ${require('node:os').cpus()[0].model.trim()}, ${w} x ${h}: among the arms ${had.drawn} nebulae drawn of ${had.clouds} (${had.cells} cells) ${had.why}`);
  for (const [title, list] of [['in the hand-over', over], ['  of it, up to 0.35', over.filter((r) => r.by < 0.35)], ['the whole roll', pics]]) { const base = [0.5, 0.95].map((x) => q(list.map((r) => r.ms[0]), x)); ['main', 'was', 'now'].forEach((n, k) => { const v = list.map((r) => r.ms[k]), g = [0.5, 0.95, 1].map((x) => q(v, x)); console.log(`LIVE ${title.padEnd(20)} ${String(list.length).padStart(4)} ${n.padEnd(5)} ${g.map((x) => x.toFixed(1).padStart(5)).join(' /')}   times main ${g.slice(0, 2).map((x, j) => (x / base[j]).toFixed(2)).join(' / ')}`); }); }
  if (errors.length || had.drawn === 0) { console.log(`LIVE RED ${errors.join(' ') || 'no nebula was drawn'}`); process.exit(1); }
})();
