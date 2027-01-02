// @serial: measures speed. ONE STRETCH OF THE WAY in Chromium with the windows' real thread (`gas/rows.ts`), rolled in and out: today's page, the way as another copy has it, the way as here, a roll each in turns, a picture to a screen's own beat.
//   node Temp/gas-way/stretches.cjs <ball|belts|streets|towers|from-to> [k p] [--old <the other copy>] [--rounds 3] [--size 600x323] [--profile: by the browser's own profiler, this copy alone: where the ms go]
// ms a picture (step and drawing), middle / one in twenty / worst, and how many took over 35: of every picture; and by the work: each picture of the ride by its middle over the rounds (what else the machine did falls out). Under a minute.
'use strict';
setTimeout(() => process.exit(3), 170_000).unref();
const fs = require('node:fs'), path = require('node:path'), { pack, ROOT } = require('../hearth/pack.cjs'), { chromium } = require('./chrome.cjs');
const args = process.argv.slice(2), take = (name, or) => { const at = args.indexOf(name); return at < 0 ? or : args.splice(at, 2)[1]; }, flag = (name) => { const at = args.indexOf(name); if (at >= 0) args.splice(at, 1); return at >= 0; };
const old = take('--old', null), rounds = +take('--rounds', '3'), size = take('--size', '600x323'), profile = flag('--profile'), [what = 'belts', k = '7', p = '3'] = args;
const [from, to] = ({ ball: '0.8-0.3', belts: '0.3-0.1', streets: '0.1-0.03', towers: '0.03-0.006' }[what] ?? what).split('-').map(Number);
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dyes = Object.fromEntries([...css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
function begin({ dyes, size, from, k, p, names }) {
  const [w, h] = size.split('x').map(Number), sides = []; let made = null;
  for (const [name, on] of names) {
    const L = window[name], E = L('engine.ts'), G = L('starfieldplus/gas/way.ts').GAS_WAY, S = L('starfieldplus/sim.ts'), K = L('knobs.ts'), SEE = L('seeing/looking.ts'), HELP = L('starfieldplus/gas/helper.ts'), V = L('starfieldplus/gas/live.ts');
    for (const [file, own, hand] of [['rows.ts', 'rowsThread', 'rows-hand.ts:rowsHand'], ['rings.ts', 'ringThread', 'ring-hand.ts:ringHand']]) {
      let T; try { T = L(`starfieldplus/gas/${file}`)[own]; } catch { continue; }
      if (T === undefined || T.start !== null) continue;
      const [f, fn] = hand.split(':'), url = URL.createObjectURL(new Blob([`${window.CODE[name].replaceAll('window.', 'self.')};{const take=self.${name}('starfieldplus/gas/${f}').${fn}((m)=>self.postMessage(m,m.room===null?[]:[m.room]));self.onmessage=(e)=>take(e.data);}`], { type: 'text/javascript' }));
      T.start = () => new Worker(url);
    }
    L('starfieldplus/hearth.ts').HEARTH.on = false; G.on = on;
    const palette = Object.fromEntries(E.DYES.filter((n) => dyes[n]).map((n) => [n, E.pixelFromHex(dyes[n])])), env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: E.pixel(18, 8, 14) };
    const values = K.parseValues(L('cyclical/def.ts').CYCLICAL_DEF, { music: 0, moments: 0, detail: 'high', twinkle: 0, colours: 'true' }), px = new Uint32Array(w * h), en = S.starfieldplusEngine, state = L('cyclical/dive.ts').galaxyOf(L('cyclical/galaxies.ts').HOME_SEED, env);
    const pic = () => { G.on = on; const t = performance.now(); en.step(state, values, env); SEE.seeThrough(values); px.fill(0); en.render(state, values, px, palette, env); SEE.seeThrough(null); return performance.now() - t; };
    pic(); S.goTo(state, k, values, p); for (let n = 0; n < 900 && state.visit.arrive < 1; n += 1) pic();
    if (on) { const one = V.gasKnown(state.systems, k, p); if (made === null) { const hand = L('starfieldplus/gas/hand.ts').gasHand((m) => (made = m)); hand.take(one); while (hand.goOn()); } HELP.keep(one.key, L('starfieldplus/gas/skin.ts').makeSkin(made.air, made.curls, made.whole)); }
    sides.push({ on, state, pic, act: (way) => { G.on = on; en.action(state, way, values, env); }, took: [], places: {} });
  }
  const beat = () => new Promise(requestAnimationFrame);
  window.SIDES = sides;
  window.WARM = async () => { for (const s of sides) { for (let n = 0; n < 125; n += 1) s.pic(); s.state.visit.zoom = from; for (let n = 0; n < 60; n += 1) { s.pic(); if (s.on) await beat(); } } };
  window.RIDE = async (rounds, to, keep) => {
    for (let r = 0; r < rounds; r += 1) for (const way of ['zoom-in', 'zoom-out']) {
      const ends = (s) => (way === 'zoom-in' ? s.state.visit.zoom <= to : s.state.visit.zoom >= from);
      for (let n = 0; n < 40 && sides.some((s) => !ends(s)); n += 1) for (const s of sides) { if (ends(s)) continue; s.act(way); for (let i = 0; i < 10; i += 1) { await beat(); const ms = s.pic(); if (keep) { s.took.push(ms); (s.places[`${way} ${n} ${i}`] ??= []).push(ms); } } }
      for (const s of sides) for (let i = 0; i < 10; i += 1) { await beat(); s.pic(); }
    }
  };
}
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage(); page.on('pageerror', (e) => console.log(String(e)));
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' })); await page.goto('http://localhost/');
  for (const [root, as] of [[ROOT, '__new'], ...(old && !profile ? [[path.resolve(old), '__old']] : [])]) { const code = pack(root, as); await page.addScriptTag({ content: code }); await page.evaluate(([as, code]) => { (window.CODE ??= {})[as] = code; }, [as, code]); }
  const names = profile ? [['__new', true]] : [['__new', false], ...(old ? [['__old', true]] : []), ['__new', true]], said = ['today', ...(old ? ['the way, before'] : []), 'the way, here'];
  await page.evaluate(begin, { dyes, size, from, k: +k, p: +p, names }); await page.evaluate(() => window.WARM());
  const ride = (n, keep) => page.evaluate(([n, to, keep]) => window.RIDE(n, to, keep), [n, to, keep]); await ride(1, false);
  const say = (a) => { const s = [...a].sort((x, y) => x - y); return [s[s.length >> 1], s[Math.floor(s.length * 0.95)], s[s.length - 1]].map((v) => (v ?? 0).toFixed(1).padStart(5)).join(' /'); };
  if (!profile) {
    await ride(rounds, true);
    const out = await page.evaluate(() => window.SIDES.map(({ took, places }) => ({ took, each: Object.values(places).map((a) => a.sort((x, y) => x - y)[a.length >> 1]) }))); await browser.close();
    for (const [n, s] of out.entries()) console.log(`${what.padEnd(8)} HOME ${k} ${p}  ${said[n].padEnd(16)} every picture ${say(s.took)}    by the work ${say(s.each)}    over 35 ms: ${s.took.filter((ms) => ms > 35).length} of ${s.took.length}`);
    return;
  }
  const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start'); await ride(2, true);
  const { profile: seen } = await cdp.send('Profiler.stop'), took = await page.evaluate(() => window.SIDES[0].took); await browser.close();
  const by = new Map(seen.nodes.map((n) => [n.id, n])), up = new Map(), own = {}, all = {}, N = took.length, name = (n) => `${n.callFrame.functionName || 'anonymous'}:${n.callFrame.lineNumber + 1}`; for (const n of seen.nodes) for (const c of n.children ?? []) up.set(c, n.id);
  for (let i = 0; i < seen.samples.length; i += 1) { const dt = seen.timeDeltas[i] / 1000 / N; let id = seen.samples[i]; const f0 = name(by.get(id)), met = new Set(); own[f0] = (own[f0] ?? 0) + dt; for (; id !== undefined; id = up.get(id)) { const f = name(by.get(id)); if (!met.has(f)) { met.add(f); all[f] = (all[f] ?? 0) + dt; } } }
  console.log(`${what} HOME ${k} ${p}, ${size}, ${N} pictures: ${say(took)} (watched, so a little slow). ms a picture, whole and own:`);
  const top = (o) => Object.entries(o).filter(([f]) => !/^\((root|program|idle)|RIDE|pic:|begin|evaluate|^anonymous:1$/.test(f)).sort((a, b) => b[1] - a[1]), a = top(all), b = top(own);
  for (let i = 0; i < 44; i += 1) console.log(`${(a[i]?.[1] ?? 0).toFixed(2).padStart(6)} ${(a[i]?.[0] ?? '').padEnd(30)} | ${(b[i]?.[1] ?? 0).toFixed(2).padStart(6)} ${b[i]?.[0] ?? ''}`);
})();
