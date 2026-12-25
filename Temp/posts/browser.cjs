/*
 * THE POSTS in Chromium, with the nebulae and the gas on threads of their own, as a visitor gets them: POSTS off (that is main, HEARTH on) beside POSTS on, picture by picture in turn, one spiral: from the post down
 * among its arms and back.   node Temp/posts/browser.cjs [--screen 384x216] [--rounds 3] [--nth 6] [--only off] [--stages]
 * The bar: the middle picture and one in twenty no more than a twentieth over main's, and no picture over 16.7 ms that isn't on main (each picture by the least of its rounds).
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { pack, ROOT } = require('../hearth/pack.cjs'), { chromium } = require('playwright'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dyes = Object.fromEntries([...css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
async function inPage({ dyes, code, rounds, nth, w, h, only, stages }) {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), names = only ? [only] : ['off', 'on'], spent = {};
  const make = (name) => {
    const F = new Function(`${code};return __one;`)(), L = F, [E, S, O, C, K] = ['engine.ts', 'cyclical/sim.ts', 'cyclical/dive.ts', 'cyclical/cycle.ts', 'knobs.ts'].map(L), D = L('cyclical/def.ts').CYCLICAL_DEF; S.AUTO.on = false; let now = C.CYCLE_EPOCH + 414.3 * 600000; S.CYCLICAL_CLOCK.now = () => now;
    const palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixelFromHex(dyes[n])])), v = K.parseValues(D, { ...D.defaults, cell: 5, detail: 'high', readout: 'off', minutes: 10 }), env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: E.pixel(3, 7, 5) }, px = new Uint32Array(w * h), st = O.omegaEngine.init(env, v);
    const threadOf = (file) => { const url = URL.createObjectURL(new Blob([code, `\n;__one('${file}');`], { type: 'text/javascript' })); return () => new Worker(url); };
    L('starfieldplus/nebula/helper.ts').nebulaThread.start = threadOf('starfieldplus/nebula/nebula.worker.ts'); L('starfieldplus/hearth.ts').HEARTH.on = true; L('starfieldplus/hearth-helper.ts').hearthThread.start = threadOf('starfieldplus/hearth.worker.ts');
    let P = null; try { P = L('starfieldplus/posts.ts'); P.POSTS.on = name === 'on'; if (P.GALAXY_MAP) P.GALAXY_MAP.on = name === 'on'; } catch { /* no posts in this tree */ }
    const me = { name, st, L, env, act: (a) => O.omegaEngine.action(st, a, v, env), pic: () => { const t = performance.now(); now += 1000 / 60; O.omegaEngine.step(st, v, env); O.omegaEngine.render(st, v, px, palette, env); return performance.now() - t; } };
    if (stages) { spent[name] = {}; for (const [file, fn] of stages) { let M; try { M = L(file); } catch { continue; } const was = M[fn]; if (typeof was !== 'function') continue; Object.defineProperty(M, fn, { value: (...a) => { const t = performance.now(), r = was(...a); spent[name][fn] = (spent[name][fn] ?? 0) + performance.now() - t; return r; } }); } }
    for (let k = 0; k < 5; k += 1) me.pic(); const m = st.cosmos.cycle.matter, G = L('cyclical/galaxies.ts'); let dot = -1, left = nth;
    for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) { if (st.cosmos.rails.matterIn[i] === 1) continue; const p = O.dotPlace(st.cosmos, i, v); if (p.stage !== 'young' && p.stage !== 'burning') continue; if (G.specOfDot(st.cosmos.cycle, m, i, G.galaxySeed(st.cosmos.u, st.cosmos.n, m, i)).kind === 'spiral' && left-- === 0) dot = i; }
    S.centreOnDot(st.cosmos, dot, S.ZOOM.most); O.dive(st, dot, v, env); for (let k = 0; k < 900 && st.rung !== 'galaxy'; k += 1) me.pic(); env.pointer = { x: w * 0.55, y: h * 0.52, down: false }; return me;
  };
  const sides = names.map(make), W = sides.map((s) => s.L('starfieldplus/whereabouts.ts')), far = () => { const c = W[0].galaxyCameraOf(sides[0].st.galaxy); return Math.hypot(c.x, c.y, c.z) / sides[0].st.galaxy.portrait.radius; };
  const legs = {}, turn = (f, leg, j) => { for (let k = 0; k < sides.length; k += 1) { const s = (f + k) % sides.length, ms = sides[s].pic(); if (leg) { const l = ((legs[leg] ??= sides.map(() => []))[s]); l[j] = Math.min(l[j] ?? Infinity, ms); } } };
  for (let k = 0; k < 30 && far() > 1.7; k += 1) { for (const s of sides) s.act('wheel-in'); for (let j = 0; j < 9; j += 1) turn(j); await wait(2); }
  for (let f = 0; f < 200; f += 1) { turn(f); if (f % 3 === 0) await wait(6); }
  const go = async (leg, way) => { let j = 0; for (let r = 0; r < 9; r += 1) { for (const s of sides) s.act(way); for (let f = 0; f < 12; f += 1, j += 1) turn(j, leg, j); await wait(0); } };
  for (let r = 0; r < 2; r += 1) { await go(null, 'wheel-in'); for (let f = 0; f < 90; f += 1) { turn(f); if (f % 3 === 0) await wait(4); } await go(null, 'wheel-out'); for (let f = 0; f < 80; f += 1) turn(f); }
  for (const s of names) for (const k of Object.keys(spent[s] ?? {})) spent[s][k] = 0; let many = 0;
  for (let r = 0; r < rounds; r += 1) { await go('down', 'wheel-in'); for (let f = 0; f < 80; f += 1) { turn(f, 'at rest among the arms', f); if (f % 8 === 0) await wait(2); } await go('up', 'wheel-out'); for (let f = 0; f < 80; f += 1) { turn(f, 'at rest at the post', f); if (f % 8 === 0) await wait(2); } many += 376; }
  for (const s of names) for (const k of Object.keys(spent[s] ?? {})) spent[s][k] /= many;
  return { legs, names, spent };
}
(async () => {
  const [w, h] = opt('screen', '384x216').split('x').map(Number), browser = await chromium.launch(), page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.setDefaultTimeout(0);
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' })); await page.goto('http://localhost/');
  const code = pack(ROOT, '__one'), STAGES = [['starfieldplus/draw-behind.ts', 'drawBehind'], ['starfieldplus/hearth-live.ts', 'hearthNow'], ['starfieldplus/hearth.ts', 'drawDisc'], ['starfieldplus/body.ts', 'drawBody'], ['starfieldplus/nebula/live.ts', 'drawNebulae'], ['starfieldplus/nebulae.ts', 'drawWisps'], ['starfieldplus/draw-sparkle.ts', 'drawSparkle'], ['starfieldplus/draw-systems.ts', 'drawSystems'], ['starfieldplus/posts-haze.ts', 'drawHaze'], ['starfieldplus/posts-haze.ts', 'drawGrainsIn']];
  const { legs, names, spent } = await page.evaluate(inPage, { dyes, code, rounds: Number(opt('rounds', 3)), nth: Number(opt('nth', 6)), w, h, only: opt('only', null), stages: process.argv.includes('--stages') ? STAGES : null }); const v = browser.version(); await browser.close();
  const q = (a, x) => [...a].sort((b, c) => b - c)[Math.min(a.length - 1, Math.floor(a.length * x))]; let bad = 0; console.log(`Chromium ${v}, ${require('node:os').cpus()[0].model.trim()}, ${w} x ${h}`);
  for (const [leg, each] of Object.entries(legs)) { const at = each.map((l) => [q(l, 0.5), q(l, 0.95), Math.max(...l), l.filter((x) => x > 16.7).length]); console.log(`  ${leg.padEnd(24)}${at.map((a, k) => `${names[k]} ${a.slice(0, 3).map((x) => x.toFixed(1)).join(' / ')} (${a[3]} over 16.7)`).join('   ')}${at.length > 1 ? `   times main ${(at[1][0] / at[0][0]).toFixed(2)}, ${(at[1][1] / at[0][1]).toFixed(2)}${at[1][0] > 1.05 * at[0][0] || at[1][1] > 1.05 * at[0][1] || at[1][3] > at[0][3] ? '  OVER' : ''}` : ''}`); if (at.length > 1 && (at[1][0] > 1.05 * at[0][0] || at[1][1] > 1.05 * at[0][1] || at[1][3] > at[0][3])) bad += 1; }
  if (process.argv.includes('--each')) for (const leg of ['down', 'up']) for (let k = 0; k < 9; k += 1) console.log(`  ${leg} roll ${k + 1}: ${legs[leg].map((l, s) => `${names[s]} ${q(l.slice(k * 12, k * 12 + 12), 0.5).toFixed(1)} / ${Math.max(...l.slice(k * 12, k * 12 + 12)).toFixed(1)}`).join('   ')}`);
  for (const [n, s] of Object.entries(spent)) console.log(`  ${n}, ms a picture over all: ${Object.entries(s).map(([k, x]) => `${k} ${x.toFixed(2)}`).join(', ')}`);
  if (errors.length) { console.log(errors.slice(0, 3).join('\n')); bad += 1; } console.log(bad ? `OVER in ${bad}` : 'WITHIN'); process.exit(bad ? 1 : 0);
})();
