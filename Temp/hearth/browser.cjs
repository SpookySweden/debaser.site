/*
 * HEARTH's proof 6, a real browser: the code before this lane beside HEARTH on, in turns, in Chromium: into a galaxy met for the first time, its gas run by a real helper thread and arriving,
 * whole, and rolled in and out. No more pictures may take over 16.7 ms than main's own do (the rolls flown five times, each picture by the least of its tries; the meeting three times, the quietest).
 *   node Temp/hearth/browser.cjs [--kind spiral] [--old 481d8d64] [--glow 0.1: DOTS AND GLOW on, with so much of it; -1: by its law] [--plant]   (`--plant`: a drawing thirty times over, which must be caught)
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { pack, ROOT } = require('./pack.cjs'), { chromium } = require('playwright');
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, plant = process.argv.includes('--plant');
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dyes = Object.fromEntries([...css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
async function inPage({ dyes, kind, code, plant, glow }) {
  const make = (L, hearth) => {
    const [E, S, O, C, K] = ['engine.ts', 'cyclical/sim.ts', 'cyclical/dive.ts', 'cyclical/cycle.ts', 'knobs.ts'].map(L), D = L('cyclical/def.ts').CYCLICAL_DEF; S.AUTO.on = false; let now = C.CYCLE_EPOCH + 414.3 * 600000; S.CYCLICAL_CLOCK.now = () => now;
    const palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixelFromHex(dyes[n])])), v = K.parseValues(D, { ...D.defaults, cell: 5, detail: 'high', readout: 'off', minutes: 10 }), w = 384, h = 216, env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: E.pixel(3, 7, 5) }, px = new Uint32Array(w * h), st = O.omegaEngine.init(env, v);
    if (hearth) { L('starfieldplus/hearth.ts').HEARTH.on = true; if (glow !== null) { const G = L('cyclical/glow.ts'); G.GLOW.on = true; if (glow >= 0) G.glowIn = () => ({ gas: glow / 2, dust: glow / 2, glow }); } const url = URL.createObjectURL(new Blob([code, "\n;__new('starfieldplus/hearth.worker.ts');"], { type: 'text/javascript' })); L('starfieldplus/hearth-helper.ts').hearthThread.start = () => new Worker(url); if (plant) { const H = L('starfieldplus/hearth.ts'), was = H.drawDisc; H.drawDisc = (...a) => { for (let k = 0; k < 30; k += 1) was(...a); }; } }
    const me = { st, O, L, act: (a) => O.omegaEngine.action(st, a, v, env), pic: () => { const t = performance.now(); now += 1000 / 60; O.omegaEngine.step(st, v, env); O.omegaEngine.render(st, v, px, palette, env); return performance.now() - t; } };
    for (let k = 0; k < 5; k += 1) me.pic();
    const m = st.cosmos.cycle.matter, G = L('cyclical/galaxies.ts'); let dot = -1; for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) { if (st.cosmos.rails.matterIn[i] === 1) continue; const p = O.dotPlace(st.cosmos, i, v); if (p.stage !== 'young' && p.stage !== 'burning') continue; const seed = G.galaxySeed(st.cosmos.u, st.cosmos.n, m, i); if (G.specOfDot(st.cosmos.cycle, m, i, seed).kind === kind) dot = i; }
    S.centreOnDot(st.cosmos, dot, S.ZOOM.most); O.dive(st, dot, v, env); for (let k = 0; k < 900 && st.rung !== 'galaxy'; k += 1) me.pic(); return me;
  };
  const sides = [make(window.__old, false), make(window.__new, true)], legs = {}, note = (leg, k, ms) => ((legs[leg] ??= [[], []])[k].push(ms)), breathe = () => new Promise((r) => setTimeout(r, 0));
  const run = async (leg, many, each) => { for (let f = 0; f < many; f += 20) for (const k of [0, 1]) { for (let j = f; j < f + 20; j += 1) { each(sides[k], j); note(leg, k, sides[k].pic()); } await breathe(); } };
  // (The page has been open a while: its code has run.)
  await run('warming, not counted', 200, (s, j) => { if (j % 9 === 0) s.act(j < 100 ? 'wheel-in' : 'wheel-out'); });
  const live = window.__new('starfieldplus/hearth-live.ts'), help = window.__new('starfieldplus/hearth-helper.ts'); let came = 0;
  const { seed } = sides[1].st; for (let t = 0; t < 200 && help.gasAsked(seed); t += 1) await new Promise((r) => setTimeout(r, 50));
  // Met for the first time: forgotten, what its first picture needs made ahead with the galaxy (as `galaxies.ts` does), its gas asked of the real thread again, and arriving. Three times: the quietest counts.
  const over = (l) => l.filter((v) => v > 16.7).length; let met = [null, null];
  for (let round = 0; round < 3; round += 1) {
    live.forgetHearth(); help.endHearth(); { const it = live.hearthSteps(kind, seed, sides[1].st.galaxy); while (!it.next().done); }
    const t0 = performance.now(), now = [[], []]; let more = 0;
    for (let f = 0; f < 900 && more < 200; f += 20) { for (const k of [0, 1]) { for (let j = 0; j < 20; j += 1) now[k].push(sides[k].pic()); await new Promise((r) => setTimeout(r, 20)); } if (kind !== 'spiral' || !help.gasAsked(seed)) { if (more === 0) came = performance.now() - t0; more += 20; } }
    met = met.map((was, k) => (was === null || over(now[k]) < over(was) ? now[k] : was));
  }
  legs['met first, its gas arriving'] = met;
  // The same rolls five times over; each picture is judged by the least of its tries, or a busy machine's own long ones would speak for both.
  const best = {}; for (let round = 0; round < 5; round += 1) {
    for (const leg of ['rolling in', 'rolling out', 'whole, at rest']) for (const k of [0, 1]) { const s = sides[k], list = ((best[leg] ??= [[], []])[k]); for (let j = 0; j < (leg === 'whole, at rest' ? 60 : 170); j += 1) { if (leg === 'rolling in' && j % 9 === 0 && s.st.galaxy.outer.p > 0.1) s.act('wheel-in'); if (leg === 'rolling out' && j % 9 === 0 && s.st.galaxy.outer.p < 0.7) s.act('wheel-out'); const ms = s.pic(); list[j] = Math.min(list[j] ?? Infinity, ms); } await breathe(); }
  }
  Object.assign(legs, best);
  return { legs, came };
}
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' })); await page.goto('http://localhost/');
  const code = pack(ROOT, '__new'); await page.addScriptTag({ content: pack(opt('old', '481d8d64'), '__old') }); await page.addScriptTag({ content: code });
  const kind = opt('kind', 'spiral'), { legs, came } = await page.evaluate(inPage, { dyes, kind, code, plant, glow: opt('glow') === undefined ? null : Number(opt('glow')) }); await browser.close();
  const say = (a) => { const s = [...a].sort((p, q) => p - q); return `${[s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]].map((v) => v.toFixed(1).padStart(5)).join(' /')} (${s.filter((v) => v > 16.7).length} of ${s.length})`; };
  console.log(`${kind}, Chromium ${browser.version()}, ${require('node:os').cpus()[0].model.trim()}, 384 x 216; its gas came ${kind === 'spiral' ? `after ${(came / 1000).toFixed(1)} s, from a thread of its own` : '(it has none to run)'}\n${''.padEnd(30)}${'before'.padEnd(36)}HEARTH`); let bad = 0;
  for (const [leg, [a, b]] of Object.entries(legs)) { console.log(`${leg.padEnd(30)}${say(a).padEnd(36)}${say(b)}`); if (/not counted/.test(leg)) continue; const over = (l) => l.filter((v) => v > 16.7).length; if (over(b) > over(a)) bad += 1; }
  if (kind === 'spiral' && came === 0) { bad += 1; console.log('its gas never came'); } if (errors.length) { bad += 1; console.log(errors.join('\n')); }
  console.log(bad ? `RED: ${bad}` : 'PASS'); process.exit(bad ? 1 : 0);
})();
