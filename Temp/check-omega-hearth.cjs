/**
 * HEARTH (docs/lanes/hearth/BRIEF.md): a galaxy seen from outside, step 1.
 *   1 off, every picture is the one the code before it drew: the map, into a galaxy, out of it, STARFIELDPLUS (HEARTH switched off here, against the code it was joined to; `--base <commit>`; a shallow copy without it says so)
 *   2 lanes and young light lie on the arms the suns stand on: within two dots of `armAngle`, ten spirals, smooth maps and gas
 *   3 in and out, three kinds: while one view hands over to the other, what HEARTH adds to a picture's light changes by no more than 5 in 100 a roll (main's own clouds
 *     change it by up to 11, and a galaxy that fills the window loses a third of its light a roll by growing small: neither is HEARTH's doing), and once it is whole its own
 *     light, dot for dot, by no more than 5; and from the same place every dot of it is the same, whichever way one came
 *   4 the gas arriving: no dot leaps by more than a tenth between two pictures
 *   5 the maps are the same to the last place where every built-in sine, exponential and power is a hair off, and at every DETAIL; and the gas's own two files, where a last place grows into
 *     another galaxy, use none of them at all (shaken three ways; in those by up to a ten-thousandth, so that one left in is seen)
 *   7 what the helper thread loads never leads back to the file that starts it: the site's bundler then goes round for ever (it did, 2026-12-24)
 *   8 while it comes, the kernel draws it (a disc with its heart, one without, a giant's glow), by squares of 12 cells within 7 of 255 of the plain way in every colour, whatever the window's size; and without one the plain way does
 *   (6, no long picture in a real browser: Temp/hearth/browser.cjs; the times: Temp/hearth/laptop.cjs)
 * Run: node Temp/check-omega-hearth.cjs [--only 1,3] [--rolls: claim 3, roll by roll]    node Temp/check-omega-hearth.cjs --plants (each planted fault must be caught)
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), { spawn, spawnSync } = require('node:child_process'), { createHash } = require('node:crypto');
const { side, dotOf, into } = require('./hearth/kit.cjs'), { loader } = require('./no-hitch/kit.cjs');
const ROOT = path.join(__dirname, '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const LIVE = 'starfieldplus/hearth-live.ts', GAS = 'cyclical/hearth-gas.ts';
/** name: [file, what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  leaves: ['starfieldplus/draw-gas.ts', 'const left = f.hearth <= 0 ? 1 :', 'const left = f.hearth <= 0 ? 0.98 :', '1'],
  mirrored: [GAS, '    const [th, long] = [atan2Of(Z, X), logOf(r / from)];', '    const [th, long] = [atan2Of(-Z, X), logOf(r / from)];', '2'],
  cut: [LIVE, '  return evenly(LOG_NEAR, Math.log(Math.max(1e-6, near))) *', '  return (near > 0.4 ? 1 : 0) *', '3'],
  cutball: [LIVE, "  if (kind === 'giant') return evenly(LOG_BALL, Math.log(Math.max(1e-6, far)));", "  if (kind === 'giant') return far > 0.9 ? 3 : 0;", '3'],
  drags: [LIVE, '    if (look.dress !== null && look.worn === now.name) return;', '    if (look.dress !== null && Math.abs(Number(look.worn.split(`|`)[0]) - step) < 8) return;', '3'],
  atonce: [LIVE, 'export const ARRIVES = { all: 2,', 'export const ARRIVES = { all: 0,', '4'],
  builtin: [GAS, '1 - expOf(-RUN.brake * dt)', '1 - Math.exp(-RUN.brake * dt)', '5'],
  unasked: ['starfieldplus/hearth.ts', '  if (by < 1 && drawComing(', '  if (by < 0 && drawComing(', '8'],
  sideways: ['starfieldplus/hearth-coming.ts', 'camera.rx * inv, camera.ry * inv, camera.rz * inv, camera.ux', '-camera.rx * inv, camera.ry * inv, camera.rz * inv, camera.ux', '8'],
  green: ['starfieldplus/hearth-coming.ts', 'r.table[i * 4 + c] = heart.a[i * 3 + c];', 'r.table[i * 4 + c] = heart.a[i * 3 + (c === 1 ? 0 : c)];', '8'],
  round: ['starfieldplus/hearth.worker.ts', "from './hearth-hand';", "from './hearth-hand';\nimport './hearth-helper';", '7'],
};
const only = opt('--only', null)?.split(','), plant = opt('--plant', null), plants = plant ? [PLANTS[plant].slice(0, 3)] : [];
/** (Nor the marks of suns not yet born, on neither side: a cross for each in the code before, one cell that comes and goes in this, 2026-12-25, `check-omega-one-shell.cjs`.) */
const UNBORN = (old) => ['starfieldplus/draw-systems.ts', ...(old ? ['for (let c = 0; c < CLUMP_X.length; c += 1) farCell(', 'if (starless) for (let c = 0; c < CLUMP_X.length; c += 1) farCell('] : ['if (glows > 0.02) farCell(', 'if (glows > 9) farCell('])];
/** (Nor the limits on the web's grains that the code before had, 2026-12-25, `check-cyclical-uv1a.cjs`: lifted there; and here every grain pattern made for the picture that asks.) */
const GRAINS = (old) => (old ? ['cyclical/sim.ts', ' cells: 60_000,', ' cells: 1e12,', 'most: 64, keep: 8', 'most: 1e9, keep: 8', 'gliding: c.moving === true', 'gliding: false'] : ['cyclical/stamps.ts', '  made: 2500,', '  made: 1e12,']);
/** (Nor the one sum of a galaxy's light and each giant's and dwarf's own shape, 2026-12-25, `check-omega-one-light.cjs`: off here.) */
// (SAME FOR ALL off, as it was drawn then: the twinkle began with each visit.)
const SAME = ['starfieldplus/same-for-all.ts', 'on: true as boolean', 'on: false as boolean'];
/** (Nor what SAME FOR ALL changed on the map, 2026-12-25, `check-same-for-all.cjs`: the dark matter left out on both sides, and here the map's zoom as it was.) */
const DARK_OUT = ['cyclical/darkmatter.ts', "DREW.vaults = 0;\n  if (DARK.look === 'goo') return;", 'DREW.vaults = 0;\n  if (rails.f >= 0) return;'];
const RESTS = ['cyclical/sim.ts', 'export const RESTS = { on: true };', 'export const RESTS = { on: false };'];
const ONE_LIGHT = ['cyclical/one-light.ts', '  on: true as boolean,', '  on: false as boolean,'];
const hash = (a) => createHash('sha1').update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 16);
const steps = (it) => { let s; do s = it.next(); while (!s.done); return s.value; };

const test = {
  1() {
    const git = (...a) => { const r = spawnSync('git', a, { cwd: ROOT, encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : null; };
    const base = opt('--base', 'dc845d390');
    if (git('cat-file', '-e', `${base}^{commit}`) === null) return `NOT PROVED HERE: this copy has no commit ${base}`;
    // (The clouds fade in by the machine's own clock: here it ticks the same for both, however busy the machine.)
    let tick = 0; const own = performance.now; performance.now = () => (tick += 0.01);
    const film = (root, p) => {
      tick = 1000;
      const me = side(root, { hearth: false, plants: p }), g = [], keep = () => { me.draw(); g.push(hash(me.px)); };
      // (Not the far sparks of dead suns: they were made smaller after it, 2026-12-25, `check-omega-one-shell.cjs`; on neither side.)
      me.L('starfieldplus/draw-ends.ts').GLIDE.on = false;
      for (let k = 0; k < 6; k += 1) { me.step(); keep(); }
      into(me, dotOf(me, opt('--kind', 'spiral'), 1)); keep();
      for (let k = 0; k < 12; k += 1) { me.act('wheel-in'); for (let j = 0; j < 6; j += 1) me.step(); if (k % 2) keep(); }
      for (let k = 0; k < 14; k += 1) { me.act('wheel-out'); for (let j = 0; j < 8; j += 1) me.step(); if (k % 2) keep(); }
      // STARFIELDPLUS by itself.
      const S = me.L('starfieldplus/sim.ts').starfieldplusEngine, D = me.L('starfieldplus/def.ts').STARFIELD_PLUS_DEF, v = me.L('knobs.ts').parseValues(D, {}), st = S.init(me.env, v), px = new Uint32Array(me.px.length);
      for (let k = 0; k < 60; k += 1) { S.step(st, v, me.env); if (k % 12 === 0) { S.render(st, v, px, me.palette, me.env); g.push(hash(px)); } }
      return g;
    };
    const [a, b] = [film(base, [UNBORN(true), GRAINS(true), DARK_OUT]), film(ROOT, [...plants, UNBORN(false), GRAINS(false), ONE_LIGHT, SAME, DARK_OUT, RESTS])]; performance.now = own;
    assert.equal(a.length, b.length);
    const n = a.findIndex((x, k) => x !== b[k]);
    assert.equal(n, -1, `picture ${n} of ${a.length} is not the one ${base} draws`);
    return `${a.length} pictures, cell for cell`;
  },
  2() {
    const L = loader(ROOT, plants), G = L(GAS), A = L('cyclical/layout.ts'), { SIDE: n, BOX } = L('starfieldplus/hearth.ts'), M = L('cyclical/hearth-map.ts');
    const seeds = [2676856014, 1870288055, 3531056404, 835780008, 12, 4711, 99, 31337, 7, 2024], [part, parts] = opt('--part', '0/1').split('/').map(Number), said = [];
    seeds.filter((_, k) => k % parts === part).forEach((seed) => {
      const arms = A.armsOf('spiral', seed);
      for (const [name, map] of [['smooth', M.coarseMap('spiral', seed)], ['gas', steps(G.gasSteps(seed))]]) for (const [what, k] of [['lanes', 4], ['young light', 2]]) {
        // Every arm's own neighbourhood laid over the others': how bright, so many squares to the side of the line.
        const MOST = 9, row = new Float64Array(2 * MOST * 2 + 1), many = new Float64Array(row.length);
        for (let arm = 0; arm < arms.arms; arm += 1) { const look = arms.each[arm], sin = Math.sin((look.pitch * Math.PI) / 180); for (let r = Math.max(0.32, arms.bar * 1.2); r < 0.9 * look.reach; r += 0.01) { const gap = ((0.45 * 2 * Math.PI * r * sin) / arms.arms / BOX) * n; for (let j = 0; j < row.length; j += 1) { const s = (j - 2 * MOST) / 2; if (Math.abs(s) > gap) continue; const th = A.armAngle(arms, arm, r * 2200, 1) + ((s / n) * BOX) / (r * sin), u = Math.round((r * Math.cos(th) / BOX + 0.5) * n - 0.5), v = Math.round((r * Math.sin(th) / BOX + 0.5) * n - 0.5); row[j] += Math.min(6, map[(v * n + u) * 5 + k]); many[j] += 1; } } }
        for (let j = 0; j < row.length; j += 1) row[j] /= Math.max(1, many[j]);
        const soft = row.map((_, j) => { let [s, m] = [0, 0]; for (let i = -4; i <= 4; i += 1) if (row[j + i] !== undefined) { s += row[j + i] * (5 - Math.abs(i)); m += 5 - Math.abs(i); } return s / m; });
        let best = 0; soft.forEach((v, j) => { if (v > soft[best]) best = j; });
        const at = (best - 2 * MOST) / 2, edge = (soft[0] + soft[soft.length - 1]) / 2;
        said.push([seed, name, what, at, soft[best] / edge]);
        // (The smooth maps' lanes are dealt three and a half squares inside the line, their young light three outside it: `field.ts`, `dustShift`, `youngShift`.)
        const due = name === 'gas' ? 0 : what === 'lanes' ? 3.2 : -2.7;
        assert.ok(Math.abs(at - due) <= 2, `${seed}: ${name} ${what} ${at} squares from where they are due (${due})`);
        assert.ok(soft[best] > 1.25 * edge, `${seed}: ${name} ${what} stand out only ${(soft[best] / edge).toFixed(2)} times`);
      }
    });
    return `the farthest gas ${Math.max(...said.filter((s) => s[1] === 'gas').map((s) => Math.abs(s[3])))} dots off; it stands out ${Math.min(...said.map((s) => s[4])).toFixed(1)} times or more`;
  },
  3() {
    const kinds = opt('--kind', 'spiral,dwarf,giant').split(','), said = [];
    for (const kind of kinds) {
      const [plain, me] = [false, true].map((hearth) => side(ROOT, { hearth, plants })), [g0, g] = [plain, me].map((e) => into(e, dotOf(e, kind, Number(opt('--nth', 0))))), H = me.L(LIVE), W = me.L('starfieldplus/whereabouts.ts'), unit = me.L('cyclical/hearth-map.ts').unitOf(kind, g.portrait.radius), w = me.env.w, h = me.env.h;
      const light = (px, lit = px.length) => { let s = 0; for (const p of px) s += 0.3 * (p & 255) + 0.5 * ((p >>> 8) & 255) + 0.2 * ((p >>> 16) & 255); return (s / lit / 255) * 100; }, both = (go) => { for (const e of [plain, me]) go(e); };
      const alone = (camera) => { const px = new Uint32Array(w * h), it = H.hearthNow(g, g.portrait, camera, px, w, h, { wave: 1, palette: me.palette, still: true, ground: me.ground, age: 0.3, gas: 1, young: 1 }); it.draw(); it.last(); let lit = 0; for (const p of px) if (p !== 0) lit += 1; return { px: hash(px), own: lit > 200 ? light(px, lit) : null, by: it.by }; };
      for (let k = 0; k < 60 && g.outer.p > 0; k += 1) both((e) => { e.act('wheel-in'); for (let j = 0; j < 6; j += 1) e.step(); }); both((e) => { for (let j = 0; j < 140; j += 1) e.step(); });
      assert.equal(g0.outer.p, g.outer.p);
      const at = []; let worst = [0, 'nowhere'], before = null, was = 0;
      const roll = (way, k) => { both((e) => { e.act(way); for (let j = 0; j < 14; j += 1) e.step(); }); if (me.state.rung !== 'galaxy') return; both((e) => e.draw()); const adds = light(me.px) - light(plain.px), by = H.outsideNow(kind, W.galaxyCameraOf(g), unit); if (argv.includes('--rolls')) console.log(`ROLL ${kind} ${way} ${k}: HEARTH ${by.toFixed(2)}, adds ${adds.toFixed(1)}${before === null ? '' : `, ${(adds - before).toFixed(1)}`}`); if (before !== null && (by < 1 || was < 1) && Math.abs(adds - before) > Math.abs(worst[0])) worst = [adds - before, `${way} ${k}, p ${g.outer.p.toFixed(2)}`]; [before, was] = [adds, by]; };
      for (let k = 0; k < 24 && g.outer.p < 0.8; k += 1) { roll('wheel-out', k); at.push({ ...W.galaxyCameraOf(g) }); }
      // (The gas here, and its smooth beginning gone by.)
      for (let j = 0; j < 150; j += 1) { me.step(); plain.step(); if (j % 6 === 0) me.draw(); }
      const out = at.map(alone); before = null;
      for (let k = 0; k < 24 && g.outer.p > 0.1; k += 1) roll('wheel-in', k);
      const back = [...at].reverse().map(alone).reverse();
      assert.deepEqual(back.map((o) => o.px), out.map((o) => o.px), `${kind}: a dot from the same place is another on the way back`);
      assert.ok(new Set(out.map((o) => o.px)).size > 5, `${kind}: it is not drawn`);
      assert.ok(Math.abs(worst[0]) <= 5, `${kind}: what is added to the light changes by ${worst[0].toFixed(1)} in 100 in one roll (${worst[1]})`);
      let own = 0; if (kind !== 'giant') out.forEach((o, k) => { const q = out[k - 1]; if (k > 0 && o.by >= 1 && q.by >= 1 && o.own !== null && q.own !== null) own = Math.max(own, Math.abs(o.own - q.own)); });
      assert.ok(own <= 5, `${kind}: whole, its own light changes by ${own.toFixed(1)} in 100 in one roll`);
      said.push(`${kind} ${Math.abs(worst[0]).toFixed(1)}, whole ${own.toFixed(1)}`);
    }
    return `the most a roll changes, in 100: ${said.join(', ')}`;
  },
  4() {
    const me = side(ROOT, { hearth: true, plants }), g = into(me, dotOf(me, 'spiral', Number(opt('--nth', 0)))), H = me.L(LIVE), T = me.L('starfieldplus/hearth-helper.ts'), w = me.env.w, h = me.env.h;
    H.forgetHearth(); me.gas.late = 3; const c = (x, y, z) => { const cam = me.L('starfieldplus/universe.ts').newCamera(); Object.assign(cam, { x, y, z, focal: g.camera.focal }); const l = Math.hypot(x, y, z); Object.assign(cam, { yaw: Math.atan2(-x, -z), pitch: Math.asin(-y / l) }); me.L('starfieldplus/universe.ts').aimCamera(cam); return cam; }, R = g.portrait.radius, cam = c(0.3 * R, 0.85 * R, 1.9 * R);
    void T; let last = null, most = 0, moved = 0, first = null; const pics = [];
    for (let k = 0; k < 160; k += 1) { me.step(); const px = new Uint32Array(w * h).fill(me.ground), it = H.hearthNow(g, g.portrait, cam, px, w, h, { wave: 1, palette: me.palette, still: false, ground: me.ground, age: 0.3, gas: 1, young: 1 }); assert.equal(it.by, 1); it.draw(); first ??= px; if (last !== null) for (let i = 0; i < px.length; i += 1) { const d = Math.max(Math.abs((px[i] & 255) - (last[i] & 255)), Math.abs(((px[i] >>> 8) & 255) - ((last[i] >>> 8) & 255)), Math.abs(((px[i] >>> 16) & 255) - ((last[i] >>> 16) & 255))); if (d > most) most = d; } last = px; pics.push(px); }
    for (let i = 0; i < last.length; i += 1) if (last[i] !== first[i]) moved += 1;
    assert.ok(moved > 0.1 * last.length, 'the gas never came');
    assert.ok(most <= 25.5, `a dot leaps by ${((most / 255) * 100).toFixed(0)} in 100 between two pictures`);
    return `the greatest leap ${((most / 255) * 100).toFixed(1)} in 100; ${moved} dots changed in all`;
  },
  5() {
    const NAMES = ['exp', 'expm1', 'sin', 'cos', 'tan', 'tanh', 'log', 'log2', 'log10', 'log1p', 'atan2', 'atan', 'asin', 'acos', 'pow', 'hypot', 'asinh', 'cbrt'], SUMS = 'cyclical/hearth-sums.ts', seed = Number(opt('--seed', 1870288055));
    const off = (by) => Object.fromEntries(NAMES.map((k) => { const was = Math[k]; return [k, (...a) => was(...a) * (1 + by)]; }));
    globalThis.ROUGH = {}; for (const k of Object.getOwnPropertyNames(Math)) globalThis.ROUGH[k] = Math[k];
    const own = [[GAS, "import { KERNEL } from './hearth-kernel';", "import { KERNEL } from './hearth-kernel';\nconst Math = (globalThis as any).ROUGH;"], [SUMS, 'const LN2 =', 'const Math = (globalThis as any).ROUGH;\nconst LN2 =']];
    for (const f of [GAS, SUMS]) assert.ok(!/\*\*/.test(require('node:fs').readFileSync(path.join(ROOT, 'app/lib/backdrops', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '')), `${f}: a power by the browser's own hand`);
    const run = (rough) => {
      const real = Object.fromEntries(NAMES.map((k) => [k, Math[k]]));
      if (rough) { Object.assign(globalThis.ROUGH, off(rough[0])); Object.assign(Math, off(rough[1])); }
      try { const L = loader(ROOT, [...plants, ...own]); return { gas: hash(steps(L(GAS).gasSteps(seed))), smooth: hash(L('cyclical/hearth-map.ts').coarseMap('spiral', seed)) }; } finally { Object.assign(Math, real); Object.assign(globalThis.ROUGH, real); }
    };
    // (Shaken three ways: one shake alone may change nothing.)
    const a = run(null); for (const rough of [[1e-4, 7e-16], [-3e-5, -4e-16], [2e-6, 2e-15]]) assert.deepEqual(run(rough), a, `another browser would make another galaxy (shaken by ${rough})`);
    // DETAIL: one galaxy asked of the engine, at both ends of it. (Which galaxies the web holds goes by DETAIL, on main too.)
    const seen = ['low', 'high'].map((detail) => { const me = side(ROOT, { hearth: true, plants, detail }), ask = me.L('starfieldplus/hearth-helper.ts'); let got = null; into(me, dotOf(me, 'spiral', 0)); ask.askGas(4711, (m) => (got = hash(m))); for (let k = 0; k < 4 && got === null; k += 1) me.step(); return got; });
    assert.ok(seen[0] !== null); assert.deepEqual(seen[0], seen[1], `DETAIL changes the maps: ${seen}`);
    return `gas ${a.gas}, smooth ${a.smooth}`;
  },
  8() {
    const open = () => { const L = loader(ROOT, plants); return [L('starfieldplus/hearth.ts'), L('starfieldplus/hearth-coming.ts')]; }, [H, C] = open(), inks = H.inksAt((n) => ({ 'light-red': 0xff5050f0, tangerine: 0xff3090ff, vellum: 0xffb0e0f0 })[n] ?? 0xff70a0f0, 0.3), d = H.newDress(H.SIDE); let worst = 0, spot = '', cases = 0;
    for (let y = 0; y < 256; y += 1) for (let x = 0; x < 256; x += 1) { const r = Math.hypot(x - 128, y - 128) / 92, m = r < 1 ? (1 - r) * (0.5 + 0.5 * Math.sin(x / 9 + y / 14)) : 0; d.cells[y * 256 + x] = ((200 << 24) | ((m * 210) << 16) | ((m * 120) << 8) | (m * 170)) >>> 0; }
    const seen = (w, down, far, turn) => ({ x: far * Math.cos(down) * Math.sin(turn), y: far * Math.sin(down), z: -far * Math.cos(down) * Math.cos(turn), yaw: 0, pitch: -down, focal: w * 0.62, fx: -Math.cos(down) * Math.sin(turn), fy: -Math.sin(down), fz: Math.cos(down) * Math.cos(turn), rx: Math.cos(turn), ry: 0, rz: Math.sin(turn), ux: -Math.sin(down) * Math.sin(turn), uy: Math.cos(down), uz: Math.sin(down) * Math.cos(turn) });
    for (const [w, h] of [[384, 216], [600, 323], [601, 97], [131, 60]]) for (const by of [0.12, 0.33, 0.49, 0.8, 0.97]) for (const [what, dress, heart] of [['a disc', d, H.heartTable(inks, 'disc')], ['a disc with no heart', d, null], ['a glow', null, H.heartTable(inks, 'giant')]]) for (const [down, far, turn] of [[0.2, 1.35, 0.4], [0.45, 2.2, 2.6]]) {
      const under = Uint32Array.from({ length: w * h }, (_, i) => (Math.imul(i + 7, 0x9e3779b1) >>> 29 === 0 ? 0xff406080 : 0)), draw = (on) => { const px = under.slice(); C.KERNEL.on = on; H.drawDisc(px, w, h, seen(w, down, far, turn), 1, dress, heart, by, 0xff050703); return { px, last: C.KERNEL.last }; }, [K, P] = [draw(true), draw(false)]; cases += 1;
      assert.equal(K.last, 'kernel', `${what}: the kernel is not the one that draws`); assert.equal(P.last, 'plain');
      for (let Y = 0; Y + 12 <= h; Y += 12) for (let X = 0; X + 12 <= w; X += 12) for (const c of [0, 8, 16]) { let [a, b] = [0, 0]; for (let y = Y; y < Y + 12; y += 1) for (let x = X; x < X + 12; x += 1) { a += (K.px[y * w + x] >>> c) & 255; b += (P.px[y * w + x] >>> c) & 255; } const off = Math.abs(a - b) / 144; if (off > worst) { worst = off; spot = `${what} on ${w} x ${h} at ${by}, square ${X}, ${Y}, ${['red', 'green', 'blue'][c / 8]}`; } }
    }
    assert.ok(worst <= 7, `${worst.toFixed(1)} of 255 from the plain way (${spot})`);
    const real = globalThis.WebAssembly; try { globalThis.WebAssembly = undefined; const [h2, c2] = open(), px = new Uint32Array(384 * 216); h2.drawDisc(px, 384, 216, seen(384, 0.3, 1.5, 0), 1, d, null, 0.4, 0xff050703); assert.equal(c2.KERNEL.last, 'plain'); assert.ok(px.some((p) => p !== 0), 'without a kernel nothing is drawn'); } finally { globalThis.WebAssembly = real; }
    return `${cases} views, ${worst.toFixed(1)} of 255 at most from the plain way (${spot}); without a kernel the plain way draws`;
  },
  7() {
    const fs = require('node:fs'), lib = path.join(ROOT, 'app/lib/backdrops'), seen = new Set(), queue = ['starfieldplus/hearth.worker.ts'];
    while (queue.length) { const f = queue.pop(); if (seen.has(f)) continue; seen.add(f); let text = fs.readFileSync(path.join(lib, f), 'utf8'); for (const [file, from, to] of plants) if (file === f) text = text.replace(from, () => to); for (const m of text.matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)) { const at = path.posix.join(path.posix.dirname(f), m[1]); const hit = [`${at}.ts`, `${at}/index.ts`].find((x) => fs.existsSync(path.join(lib, x))); if (hit) queue.push(hit); } }
    assert.ok(seen.size > 5); assert.ok(!seen.has('starfieldplus/hearth-boot.ts'), 'the helper thread loads the file that starts it');
    return `${seen.size} files, none of them starts it`;
  },
};
// What is run side by side: a claim, or a part of one.
const JOBS = [['1'], ['2', '--part', '0/2'], ['2', '--part', '1/2'], ['3', '--kind', 'spiral'], ['3', '--kind', 'dwarf'], ['3', '--kind', 'giant'], ['4'], ['5'], ['7'], ['8']];
const child = (args) => new Promise((done) => { const c = spawn(process.execPath, [__filename, ...args], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', (code) => done([code, out])); });
async function all(jobs, each) { const line = [...jobs], hands = Math.max(1, Math.min(4, require('node:os').cpus().length)); await Promise.all(Array.from({ length: hands }, async () => { while (line.length) await each(line.shift()); })); }
(async () => {
  if (argv.includes('--one')) { const k = opt('--one'); try { console.log(`ok ${k}: ${test[k]()}`); } catch (e) { console.log(`RED ${k}: ${e.message.split('\n')[0]}`); process.exit(1); } return; }
  let bad = 0;
  if (argv.includes('--plants')) {
    const names = opt('--plants')?.startsWith('--') || !opt('--plants') ? Object.keys(PLANTS) : opt('--plants').split(',');
    await all(names, async (name) => { const claim = PLANTS[name][3], jobs = name === 'cutball' ? [['3', '--kind', 'giant']] : name === 'cut' || name === 'drags' ? [['3', '--kind', 'spiral']] : name === 'mirrored' ? [['2', '--part', '0/5']] : [[claim]]; const got = await child(['--one', ...jobs[0], '--plant', name]); const red = got[0] !== 0 && got[1].includes(`RED ${claim}`) && !/plant's line/.test(got[1]); if (!red) bad += 1; console.log(`${red ? 'caught' : 'NOT CAUGHT'} ${name}: ${got[1].trim().split('\n')[0].slice(0, 200)}`); });
  } else await all(JOBS.filter((j) => !only || only.includes(j[0])), async (job) => { const [code, out] = await child(['--one', ...job, ...(opt('--base') ? ['--base', opt('--base')] : [])]); if (code !== 0) bad += 1; console.log(out.trim()); });
  if (bad > 0) { console.log(`${bad} not as they should be`); process.exit(1); }
  console.log('PASS');
})();
