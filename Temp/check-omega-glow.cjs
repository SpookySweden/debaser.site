/**
 * DOTS AND GLOW (docs/lanes/dots-and-glow/BRIEF.md): each galaxy as misty as its own gas and dust make it.
 *   1 off (it is switched off here, and on for all the rest), every picture is the one the code before it drew, HEARTH on: into a galaxy, out of it, whole, in NATURAL, GASES and WHAT IS LEFT (`--base <commit>`; a copy without it says so)
 *   2 the light is the same: with glow 0.1, 0.5 and 0.9, all else equal, a galaxy's whole light is within a tenth of the three's mean
 *   3 nothing jumps: through a whole life, no dot of the picture leaps by more than a tenth from one picture to the next
 *   4 the law: a newborn has no dust; the thickest knot tears out 80 in 100; one that met a heavier one is dotted sooner than its twin, and the heavier of two loses less; a meeting's true pass is the one the map flies
 *   5 the shares of two universes, printed, not judged
 *   6 the same gas, dust and glow at LOW and HIGH, going back in time, and with the browser's own sums a hair off
 * Run: node Temp/check-omega-glow.cjs [--only 1,3]      --plants: each planted fault must be caught
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), { spawn, spawnSync } = require('node:child_process'), { createHash } = require('node:crypto');
const { side, at, force, light, dotOf, into, see, BASE } = require('./glow/kit.cjs'), { lawIn, shares, said } = require('./glow/law.cjs'), { loader } = require('./no-hitch/kit.cjs');
const ROOT = path.join(__dirname, '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const LAW = 'cyclical/glow.ts', DOTS = 'starfieldplus/hearth-dots.ts', DRESS = 'starfieldplus/hearth.ts', LIVE = 'starfieldplus/hearth-live.ts';
/** name: [file, what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  leaks: [LIVE, 'return mist === null ? { gas: fiftieth(ask.gas), young }', 'return mist === null ? { gas: fiftieth(0.96 * ask.gas), young }', '1'],
  nodots: [LIVE, '  if (own === undefined) drawPoints(', '  if (own !== undefined) return;\n  if (own === undefined) drawPoints(', '2'],
  unshared: [DOTS, 'own + DOTS.over * sown.lost * bare * wide * wide', 'own', '2'],
  together: [DOTS, '  const [bare, clear] = [1 - glow, DOTS.fades];', '  const [bare, clear] = [glow < 0.5 ? 1 : 0, DOTS.fades];', '3'],
  crowd: [LAW, 'const c = Math.min(1, countAround(cycle, at, patch) / SURROUND.full);', 'const c = Math.min(1, Math.log1p(countAround(cycle, at, patch)) / Math.log1p(SURROUND.full));', '4'],
  turned: [LAW, 'ratio: weight(m.i === patch ? m.j : m.i) / weight(patch)', 'ratio: weight(patch) / weight(m.i === patch ? m.j : m.i)', '4'],
  ash: [LAW, 'const ashBy = (x: number): number => (x > 0 ?', 'const ashBy = (x: number): number => (x <= 0 ? 0.1 : x > 0 ?', '4'],
  late: [LAW, '    if (f <= m.start) continue;', '    if (f <= m.start || (lastAsked = Math.max(lastAsked, f)) > f + 1e-9) continue;', '6'],
  bydot: [LAW, '  const patch = lifePatchOf(own);', '  const patch = (lifePatchOf(own) + (cycle.matter.n > 9000 ? 0 : 1)) % 18050;', '6'],
  builtin: [LAW, '  return { gas: rounded(gasBy(x) * held)', '  return { gas: gasBy(x) * held * Math.exp(0)', '6'],
};
const only = opt('--only', null)?.split(','), plant = opt('--plant', null), plants = plant ? [PLANTS[plant].slice(0, 3)] : [];
if (plant === 'late') plants.push([LAW, 'const MIDDLE: Pass', 'let lastAsked = 0;\nconst MIDDLE: Pass']);
/** (Nor the marks of suns not yet born, on neither side: a cross for each in the code before, one cell that comes and goes in this, 2026-12-25, `check-omega-one-shell.cjs`; as HEARTH's two checks have it.) */
const UNBORN = (old) => ['starfieldplus/draw-systems.ts', ...(old ? ['for (let c = 0; c < CLUMP_X.length; c += 1) farCell(', 'if (starless) for (let c = 0; c < CLUMP_X.length; c += 1) farCell('] : ['if (glows > 0.02) farCell(', 'if (glows > 9) farCell('])];
/** (Nor the limits on the web's grains that the code before had, 2026-12-25, `check-cyclical-uv1a.cjs`: lifted there; and here every grain pattern made for the picture that asks.) */
const GRAINS = (old) => (old ? ['cyclical/sim.ts', ' cells: 60_000,', ' cells: 1e12,', 'most: 64, keep: 8', 'most: 1e9, keep: 8', 'gliding: c.moving === true', 'gliding: false'] : ['cyclical/stamps.ts', '  made: 2500,', '  made: 1e12,']);
/** (Nor the one sum of a galaxy's light and each giant's own shape, 2026-12-25, `check-omega-one-light.cjs`: off here.) */
// (SAME FOR ALL off, as it was drawn then: the twinkle began with each visit.)
const SAME = ['starfieldplus/same-for-all.ts', 'on: true as boolean', 'on: false as boolean'];
/** (Nor what SAME FOR ALL changed on the map, 2026-12-25, `check-same-for-all.cjs`: the dark matter left out on both sides, and here the map's zoom and a feeding hole's ring as they were.) */
const DARK_OUT = ['cyclical/darkmatter.ts', "DREW.vaults = 0;\n  if (DARK.look === 'goo') return;", 'DREW.vaults = 0;\n  if (rails.f >= 0) return;'];
const MAP = [DARK_OUT, ['cyclical/sim.ts', 'export const RESTS = { on: true };', 'export const RESTS = { on: false };'], ['cyclical/hole-look.ts', 'const t = SAME_FOR_ALL.on ? bucket * BUCKET : now;', 'const t = now;']];
const ONE_LIGHT = ['cyclical/one-light.ts', '  on: true as boolean,', '  on: false as boolean,'];
const hash = (a) => createHash('sha1').update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 16);

const test = {
  1() {
    const base = opt('--base', BASE); if (spawnSync('git', ['cat-file', '-e', `${base}^{commit}`], { cwd: ROOT }).status !== 0) return `NOT PROVED HERE: this copy has no commit ${base}`;
    let tick = 0; const own = performance.now; performance.now = () => (tick += 0.01);
    const film = (root, p) => {
      tick = 1000; const g = [], me = require('./hearth/kit.cjs').side(root, { hearth: true, plants: p, before: (L) => { try { L('cyclical/glow.ts').GLOW.on = false; } catch { /* code from before it */ } } }), keep = () => { me.draw(); g.push(hash(me.px)); };
      for (let k = 0; k < 4; k += 1) { me.step(); keep(); }
      const s = into(me, dotOf(me, opt('--kind', 'spiral'), 1)); keep();
      for (let k = 0; k < 10; k += 1) { me.act('wheel-in'); for (let j = 0; j < 6; j += 1) me.step(); if (k % 2) keep(); }
      for (let k = 0; k < 24 && s.outer.p < 0.72; k += 1) { me.act('wheel-out'); for (let j = 0; j < 8; j += 1) { me.step(); me.draw(); } keep(); }
      for (const way of ['natural', 'gases', 'left']) { see(me, way); for (let k = 0; k < 45; k += 1) { me.step(); me.draw(); if (k % 15 === 14) keep(); } }
      return g;
    };
    const [a, b] = [film(base, [UNBORN(true), GRAINS(true), DARK_OUT]), film(ROOT, [...plants, UNBORN(false), GRAINS(false), ONE_LIGHT, SAME, ...MAP])]; performance.now = own;
    assert.equal(a.length, b.length); const n = a.findIndex((x, k) => x !== b[k]); assert.equal(n, -1, `picture ${n} of ${a.length} is not the one ${base} draws`); assert.ok(new Set(a).size > 20);
    return `${a.length} pictures, cell for cell`;
  },
  2() {
    const out = []; for (const [patch, minute] of [[5979, 38], [497, 26], [5989, 23]]) {
      const me = at(patch, minute, { up: 38, plants, mist: { gas: 0.15, dust: 0.4, glow: 0.5 } }), H = me.L(LIVE), cam = { ...me.L('starfieldplus/whereabouts.ts').galaxyCameraOf(me.g) }, young = me.O.galaxyValues(me.state, me.v).youngShare, { w, h } = me.env, none = light(new Uint32Array(1), me.ground);
      const lights = [0.1, 0.5, 0.9].map((glow) => { H.forgetHearth(); const px = new Uint32Array(w * h), it = H.hearthNow(me.g, me.g.portrait, cam, px, w, h, { wave: 1, palette: me.palette, still: true, ground: me.ground, age: (me.g.age ?? 0) / 0.85, gas: 1, young, mist: { gas: 0.15, dust: 0.4, glow } }); it.draw(); return light(px, me.ground) - none; });
      const mean = (lights[0] + lights[1] + lights[2]) / 3, off = lights.map((l) => (l / mean - 1) * 100); out.push(`${me.kind} ${off.map((v) => `${v >= 0 ? '+' : ''}${v.toFixed(0)}`).join(' ')}`); assert.ok(mean > 0.5); assert.ok(off.every((v) => Math.abs(v) <= 10), `${me.kind} ${patch}: its light with glow 0.1, 0.5, 0.9 is ${off.map((v) => v.toFixed(0)).join(', ')} in 100 off their mean`);
    }
    return `in 100 off the mean at 0.1, 0.5, 0.9: ${out.join('; ')}`;
  },
  3() {
    // (The glow gone through as a life goes through it, up and down, as fast as it is ever let go; the galaxy alone, the view still.)
    const me = at(14424, 24, { up: 38, plants, mist: { gas: 0.9, dust: 0.2, glow: 0.3 } }), H = me.L(LIVE), cam = { ...me.L('starfieldplus/whereabouts.ts').galaxyCameraOf(me.g) }, { w, h } = me.env, U = lawIn(456, { L: loader(ROOT) });
    H.forgetHearth(); let last = null, most = 0, many = 0, changed = 0, dresses = 0, pops = 0; const t0 = U.rails.ignite[14424] * 60 + 0.4, t1 = 44, N = 9000, F = me.L('cyclical/fate.ts'), V = me.L('cyclical/field.ts');
    // (A life of half an hour is a hundred thousand pictures; here it is nine thousand, some ten times too fast.)
    for (let k = 0; k < N; k += 1) {
      const minute = t0 + (t1 - t0) * (k / N) ** 1.5, mist = U.ask(14424, minute), x = (minute / 60 - U.rails.ignite[14424]) / U.rails.tau[14424], age = F.ageOf(x), { gasShare, youngShare } = V.gasValues(age < 0.25 ? 'young' : age < 0.6 ? 'burning' : age < 1 ? 'fading' : 'spent', age);
      const px = new Uint32Array(w * h).fill(me.ground), it = H.hearthNow(me.g, me.g.portrait, cam, px, w, h, { wave: 1, palette: me.palette, still: false, ground: me.ground, age, gas: gasShare, young: youngShare, mist }); it.draw();
      if (last !== null) { let now = 0; for (let i = 0; i < px.length; i += 1) if (px[i] !== last[i]) { const [p, q] = [px[i], last[i]], d = Math.max(Math.abs((p & 255) - (q & 255)), Math.abs(((p >>> 8) & 255) - ((q >>> 8) & 255)), Math.abs(((p >>> 16) & 255) - ((q >>> 16) & 255))); now += 1; if (d > most) most = d; if (d > 25.5) pops += 1; } if (now > 0) changed += 1; if (now > 2000) dresses += 1; many += now; }
      last = px;
    }
    assert.ok(changed > 500 && dresses > 20, 'its life never showed'); assert.ok(pops === 0, `${pops} times a dot leaps by more than a tenth between two pictures, the most ${((most / 255) * 100).toFixed(0)} in 100`);
    return `${N} pictures of one life, ${dresses} with a new dress: the greatest leap ${((most / 255) * 100).toFixed(1)} in 100`;
  },
  4() {
    const L = loader(ROOT, plants), U = lawIn(456, { L }), S = L('cyclical/surroundings.ts'), M = L('cyclical/pair-map.ts'), N = U.rails.n, all = Array.from({ length: N }, (_, p) => p);
    // Newborn.
    for (const p of all.filter((q) => U.rails.ignite[q] < 0.5).slice(0, 200)) { const l = U.ask(p, U.rails.ignite[p] * 60); assert.ok(l.dust < 1e-4 && l.glow < 1e-3, `${p}: newborn, and dust ${l.dust}`); }
    // The thickest knot, against the same with nobody near.
    const [kept, held] = [S.SURROUND.full, []]; for (const minute of [30, 42]) { let top = [0, -1]; for (let p = 0; p < N; p += 5) if (U.lit(p, minute)) { const c = S.countAround(U.cycle, minute / 60, p); if (c > top[0]) top = [c, p]; } const [c, p] = top, a = U.ask(p, minute, false); S.SURROUND.full = 1e12; const b = U.ask(p, minute, false); S.SURROUND.full = kept; const due = 1 - 0.8 * Math.min(1, c / kept) ** 2; if (b.dust > 1e-3) { held.push([c, a.dust / b.dust]); assert.ok(Math.abs(a.dust / b.dust - due) < 0.01, `${c} round it: it keeps ${(a.dust / b.dust).toFixed(2)}, not ${due.toFixed(2)}`); } }
    // (And a middling crowd loses hardly any: the count's own square, not its logarithm.)
    let mid = -1; for (let p = 0; p < N && mid < 0; p += 1) if (U.lit(p, 24)) { const c = S.countAround(U.cycle, 0.4, p); if (c >= 28 && c <= 32 && U.ask(p, 24, false).dust > 0.05) mid = p; }
    assert.ok(mid >= 0 && held.some(([c]) => c >= kept), 'no such crowd'); { const a = U.ask(mid, 24, false); S.SURROUND.full = 1e12; const b = U.ask(mid, 24, false); S.SURROUND.full = kept; assert.ok(a.dust / b.dust > 0.94, `thirty round it, and it keeps only ${(a.dust / b.dust).toFixed(2)}`); }
    // Of a spiral and a giant that meet the spiral is torn more; and it is dotted sooner than it would have been.
    const W = S.SURROUND.weights, first = new Map(); for (const m of U.meetings) for (const p of [m.i, m.j]) first.set(p, (first.get(p) ?? 0) + 1);
    let pairs = 0, sooner = 0; for (const m of U.meetings) { if (first.get(m.i) !== 1 || first.get(m.j) !== 1 || W[U.kindOf(m.i)] === W[U.kindOf(m.j)]) continue; const [small, big] = W[U.kindOf(m.i)] < W[U.kindOf(m.j)] ? [m.i, m.j] : [m.j, m.i], minute = (m.start + m.len) * 60, left = (p) => { const b = U.ask(p, minute, false); return b.gas > 1e-3 ? U.ask(p, minute).gas / b.gas : null; }, [a, b] = [left(small), left(big)]; if (a === null || b === null) continue; pairs += 1; assert.ok(a < b, `${small} met the heavier ${big} and keeps ${a.toFixed(2)} of its gas, the heavier ${b.toFixed(2)}`); if (U.kindOf(small) === 'spiral') { const when = (met) => { for (let t = minute; t < 58; t += 0.25) if (U.ask(small, t, met).glow < 0.35) return t; return 58; }; if (when(true) <= when(false)) sooner += 1; else assert.fail(`${small}: dotted later for having met`); } if (pairs >= 60) break; }
    assert.ok(pairs >= 5, `only ${pairs} such pairs`);
    // A shown meeting's pass is the map's own plan.
    const me = side(ROOT, { plants, hour: 456, f: 0.6 }), state = me.state.cosmos; for (let k = 0; k < 3; k += 1) { me.step(); me.draw(); } const meets = me.L('cyclical/pair-map.ts').pairsAt(state); assert.ok(meets && meets.list.length > 5, 'no meetings on the map'); let same = 0;
    for (const { m, plan, patches } of meets.list) patches.forEach((patch, q) => { const pass = me.L('cyclical/pair-map.ts').passOf(state.cycle, m, patch), l = plan.lay[plan.swapped ? 1 - q : q], own = plan.lay[q]; void l; assert.ok(pass && Math.abs(pass.gap - plan.gap) < 1e-9 && Math.abs(pass.spin - own.turn * plan.sense * own.up) < 1e-6, `the pass of ${m.i} and ${m.j} isn't the map's: ${JSON.stringify(pass)}`); same += 1; }); void M;
    return `the thickest crowd (${held.map(([c]) => c).join(', ')} round it) leaves ${held.map(([, v]) => v.toFixed(2)).join(', ')}; ${pairs} unequal pairs, the lighter always torn more; ${same / 2} passes are the map's own`;
  },
  5() { return `dotted / between / full, in 100: ${[456, 460].map((n) => { const U = lawIn(n), s = shares(U, n, Array.from({ length: 8 }, (_, k) => 12 + 6 * k), 6); return `cycle ${n} ${Object.entries(s).map(([k, c]) => `${k}${said(c)}`).join(', ')}`; }).join('; ')}`; },
  6() {
    const patches = Array.from({ length: 60 }, (_, k) => (k * 301 + 17) % 18050).concat([10179, 17855, 6032, 4261]), times = [16, 20, 24, 28, 34, 42], ask = (U, list) => list.map(([p, t]) => [p, t, U.ask(p, t)]), pairs = patches.flatMap((p) => times.map((t) => [p, t])), high = lawIn(456, { plants }), a = ask(high, pairs), back = ask(high, [...pairs].reverse()).reverse();
    assert.ok(new Set(a.map(([, , l]) => l.glow)).size > 60, 'they are all alike'); assert.deepEqual(back, a, 'going back in time it is another');
    const low = ask(lawIn(456, { plants, detail: 'low' }), pairs); low.forEach((l, k) => assert.deepEqual(l, a[k], `${l[0]} at ${l[1]}: LOW and HIGH differ`));
    // (Of the law's own sums: every built-in a hair off.)
    const keep = {}, L = loader(ROOT, plants), U = lawIn(456, { L }); for (const n of ['exp', 'log', 'pow', 'sin', 'cos', 'log1p']) { keep[n] = Math[n]; Math[n] = (...v) => keep[n](...v) * (1 + 3e-15); }
    try { ask(U, pairs).forEach((l, k) => { for (const q of ['gas', 'dust', 'glow']) assert.ok(l[2][q] === a[k][2][q], `${l[0]} at ${l[1]}: with the built-in sums a hair off its ${q} is another`); }); } finally { Object.assign(Math, keep); }
    return `${pairs.length} readings, the same at LOW and HIGH, backwards, and with every built-in sum a hair off`;
  },
};
if (argv.includes('--plants')) {
  const todo = Object.keys(PLANTS), bad = []; Promise.all([0, 1, 2, 3].map(async () => { while (todo.length) { const name = todo.shift(); await new Promise((r) => { const p = spawn(process.execPath, [__filename, '--plant', name, '--only', PLANTS[name][3]]); let s = ''; p.stdout.on('data', (d) => (s += d)); p.stderr.on('data', (d) => (s += d)); p.on('close', (c) => { const red = c !== 0 && /RED/.test(s) && !/exactly once|SyntaxError|ReferenceError|TypeError/.test(s); if (!red) bad.push(name); console.log(`${red ? 'caught' : 'MISSED'}  ${name} (claim ${PLANTS[name][3]}): ${(s.trim().split('\n').find((l) => /RED/.test(l)) ?? s.slice(-300)).slice(0, 190)}`); r(); }); }); } })).then(() => { console.log(bad.length ? `RED: ${bad.join(', ')}` : 'PASS: every planted fault is caught'); process.exit(bad.length ? 1 : 0); });
} else if (only?.length === 1) { try { console.log(`ok ${only[0]}: ${test[only[0]]()}`); } catch (e) { console.log(`RED ${only[0]}: ${e.message.split('\n')[0]}${e.code === 'ERR_ASSERTION' ? '' : `\n${e.stack}`}`); process.exit(1); } }
else { const todo = only ?? Object.keys(test); let bad = 0; Promise.all([0, 1, 2, 3].map(async () => { while (todo.length) { const n = todo.shift(); await new Promise((r) => spawn(process.execPath, [__filename, ...argv.filter((a, k) => a !== '--only' && argv[k - 1] !== '--only'), '--only', n], { stdio: 'inherit' }).on('close', (c) => { if (c !== 0) bad += 1; r(); })); } })).then(() => { console.log(bad ? `RED: ${bad}` : 'PASS'); process.exit(bad ? 1 : 0); }); }
