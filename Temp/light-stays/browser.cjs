/*
 * What a picture costs in Chromium, today's page (`--was`, origin/main) beside this one, picture by picture in turn, into a galaxy by the wheel, its clouds and its gas on threads of their own as on the page.
 *   node Temp/light-stays/browser.cjs [--age young|grown|old] [--size 600x323] [--was origin/main] [--rounds 2; 0: the first way in, both pages cold: an old galaxy ends sooner on the way out, so its ride can't be flown twice]    milliseconds: the middle picture, one in twenty, the longest; by where one is. `--parts`: and what its parts take, and where the camera was. `--judge`: ends red over 14 and 18 where today's is under them.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { pack, ROOT } = require('../hearth/pack.cjs'), { chromium } = require('playwright'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dyes = Object.fromEntries([...css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
const AGES = { young: [0.3, ['young', 'burning'], 3], grown: [0.42, ['burning', 'young'], 3], old: [0.66, ['fading', 'ember', 'spent', 'burning'], 1] };
async function inPage({ dyes, codes, w, h, f, stages, nth, rounds, parts, age }) {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const make = (name) => {
    const L = window[`__${name}`], [E, S, O, C, K] = ['engine.ts', 'cyclical/sim.ts', 'cyclical/dive.ts', 'cyclical/cycle.ts', 'knobs.ts'].map(L), D = L('cyclical/def.ts').CYCLICAL_DEF; S.AUTO.on = false; let now = C.CYCLE_EPOCH + (414 + f) * 600000; S.CYCLICAL_CLOCK.now = () => now;
    const palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixelFromHex(dyes[n])])), v = K.parseValues(D, { ...D.defaults, cell: 5, detail: 'high', readout: 'off', minutes: 10 }), env = { w, h, pointer: { x: w / 2, y: h / 2, down: false }, solids: [], random: () => 0.5, ground: E.pixel(3, 7, 5) }, px = new Uint32Array(w * h), st = O.omegaEngine.init(env, v);
    const threadOf = (file) => { const url = URL.createObjectURL(new Blob([codes[name], `\n;__${name}('${file}');`], { type: 'text/javascript' })); return () => new Worker(url); };
    L('starfieldplus/nebula/helper.ts').nebulaThread.start = threadOf('starfieldplus/nebula/nebula.worker.ts'); L('starfieldplus/hearth-helper.ts').hearthThread.start = threadOf('starfieldplus/hearth.worker.ts');
    const me = { st, env, L, act: (a) => O.omegaEngine.action(st, a, v, env), pic: () => { const t = performance.now(); now += 1000 / 60; O.omegaEngine.step(st, v, env); O.omegaEngine.render(st, v, px, palette, env); return performance.now() - t; } };
    for (let k = 0; k < 5; k += 1) me.pic();
    const m = st.cosmos.cycle.matter, G = L('cyclical/galaxies.ts'); let dot = -1, left = nth;
    for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) { if (st.cosmos.rails.matterIn[i] === 1) continue; const p = O.dotPlace(st.cosmos, i, v); if (!stages.includes(p.stage)) continue; if (G.specOfDot(st.cosmos.cycle, m, i, G.galaxySeed(st.cosmos.u, st.cosmos.n, m, i)).kind === 'spiral' && left-- === 0) dot = i; }
    S.centreOnDot(st.cosmos, dot, S.ZOOM.most); O.dive(st, dot, v, env); for (let k = 0; k < 900 && st.rung !== 'galaxy'; k += 1) me.pic();
    const g = st.galaxy, W = L('starfieldplus/whereabouts.ts'), N = L('starfieldplus/sun-now.ts'), R = g.portrait.radius;
    me.far = () => { const c = W.galaxyCameraOf(g); return Math.hypot(c.x, c.y, c.z) / R; };
    const where = (s) => { const c = W.galaxyCameraOf(g), d = [s.x - c.x, s.y - c.y, s.z - c.z], q = d[0] * c.fx + d[1] * c.fy + d[2] * c.fz; return q <= 0 ? null : [w / 2 + ((d[0] * c.rx + d[1] * c.ry + d[2] * c.rz) * c.focal) / q, h / 2 - ((d[0] * c.ux + d[1] * c.uy + d[2] * c.uz) * c.focal) / q]; };
    let sun = -1; me.aim = () => { if (sun < 0) { const l = g.systems.map((s, k) => [k, s]).filter(([k, s]) => { const r = Math.hypot(s.x, s.z) / R, q = N.sunHere(g, k); return r > 0.35 && r < 0.6 && s.planets.length > 1 && (!q || (q.state === 'shining' && q.light > 0.5)) && where(s); }); sun = l.length ? l[Math.floor(l.length / 3)][0] : 0; } const p = where(g.systems[sun]); if (p) env.pointer = { x: p[0], y: p[1], down: false }; };
    return me;
  };
  const sides = [make('was'), make('now')], got = {}, trail = [], took = [{}, {}], seen = {};
  if (parts) sides.forEach((s, k) => { for (const [file, name] of [['light-stays', 'drawStays'], ['hearth', 'drawDisc'], ['hearth', 'dress'], ['hearth-dots', 'sow'], ['body', 'drawBody'], ['nebula/live', 'drawNebulae'], ['bloom', 'bloomDraw'], ['sun-now', 'none']]) { if (k === 0 && file === 'light-stays') continue; const M = s.L(`starfieldplus/${file}.ts`), was = M[name]; if (typeof was === 'function') M[name] = (...a) => { const t = performance.now(), r = was(...a), q = took[k][name] ??= [0, 0]; q[0] += performance.now() - t; return r; }; } });
  const both = (leg, times) => { for (let j = 0; j < times; j += 1) for (const k of j % 2 ? [1, 0] : [0, 1]) { for (const q in took[k]) took[k][q][0] = 0; const ms = sides[k].pic(); if (leg && parts) { const o = ((seen[leg] ??= [{ n: 0 }, { n: 0, share: 0 }])[k]); o.n += 1; o.far = `${o.n === 1 ? sides[k].far().toFixed(2) : o.far.split(' to ')[0]} to ${sides[k].far().toFixed(2)}`; if (k === 1) o.share = sides[1].L('starfieldplus/light-stays.ts').staysSeen.share; for (const q in took[k]) o[q] = (o[q] ?? 0) + took[k][q][0]; } if (leg) ((got[leg] ??= [[], []])[k]).push(ms); } };
  for (let round = 0; round <= rounds; round += 1) {
    for (let k = 0; k < 40 && sides[0].st.galaxy.outer.p < (age === 'old' ? 0.3 : 0.42); k += 1) { for (const s of sides) { s.env.pointer = { x: w / 2, y: h / 2, down: false }; s.act('wheel-out'); } trail.push(`o${sides[0].st.galaxy.outer.p.toFixed(2)}`); both(null, 26); await wait(1); }
    both(null, 60);
    for (let r = 1; r <= 24; r += 1) { trail.push(sides[0].st.galaxy.outer.p.toFixed(2)); for (const s of sides) { s.aim(); s.act('wheel-in'); } for (let j = 0; j < 4; j += 1) { both((round === 0 && rounds > 0) || r < 5 || sides[0].st.rung !== 'galaxy' ? null : sides[0].far() > 1.1 ? 'its arms before one' : r < 17 ? 'going in' : 'among them', 7); await wait(1); } }
  }
  if (sides.some((s) => s.st.rung !== 'galaxy')) throw new Error(`it left the galaxy: ${sides.map((s) => `${s.st.rung} ${trail.join(' ')}`)}`);
  return { got, seen };
}
(async () => {
  const [w, h] = opt('size', '600x323').split('x').map(Number), age = opt('age', 'young'), [f, stages, nth] = AGES[age], browser = await chromium.launch(), page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' })); await page.goto('http://localhost/');
  const codes = { was: pack(opt('was', 'origin/main'), '__was'), now: pack(ROOT, '__now') }; await page.addScriptTag({ content: codes.was }); await page.addScriptTag({ content: codes.now });
  const { got, seen } = await page.evaluate(inPage, { age, parts: process.argv.includes('--parts'), dyes, codes, w, h, f, stages, nth, rounds: Number(opt('rounds', 2)) }); await browser.close();
  const q = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))], say = (a) => `${q(a, 0.5).toFixed(1)} (${q(a, 0.95).toFixed(1)}; ${q(a, 1).toFixed(1)})`; let bad = errors.length;
  for (const [leg, [a, b]] of Object.entries(got)) { const over = (q(b, 0.5) > 14 && q(a, 0.5) <= 14) || (q(b, 0.95) > 18 && q(a, 0.95) <= 18); if (over) bad += 1; console.log(`${age} ${w}x${h} ${leg.padEnd(20)} today ${say(a).padEnd(20)} new ${say(b)} ms${over ? '   OVER' : ''}`); for (const [k, o] of (seen[leg] ?? []).entries()) console.log(`    ${k ? 'new  ' : 'today'} ${Object.entries(o).filter(([q]) => q !== 'n').map(([q, v]) => `${q} ${typeof v === 'number' ? (q === 'share' ? v : v / o.n).toFixed(1) : v}`).join(', ')}`); }
  if (errors.length) console.log(errors.join('\n')); process.exit(process.argv.includes('--judge') && bad ? 1 : 0);
})();
