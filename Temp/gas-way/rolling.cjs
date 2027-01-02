// @serial: measures speed. ONE STRETCH OF THE WAY in Chromium, rolled in and out over and over: ms a picture (step and drawing), the middle / one in twenty / the worst; and what of it goes where.
//   node Temp/gas-way/rolling.cjs [600x323] [from 0.04] [to 0.01] [rounds 4] [--old <another copy's folder>] [k p]        off (today's), on, and on as the other copy has it, in turns. Under a minute.
'use strict';
setTimeout(() => process.exit(3), 150_000).unref();
const fs = require('node:fs'), path = require('node:path'), { pack, ROOT } = require('../hearth/pack.cjs'), { chromium } = require('./chrome.cjs'), { put } = require('./real.cjs');
const args = process.argv.slice(2), at = args.indexOf('--old'), old = at >= 0 ? args.splice(at, 2)[1] : null, [size = '600x323', from = '0.04', to = '0.01', rounds = '4', k = '7', p = '3'] = args;
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dyes = Object.fromEntries([...css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
async function inPage({ dyes, size, from, to, rounds, k, p, names }) {
  const [w, h] = size.split('x').map(Number), sides = []; let made = null;
  for (const [name, on] of names) {
    const L = window[name]; try { L('starfieldplus/gas/rings.ts'); L.rings = true; } catch { L.rings = false; } const E = L('engine.ts'), G = L('starfieldplus/gas/way.ts').GAS_WAY, S = L('starfieldplus/sim.ts'), K = L('knobs.ts'), SEE = L('seeing/looking.ts'), HELP = L('starfieldplus/gas/helper.ts'), V = L('starfieldplus/gas/live.ts');
    L('starfieldplus/hearth.ts').HEARTH.on = false;
    const palette = Object.fromEntries(E.DYES.filter((n) => dyes[n]).map((n) => [n, E.pixelFromHex(dyes[n])])), env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: E.pixel(18, 8, 14) };
    const values = K.parseValues(L('cyclical/def.ts').CYCLICAL_DEF, { music: 0, moments: 0, detail: 'high', twinkle: 0, colours: 'true' }), px = new Uint32Array(w * h), en = S.starfieldplusEngine, spent = {};
    if (on) for (const [file, fn] of [['skin.ts', 'tend'], [L.rings ? 'rings.ts' : 'near.ts', 'tendRing'], ['draw.ts', 'drawGas'], ['draw.ts', 'drawGasRing']]) { const m = L(`starfieldplus/gas/${file}`), was = m[fn]; m[fn] = (...a) => { const t = performance.now(), r = was(...a); spent[fn] = (spent[fn] ?? 0) + performance.now() - t; return r; }; }
    G.on = on; const state = L('cyclical/dive.ts').galaxyOf(L('cyclical/galaxies.ts').HOME_SEED, env);
    const pic = () => { G.on = on; for (const f in spent) spent[f] = 0; const t = performance.now(); en.step(state, values, env); SEE.seeThrough(values); px.fill(0); en.render(state, values, px, palette, env); SEE.seeThrough(null); return performance.now() - t; };
    pic(); S.goTo(state, k, values, p); for (let n = 0; n < 900 && state.visit.arrive < 1; n += 1) pic();
    if (on) { const one = V.gasKnown(state.systems, k, p); if (made === null) { const hand = L('starfieldplus/gas/hand.ts').gasHand((m) => (made = m)); hand.take(one); while (hand.goOn()); } HELP.keep(one.key, L('starfieldplus/gas/skin.ts').makeSkin(made.air, made.curls, made.whole)); }
    sides.push({ on, state, pic, spent, act: (what) => { G.on = on; en.action(state, what, values, env); }, took: [], places: {}, rest: [], parts: {}, slow: [] });
  }
  for (const s of sides) for (let n = 0; n < 130; n += 1) s.pic();
  for (const s of sides) { s.state.visit.zoom = from; for (let n = 0; n < 60; n += 1) s.pic(); }
  // (Each round: in by rolls, a rest, out by rolls, a rest; the sides in turns, a roll each. A roll every 12 pictures.)
  for (let r = 0; r < rounds; r += 1) for (const way of ['zoom-in', 'zoom-out']) {
    for (let n = 0; n < 12; n += 1) for (const s of sides) {
      const z = s.state.visit.zoom; if (way === 'zoom-in' ? z > to : z < from) s.act(way); else if (n > 9) continue;
      for (let i = 0; i < 12; i += 1) { const ms = s.pic(); if (s.on) await new Promise(requestAnimationFrame); if (r === 0) continue; s.took.push(ms); (s.places[`${way} ${n} ${i}`] ??= []).push(ms); for (const f in s.spent) (s.parts[f] ??= []).push(s.spent[f]); s.slow.push([ms, s.state.visit.shown, way, ...Object.values(s.spent)]); }
    }
    for (const s of sides) for (let i = 0; i < 30; i += 1) { const ms = s.pic(); if (s.on) await new Promise(requestAnimationFrame); if (i > 9 && r > 0) s.rest.push(ms); }
    await new Promise((d) => setTimeout(d, 5));
  }
  return sides.map(({ on, took, places, rest, parts, slow }) => ({ on, took, each: Object.values(places).map((a) => a.sort((x, y) => x - y)[a.length >> 1]), rest, parts, slow: slow.sort((a, b) => b[0] - a[0]).slice(0, 10) }));
}
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage(); page.on('pageerror', (e) => console.log(String(e)));
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' })); await page.goto('http://localhost/');
  await put(page, pack(ROOT, '__new'), '__new'); if (old) await put(page, pack(path.resolve(old), '__old'), '__old');
  const names = [['__new', false], ['__new', true], ...(old ? [['__old', true]] : [])], said = ['off (today)', 'on', 'on, the other copy'];
  // (One copy of the code can hold but one world's switch and rings: off and on share it, each setting the switch before its picture.)
  // (A cloud machine is lent out to others too: how much of its time was taken meanwhile, by its own count, and how fast it does a fixed sum before and after.)
  const cpu = () => fs.readFileSync('/proc/stat', 'utf8').split('\n')[0].trim().split(/\s+/).slice(1).map(Number), sum = () => { const all = []; for (let k = 0; k < 60; k += 1) { const t = performance.now(); let z = 0; for (let i = 0; i < 2e6; i += 1) z = (z * 31 + i) | 0; all.push(performance.now() - t + z * 0); } all.sort((a, b) => a - b); return `${all[30].toFixed(1)} / ${all[57].toFixed(1)}`; };
  const was = cpu(), before = sum();
  const out = await page.evaluate(inPage, { dyes, size, from: +from, to: +to, rounds: +rounds + 1, k: +k, p: +p, names });
  const say = (a) => { const s = [...a].sort((x, y) => x - y); return [s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]].map((v) => (v ?? 0).toFixed(1).padStart(5)).join(' /'); };
  console.log(`Chromium ${browser.version()}, ${size}, HOME ${k} ${p}, zoom ${from} to ${to} and back, ${rounds} times: ms a picture, middle / one in twenty / worst`);
  const now = cpu(), gone = now.map((v, i) => v - was[i]), total = gone.reduce((a, b) => a + b, 0);
  console.log(`(taken by others: ${((100 * (gone[7] ?? 0)) / total).toFixed(1)}% of the machine; a fixed sum before ${before}, after ${sum()} ms)`);
  for (const [n, s] of out.entries()) { console.log(`${said[n].padEnd(20)} rolling ${say(s.took)}   at rest ${say(s.rest)}\n${''.padEnd(20)}   each picture of the ride by its middle over the rounds: ${say(s.each)}`); for (const f in s.parts) console.log(`${''.padEnd(20)}   ${f.padEnd(9)} ${say(s.parts[f])}`); if (s.on && args.length >= 0) console.log(`${''.padEnd(20)}   slowest: ${s.slow.slice(0, 6).map((q) => `${q[0].toFixed(0)} at ${q[1].toFixed(4)} ${q[2].slice(5)} (${q.slice(3).map((v) => v.toFixed(0)).join(' ')})`).join(', ')}`); }
  await browser.close();
})();
