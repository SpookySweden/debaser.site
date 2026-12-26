/**
 * GALAXY ARMS (docs/lanes/galaxy-arms/BRIEF.md): into a galaxy, by five places: its clouds.
 *   1 off, every picture is the one the code before it drew (`--base <commit>`; a shallow copy without it says so)
 *   2 in and out by the same rolls, the same clouds at the same place; and a picture of them hangs on where the eye is and on nothing that went before
 *   3 the light never falls below two thirds of the roll before, from the whole galaxy to 500 light-years from a sun (and at a sun far under the disc the galaxy stays in the picture; where the near ways are, on to ten light-years with no dark roll): a young one, another, a grown one; an old one where the suns are joined (its light is its suns: docs/lanes/galaxy-suns)
 *   4 what is painted on a cloud is painted on the cloud: seen from ten places, worked back into the galaxy, it is one picture
 *   5 with the eye still not a flash; on the slow way, ten rolls, no more than a tenth over the dear truth's own count (every dot asked 4 x 4 times; `--truth 8`): three galaxies
 *   6 what is left for the suns: nothing hidden where there is no cloud, and behind one no more light than comes through
 *   7 the page's own way in: told `?arms=1` as the page tells it, and by no tool's hand, the suns are drawn, there from the first picture of the way down; told `?arms=0`, none
 *   8 out again after another sun was taken up from across the galaxy, low in the disc: one rises over it as one goes, and sees it (once one came out flat in its plane, past its rim, into black)
 *   9 the disc's glow and the near ways' band are one light: from 19,000 light-years off a sun to 130 no roll has under 3 cells in 100 an eye sees (brighter than 24 of 255) nor under two thirds of the light before it, in a young, a grown and an old galaxy, at a sun in the disc and at one far under it; and in between never under three quarters of what stands at the darker end
 *   (the times: Temp/arms/browser.cjs, in a real browser)
 * Run: node Temp/check-omega-arms.cjs [--only 1,3]        node Temp/check-omega-arms.cjs --plants (each planted fault must be caught; the ones in the kernel want clang, as GitHub's Linux has it)
 */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawn, spawnSync, execFileSync } = require('node:child_process'), { createHash } = require('node:crypto');
const ROOT = path.join(__dirname, '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const CLOUDS = 'starfieldplus/arms-clouds.ts', KERNEL = 'starfieldplus/arms-kernel.ts', POSTS = 'starfieldplus/posts.ts', ARMSF = 'starfieldplus/arms.ts';
/** name: [file ('C': the kernel's source), what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  on: [ARMSF, 'export const ARMS = { on: false as boolean };', 'export const ARMS = { on: true as boolean };', '1'],
  flat: [POSTS, 'if (was.low === undefined && share <= 0) {', 'if (share <= 0) {', '8'],
  hangs: ['C', 'WORK = TILES = DRAWN = 0; for', 'static i32 often_; often_ += 1; WORK = TILES = DRAWN = 0; P[0] += (often_ & 7) * 2e-4f; for', '2'],
  lamp: [POSTS, 'const LEAVES_ARMS = [0.0025, 0.05] as const;', 'const LEAVES_ARMS = [0.0125, 0.0145] as const;', '3'],
  away: [POSTS, '(y * (ARMS.on ? evenly(0.1, 0.9, away) : 1) + side', '(y + side', '3'],
  swims: ['C', 't = MAX(t, zero);', 't = MAX(tm, zero);', '4'],
  drifts: ['C', 'c->s[0] = q[8];', 'c->s[0] = q[8] + P[0] * 6;', '5'],
  veiled: [CLOUDS, 'Object.assign(seam, { w, h, veil, veilFar: far, square });', 'Object.assign(seam, { w, h, veil: new Float32Array(w * h).fill(1), veilFar: far, square: null });', '6'],
  blued: ['C', 'through[3] = {MUL(F(0.5f), ADD(t, wasm_f32x4_sqrt(t))), t, MUL(F(0.5f), ADD(t, MUL(t, t)))}', 'through[3] = {MUL(F(0.5f), ADD(t, MUL(t, t))), t, MUL(F(0.5f), ADD(t, wasm_f32x4_sqrt(t)))}', '6'],
  fades: ['starfieldplus/hearth-live.ts', '  look.tells = way.away === undefined ? 0 : ', '  look.tells = 0 * ', '9'],
  steep: [POSTS, '[0.13, 0.026], [0.07, 0.016], [0.035, 0.007]', '[0.13, 0.026], [0.07, 0.045], [0.035, 0.026]', '9'],
  nobody: ['starfieldplus/hearth-live.ts', 'Object.assign(SUNS, { in: sunsIn, ready: sunsReady });', '', '7'],
  unheard: ['cyclical/dive.ts', '    wayIn(action === ARMS_ON);', '    void wayIn;', '7'],
  late: ['starfieldplus/hearth-live.ts', '&& SUNS.ready?.(sunsLook(look, map, ask)) === false) return NO_WAY;', '&& false) return NO_WAY;', '7'],
};
const only = opt('--only', null)?.split(','), plant = opt('--plant', null);
/** The kernel built anew out of a changed source, as a plant in the file that holds it. */
function rebuilt(from, to) {
  const c = fs.readFileSync(path.join(ROOT, 'Temp/arms/clouds.c'), 'utf8'); assert.equal(c.split(from).length, 2, `the planted line is not in clouds.c once: ${from}`); const T = fs.mkdtempSync(path.join(os.tmpdir(), 'arms-')); fs.writeFileSync(`${T}/a.c`, c.replace(from, () => to));
  execFileSync('clang', ['--target=wasm32', '-O3', '-msimd128', '-ffp-contract=off', '-fno-math-errno', '-nostdlib', '-ffreestanding', '-mbulk-memory', '-c', `${T}/a.c`, '-o', `${T}/a.o`]); const ld = fs.readdirSync('/usr/bin').filter((n) => /^wasm-ld/.test(n)).sort().pop(); execFileSync(`/usr/bin/${ld}`, ['--no-entry', '--export-memory', '--strip-all', '--max-memory=536870912', `${T}/a.o`, '-o', `${T}/a.wasm`]);
  return [KERNEL, 'export const ARMS_KERNEL =', `export const ARMS_KERNEL = '${fs.readFileSync(`${T}/a.wasm`).toString('base64')}';\nexport const WAS =`];
}
const planted = () => { if (plant === null) return []; const [f, a, b] = PLANTS[plant]; return [f === 'C' ? rebuilt(a, b) : [f, a, b]]; };
const hash = (a) => createHash('sha1').update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 16);
const AGES = { young: [0.3, ['young', 'burning']], grown: [0.42, ['burning', 'young']], old: [0.66, ['fading', 'ember', 'spent', 'burning']] };
/** Into a galaxy with all of it on, seen whole. */
function whole(age, nth, w = 384, h = 216) {
  const { side, dotOf, into } = require('./hearth/kit.cjs'), [f, stages] = AGES[age], me = side(ROOT, { hearth: true, w, h, f, plants: planted() }); me.L(POSTS).POSTS.on = true; me.L(ARMSF).ARMS.on = true; /* (The page makes the clouds' folds in the web, before one goes in; this ride begins inside. Claim 7 has them late.) */ while (!me.L('starfieldplus/posts-haze.ts').foldsAhead()); const g = into(me, dotOf(me, 'spiral', nth, stages)), W = me.L('starfieldplus/whereabouts.ts'), R = g.portrait.radius;
  me.g = g; me.R = R; me.cam = () => W.galaxyCameraOf(g); me.far = () => { const c = me.cam(); return Math.hypot(c.x, c.y, c.z) / R; }; me.roll = (way) => { me.act(way); for (let j = 0; j < 26; j += 1) { me.step(); if (j % 4 === 3) me.draw(); } me.draw(); }; me.env.pointer = { x: w / 2, y: h / 2, down: false };
  for (let k = 0; k < 12 && me.far() < 2.5; k += 1) me.roll('wheel-out'); for (let k = 0; k < 120; k += 1) { me.step(); if (k % 4 === 0) me.draw(); } me.goal = () => { const v = g.visit; return v ? v.heart ?? v.spot ?? g.systems[v.system] : null; }; me.away = () => { const c = me.cam(), q = me.goal(); return q ? Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z) / R : 9; }; return me;
}
/** Points at a sun half way out, wherever it is in the picture now. */
function aimAt(me) {
  const { g, R, env } = me, N = me.L('starfieldplus/sun-now.ts'), at = (s) => { const c = me.cam(), d = [s.x - c.x, s.y - c.y, s.z - c.z], q = d[0] * c.fx + d[1] * c.fy + d[2] * c.fz; return q <= 0 ? null : [env.w / 2 + ((d[0] * c.rx + d[1] * c.ry + d[2] * c.rz) * c.focal) / q, env.h / 2 - ((d[0] * c.ux + d[1] * c.uy + d[2] * c.uz) * c.focal) / q]; };
  if (me.sun === undefined) { const l = g.systems.map((s, k) => [k, s]).filter(([k, s]) => { const r = Math.hypot(s.x, s.z) / R, q = N.sunHere(g, k); return r > 0.35 && r < 0.6 && (me.under !== undefined ? s.y / R < -0.02 && s.y / R > -0.075 : Math.abs(s.y) / R < 0.01) && s.planets.length > 1 && (!q || (q.state === 'shining' && q.light > 0.5)) && at(s); }); me.sun = l[Math.floor(l.length * (me.under ?? 0.7))]?.[0] ?? 0; }
  // (Under the disc: once it follows such a sun, on to that one, or it slips to another, in the disc.)
  const now = me.under === undefined || !g.visit || g.visit.heart || g.visit.spot ? null : g.visit.system; if (now !== null && g.systems[now].y / R < -0.02) me.sun = now;
  const p = at(g.systems[me.sun]); if (p) env.pointer = { x: p[0], y: p[1], down: false };
}
const light = (px, ground) => { let s = 0; for (const q of px) { const p = q || ground; s += 0.3 * (p & 255) + 0.5 * ((p >>> 8) & 255) + 0.2 * ((p >>> 16) & 255) - 5; } return s / px.length; };
const kernelOf = () => { const { loader } = require('./no-hitch/kit.cjs'), { ways, camOf } = require('./arms/kit.cjs'), L = loader(ROOT, planted()), C = L(CLOUDS); return { C, k: C.cloudKernel(), folds: L('starfieldplus/nebula/folds.ts').foldsTable(), ways, camOf, L }; };

const test = {
  1() {
    const base = opt('--base', 'b82799844'), has = spawnSync('git', ['cat-file', '-e', `${base}^{commit}`], { cwd: ROOT }).status === 0; if (!has) return `NOT PROVED HERE: this copy has no commit ${base}`;
    const { side, dotOf, into } = require('./hearth/kit.cjs'); let tick = 0; const own = performance.now; performance.now = () => (tick += 0.01);
    const film = (root, p) => { tick = 1000; const g = [], me = side(root, { hearth: true, plants: p }); if (p.length) me.L(POSTS).POSTS.on = true; into(me, dotOf(me, 'spiral', 3)); me.env.pointer = { x: 170, y: 130, down: false }; for (const [way, many] of [['wheel-in', 22], ['wheel-out', 25]]) for (let k = 0; k < many; k += 1) { me.act(way); for (let j = 0; j < 8; j += 1) { me.step(); if (j === 4 && k % 2 === 0) { me.draw(); g.push(hash(me.px)); } } } return g; };
    const [a, b] = [film(base, []), film(ROOT, planted())]; performance.now = own; const n = a.findIndex((x, k) => x !== b[k]); assert.equal(n, -1, `picture ${n} of ${a.length} is not the one ${base} draws`); return `${a.length} pictures, dot for dot`;
  },
  2() {
    const { C, k, folds, ways, camOf } = kernelOf(), K = ways('young', 0), all = C.cloudsOf(K.seed & 0xffff, K.map, 1, 1), n = 384 * 216, one = (q) => { C.cloudsOnly(k, 384, 216, camOf(K.slow[q]), K.unit, all, folds, 1); k.whole(384, 216); return hash(new Float32Array(k.memory.buffer, k.at(4), n)) + hash(new Float32Array(k.memory.buffer, k.at(6), n)); };
    const there = [40, 150, 230, 330, 420].map(one); one(900); const back = [420, 330, 230, 150, 40].map(one).reverse(); assert.deepEqual(back, there, 'the same place gives another picture the second time');
    // (And in the engine itself: the rolls out are the rolls in.)
    const me = whole('young', 0), hour = me.now, own = me.step; /* (The hour stands still: in the minute and a half of these rolls a galaxy ages by a sixth, and truly has other clouds.) */ me.step = () => { me.now = hour; own(); }; const S = me.L('starfieldplus/arms-seam.ts').seam, seen = []; const keep = () => { for (let j = 0; j < 90; j += 1) me.step(); me.draw(); const c = me.cam(); return { at: [c.x, c.y, c.z].map((v) => v / me.R), veil: S.veil.slice() }; }; for (let r = 0; r < 24; r += 1) { aimAt(me); seen.push(keep()); me.roll('wheel-in'); } let worst = 0, off = 0, many = 0; me.env.pointer = { x: 192, y: 108, down: false };
    for (let r = 23; r >= 14; r -= 1) { me.roll('wheel-out'); const now = keep(), was = seen[r], far = Math.hypot(...now.at.map((v, i) => v - was.at[i])); off = Math.max(off, far); let d = 0; for (let i = 0; i < n; i += 1) d += Math.abs(now.veil[i] - was.veil[i]) / n; worst = Math.max(worst, d); many += 1; } assert.ok(off < 0.002, `rolled out the eye is ${off.toFixed(4)} radii from where it was`); assert.ok(worst < 0.02, `the clouds differ by ${worst.toFixed(3)} of all light on the way out`); return `five places twice, dot for dot; ${many} rolls out of the engine: at most ${off.toFixed(5)} radii and ${(worst * 100).toFixed(2)} in 100 apart`;
  },
  3() {
    const says = [], suns = fs.existsSync(path.join(ROOT, 'app/lib/backdrops/starfieldplus/arms-suns.ts')), near = fs.existsSync(path.join(ROOT, 'app/lib/backdrops/starfieldplus/near-ways.ts'));
    for (const [age, nth] of [['young', 0], ['young', 1], ['grown', 0], ...(suns ? [['old', 0]] : [])]) { const me = whole(age, nth); let was = null, worst = [9, 0], n = 0; for (; n < 42 && me.away() > 0.0125; n += 1) { aimAt(me); me.roll('wheel-in'); const l = light(me.px, me.ground); if (me.away() < 0.01) break; if (was !== null && was > 4) worst = l / was < worst[0] ? [l / was, n + 1] : worst; was = l; } assert.ok(n > 20 && n < 42, `${age} ${nth}: ${n} rolls and not there`); says.push(`${age} ${nth}: least ${worst[0].toFixed(2)} (roll ${worst[1]})`); assert.ok(worst[0] >= 0.6667, `${age} ${nth}: at roll ${worst[1]} the light is ${worst[0].toFixed(2)} of the roll before`); }
    // To a sun far under the disc: the galaxy stays in the picture. (One looked steeply down at it, and away from the galaxy.) Then, where the near ways are, on to ten light-years: they have the picture there.
    for (const [age, nth] of [['young', 0], ['grown', 0]]) { let me, seen, kept = false; for (const which of [0.7, 0.4, 0.1, 0.9, 0.55]) { me = whole(age, nth); me.under = which; if (near) me.L('starfieldplus/near-ways.ts').NEAR_WAYS.on = true; seen = []; for (let n = 0; n < 62 && me.away() > (near ? 0.0002 : 0.022); n += 1) { aimAt(me); me.roll('wheel-in'); seen.push([me.away(), light(me.px, me.ground)]); } const v = me.g.visit; kept = !!v && !v.heart && !v.spot && v.system === me.sun && me.g.systems[me.sun].y / me.R < -0.02 && me.away() <= 0.022; if (kept) break; } assert.ok(kept, `${age} ${nth}: no ride came to a sun far under the disc: this proves nothing`);
      const say = seen.filter(([d]) => d < 0.12).map(([d, l]) => `${(d * 50000).toFixed(0)}: ${l.toFixed(1)}`).join(', '), at = (d) => seen.find(([q]) => q <= d)?.[1]; if (argv.includes('--say')) console.log(`  ${age} ${nth}, a sun ${(-me.g.systems[me.sun].y / me.R * 50000).toFixed(0)} light-years under the disc: ${say}`); const [a, b] = [at(0.075), at(0.024)];
      assert.ok(a !== undefined && b !== undefined, `${age} ${nth}: never came to the sun under the disc (${say})`); assert.ok(b >= a / 2, `${age} ${nth}: at a sun far under the disc one looks away: light ${a.toFixed(1)}, then ${b.toFixed(1)}`); says.push(`${age} ${nth} to a sun far under the disc: ${a.toFixed(1)}, then ${b.toFixed(1)}`);
      if (near) { const last = seen.filter(([d]) => d <= 0.024); assert.ok(last[last.length - 1][0] <= 0.0002, `${age} ${nth}: never at the sun (${say})`); for (let i = 1; i < last.length; i += 1) assert.ok(last[i - 1][1] < 2 || last[i][1] >= last[i - 1][1] * 0.6, `${age} ${nth}: ${(last[i][0] * 50000).toFixed(0)} light-years from the sun the light is ${last[i][1].toFixed(1)}, a roll before ${last[i - 1][1].toFixed(1)}`); const least = Math.min(...last.map((q) => q[1])); assert.ok(least > 1, `${age} ${nth}: dark on the way to the sun, ${least.toFixed(1)}`); says.push(`on to it never under ${least.toFixed(1)}`); } }
    if (!near) says.push('from 1,100 light-years on NOT PROVED HERE: the near ways are not in this tree'); return says.join(', ');
  },
  4() {
    const { C, k, folds, ways } = kernelOf(), K = ways('young', 0), all = C.cloudsOf(K.seed & 0xffff, K.map, 1, 1), [w, h] = [384, 216]; let least = 1, tried = 0;
    for (let i = 0; i < 620 && tried < 6; i += 47) { const o = i * 16, l = all.list.slice(); for (let j = 0; j < all.many; j += 1) if (j !== i) l[j * 16 + 12] = 0; const [x, y, z, ca, sa, ra, , rc] = l.subarray(o, o + 8); tried += 1; let first = null;
      // (Ten places over it, looking down on it, some 14 degrees apart in all: its level cut is the one that is seen.)
      for (let q = 0; q < 10; q += 1) { const lean = (q - 4.5) * 0.027, D = ra * 4, eye = [x + D * Math.sin(lean) * ca, y + D * Math.cos(lean), z + D * Math.sin(lean) * sa], f = [-Math.sin(lean) * ca, -Math.cos(lean), -Math.sin(lean) * sa], r = [-sa, 0, ca], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], focal = 420, cam = { x: eye[0], y: eye[1], z: eye[2], fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal }; C.cloudsOnly(k, w, h, cam, 1, { list: l, many: all.many }, folds, 1); const T = new Float32Array(k.memory.buffer, k.at(4), w * h).slice(), got = [];
        for (let a = -0.6; a <= 0.6; a += 0.03) for (let c = -0.6; c <= 0.6; c += 0.06) { const p = [x + a * ra * ca - c * rc * sa, y, z + a * ra * sa + c * rc * ca], d = p.map((v, n) => v - eye[n]), t = d[0] * f[0] + d[1] * f[1] + d[2] * f[2], X = w / 2 + ((d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) * focal) / t - 0.5, Y = h / 2 - ((d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) * focal) / t - 0.5, X0 = Math.floor(X), Y0 = Math.floor(Y), at = (m, n) => T[Math.max(0, Math.min(h - 1, Y0 + n)) * w + Math.max(0, Math.min(w - 1, X0 + m))]; got.push((at(0, 0) * (X0 + 1 - X) + at(1, 0) * (X - X0)) * (Y0 + 1 - Y) + (at(0, 1) * (X0 + 1 - X) + at(1, 1) * (X - X0)) * (Y - Y0)); }
        if (first === null) { first = got; continue; } const m = (v) => v.reduce((s, e) => s + e, 0) / v.length, [ma, mb] = [m(first), m(got)]; let [ab, aa, bb] = [0, 0, 0]; got.forEach((v, n) => { ab += (first[n] - ma) * (v - mb); aa += (first[n] - ma) ** 2; bb += (v - mb) ** 2; }); if (aa > 0.5) least = Math.min(least, ab / Math.sqrt(aa * bb)); } }
    assert.ok(least > 0.975, `worked back into the galaxy, what is painted on a cloud agrees to ${least.toFixed(3)} only`); return `${tried} clouds, ten places each: alike to ${least.toFixed(3)} at the least`;
  },
  async 5() {
    const { run } = require('./arms/count.cjs'), P = planted(), says = [], still = run({ still: true, part: '0/32', plants: P }); assert.deepEqual([still.flash, still.leap], [0, 0], 'with the eye still it flashes');
    // (All ten rolls, 960 pictures, in parts side by side: each part's count is its own pictures'.)
    const jobs = []; for (const [age, nth] of only5) for (const truth of [1, Number(opt('--truth', 4))]) for (let q = 0; q < 6; q += 1) jobs.push({ age, nth, truth, part: `${q}/6` }); const got = new Map(); await pool(jobs.sort((a, b) => b.truth - a.truth), CORES, async (o) => { const r = await child(['--count', JSON.stringify(o), ...(plant && o.truth === 1 ? ['--plant', plant] : [])]), m = /^COUNTED (\d+) (\d+)/m.exec(r.out); assert.ok(m, r.out.slice(0, 300)); const k = `${o.age} ${o.nth} ${o.truth === 1 ? 'mine' : 'true'}`, was = got.get(k) ?? [0, 0]; got.set(k, [was[0] + Number(m[1]), was[1] + Number(m[2])]); });
    let bad = ''; for (const [age, nth] of only5) { const [a, b] = ['mine', 'true'].map((n) => got.get(`${age} ${nth} ${n}`)); says.push(`${age} ${nth}: ${a[0]} flashes and ${a[1]} leaps, the truth ${b[0]} and ${b[1]}`); /* (And one change in twenty pictures over that: where a galaxy has next to none, one cloud's edge gliding by at just over the line that counts instead of just under it is not a flicker.) */ if (a[0] + a[1] > 1.1 * (b[0] + b[1]) + 48 || a[0] > 1.1 * b[0] + 10) bad = says[says.length - 1]; } assert.equal(bad, '', bad); return `the eye still: none; ${says.join('; ')}`;
  },
  6() {
    const { C, k, folds, ways, camOf, L } = kernelOf(), K = ways('young', 0), all = C.cloudsOf(K.seed & 0xffff, K.map, 1, 1), M = L('starfieldplus/arms-seam.ts'); let hid = 0, clear = 0; for (const [q, w, h] of [[150, 384, 216], [230, 384, 216], [230, 478, 259], [330, 600, 323]]) { const cam = camOf(K.slow[q], w / 384), px = new Uint32Array(w * h).fill(0xffc8c8c8); const drawn = C.drawClouds(px, w, h, cam, K.unit, all, folds, { rose: [0, 0, 0], blue: [0, 0, 0] }, 1, 0xff000000); assert.ok(drawn); const S = M.seam; assert.equal(S.veil.length, w * h);
      for (let i = 0; i < w * h; i += 1) { const [red, seen, blue] = [0, 8, 16].map((s) => ((px[i] >>> s) & 255) / 200); assert.ok(red >= seen - 0.006 && seen >= blue - 0.006, `dot ${i} of ${w} x ${h}: blue comes through before red`); /* (Green is the measure the suns are told; red comes through sooner, blue later.) */ assert.ok(Math.abs(seen - S.veil[i]) < 0.012, `dot ${i} of ${w} x ${h}: ${seen.toFixed(3)} of the light comes through, the suns are told ${S.veil[i].toFixed(3)}`); if (S.veil[i] < 0.5) { hid += 1; assert.ok(S.veilFar[i] > 0 && S.veilFar[i] < 3); assert.equal(M.through(S, i, S.veilFar[i] * 0.9), 1); assert.ok(Math.abs(M.through(S, i, S.veilFar[i] * 1.1) - S.veil[i]) < 1e-6); } else if (S.veil[i] === 1) { clear += 1; assert.equal(M.through(S, i, 9), 1); } } } assert.ok(hid > 5000 && clear > 5000); return `four pictures in three windows: ${hid} dots behind a cloud, ${clear} clear`;
  },
  8() {
    const { run, AGES: ages } = require('./arms/out.cjs'), { list } = run({ age: ages.grown, nth: 1, which: 0.9, per: 14, rollsOut: 24, plants: planted() }), out = list.filter((q) => q.way === 'out' && q.far > 1.25 && q.far < 2.3 && q.rung === 'galaxy'); assert.ok(new Set(list.map((q) => q.sun)).size > 1, 'no other sun was taken up: this ride proves nothing'); assert.ok(out.length >= 2, 'never out'); const low = Math.min(...out.map((q) => q.high / q.far)), dim = Math.min(...out.map((q) => q.light)); assert.ok(low > 0.15 && dim > 6, `${low.toFixed(3)} of the way off is all it stands over the disc; light ${dim.toFixed(1)}`); return `at the least ${low.toFixed(2)} of the way off over the disc, light ${dim.toFixed(1)}`;
  },
  7() {
    const { side, dotOf, into } = require('./hearth/kit.cjs'), me = side(ROOT, { hearth: true, f: 0.3, plants: planted() }), A = me.L(ARMSF), P = me.L(POSTS), M = me.L('starfieldplus/arms-suns.ts'), S = me.L('starfieldplus/arms-seam.ts'), H = me.L('starfieldplus/hearth-live.ts'); assert.deepEqual([A.ARMS.on, P.POSTS.on], [false, false]);
    assert.equal(A.armsAsked('?a=2&arms=1'), true); assert.equal(A.armsAsked('?arms=0'), false); assert.equal(A.armsAsked('?harms=1'), null); me.act(A.ARMS_ON); assert.deepEqual([A.ARMS.on, P.POSTS.on], [true, true], 'the sky does not hear it');
    /* (The clouds' folds come late, by the helper, and after the same number of pictures on every machine: made here by the page they came by the real clock, and on a slow one never.) */ const table = me.L('starfieldplus/nebula/folds.ts').foldsTable(), pics = { n: 0, thread: null }, draw0 = me.draw; me.L('starfieldplus/folds-helper.ts').foldsThread.start = () => (pics.thread = { onmessage: null, onerror: null, postMessage() {}, terminate() {} }); me.draw = (...a) => { if (pics.thread?.onmessage && (pics.n += 1) === 60) pics.thread.onmessage({ data: table }); return draw0(...a); };
    const g = into(me, dotOf(me, 'spiral', 0)), W = me.L('starfieldplus/whereabouts.ts'), seen = []; void H; const own = S.SUNS.in; assert.ok(own, 'nobody draws the suns'); let made = null; S.SUNS.in = (px, w, h, c, u, look, share) => { made ??= M.sunsReady(look); const was = px.slice(); own(px, w, h, c, u, look, share); let n = 0; for (let i = 0; i < px.length; i += 1) if (px[i] !== was[i]) n += 1; seen.push([share, n]); };
    for (let k = 0; k < 12 && Math.hypot(...['x', 'y', 'z'].map((v) => W.galaxyCameraOf(g)[v])) / g.portrait.radius < 2.5; k += 1) { me.act('wheel-out'); for (let j = 0; j < 26; j += 1) { me.step(); me.draw(); } } for (let k = 0; k < 90; k += 1) { me.step(); me.draw(); } seen.length = 0; me.env.pointer = { x: 170, y: 130, down: false };
    for (let k = 0; k < 14; k += 1) { me.act('wheel-in'); for (let j = 0; j < 26; j += 1) { me.step(); me.draw(); } } const first = seen.findIndex(([s]) => s > 0.2), whole = seen.filter(([s]) => s > 0.9); assert.ok(whole.length > 20, 'the suns are never asked for'); assert.ok(pics.n >= 60, 'the folds were never asked of their helper'); assert.equal(made, true, 'the first picture of the way down asks for suns nobody has made yet'); assert.ok(seen[first][1] > 10, `${seen[first][1]} dots of suns in the first picture that has a fifth of the way down`); assert.ok(Math.min(...whole.map((v) => v[1])) > 1500, 'among the arms some picture has hardly a sun');
    me.act(A.ARMS_OFF); seen.length = 0; for (let k = 0; k < 5; k += 1) { me.step(); me.draw(); } assert.equal(seen.length, 0); return `${seen.length} asked when off; from the first picture on, ${whole.length} pictures with ${Math.min(...whole.map((v) => v[1]))} dots of suns at the least`;
  },
  9() {
    const says = [], LAWS = [];
    for (const [age, which] of [['young', null], ['grown', null], ['old', null], ['young', 0.7], ['grown', 0.7], ['old', 0.7]]) {
      let me, seen, kept = which === null;
      for (const under of which === null ? [undefined] : [0.7, 0.4, 0.1, 0.9, 0.55]) {
        me = whole(age, 0); if (under !== undefined) me.under = under; me.L('starfieldplus/near-ways.ts').NEAR_WAYS.on = true; seen = [];
        for (let n = 0; n < 62 && me.away() > 0.0026; n += 1) { aimAt(me); me.roll('wheel-in'); let bright = 0; for (const q of me.px) { const p = q || me.ground; if (0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255) > 24) bright += 1; } seen.push([me.away() * 50000, light(me.px, me.ground), (100 * bright) / me.px.length]); }
        if (under === undefined) break; const v = me.g.visit; kept = !!v && !v.heart && !v.spot && v.system === me.sun && me.g.systems[me.sun].y / me.R < -0.02 && me.away() <= 0.022; if (kept) break;
      }
      const name = `${age}, a sun ${which === null ? 'in the disc' : 'under it'}`, on = seen.filter(([d]) => d < 19000 && d > 130);
      assert.ok(kept && on.length >= 12, `9 ${name}: no such ride (${on.length} rolls): this proves nothing`); if (argv.includes('--say')) console.log(`  ${name}: ${on.map((q) => `${q[0].toFixed(0)}: ${q[1].toFixed(1)}, ${q[2].toFixed(1)}`).join(' | ')}`);
      const least = on.reduce((a, b) => (b[2] < a[2] ? b : a)), drop = on.slice(1).map((q, i) => [q[1] / on[i][1], q[0]]).reduce((a, b) => (b[0] < a[0] ? b : a));
      assert.ok(least[2] >= 3, `9 ${name}: ${least[0].toFixed(0)} light-years off only ${least[2].toFixed(1)} cells in 100 are to be seen`); assert.ok(drop[0] >= 0.6667, `9 ${name}: ${drop[1].toFixed(0)} light-years off the light is ${drop[0].toFixed(2)} of the roll before`);
      // (The law: never under what stands at either end, whichever is less. Held at three quarters: at a sun in the disc an old galaxy misses it by a fifth, a grown one by a tenth.)
      const ends = Math.min(on[0][1], on[on.length - 1][1]), low = on.reduce((a, b) => (b[1] < a[1] ? b : a)); LAWS.push([name, low[1] / ends, low[0]]);
      says.push(`${name}: ${least[2].toFixed(1)}, ${drop[0].toFixed(2)}`);
    }
    if (argv.includes('--say')) console.log(LAWS.map((q) => `${q[0]}: ${q[1].toFixed(2)} at ${q[2].toFixed(0)}`).join('; ')); for (const [name, much, off] of LAWS) assert.ok(much >= 0.75, `9 ${name}: ${off.toFixed(0)} light-years off the light is ${much.toFixed(2)} of what stands at the darker end`);
    return `the least to be seen, in 100 cells, and the least of a roll's light kept: ${says.join('; ')}`;
  },
};
const CORES = Math.max(1, Math.min(4, os.cpus().length)), only5 = [['young', 0], ['young', 1], ['grown', 0]];
const child = (args) => new Promise((done) => { const p = spawn(process.execPath, [__filename, ...args], { cwd: ROOT }); let out = ''; p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d)); p.on('close', (code) => done({ code, out })); });
async function pool(list, many, work) { const q = [...list]; await Promise.all(Array.from({ length: many }, async () => { while (q.length) await work(q.shift()); })); }
(async () => {
  if (argv.includes('--count')) { const { flash, leap } = require('./arms/count.cjs').run({ ...JSON.parse(opt('--count')), plants: planted() }); console.log(`COUNTED ${flash} ${leap}`); return; }
  if (argv.includes('--one')) { const n = opt('--one'); try { console.log(`ok   ${n}  ${await test[n]()}`); } catch (e) { console.log(`FAIL ${n}  ${e.message.split('\n')[0]}`); process.exit(1); } return; }
  const cores = CORES, extra = ['--base', '--truth'].flatMap((n) => (opt(n, null) ? [n, opt(n)] : [])); let bad = 0; require('./arms/kit.cjs');
  if (argv.includes('--plants')) { await pool(Object.entries(PLANTS).filter(([, p]) => !only || only.includes(p[3])), cores, async ([name, p]) => { const r = await child(['--one', p[3], '--plant', name, ...extra]), caught = r.code === 1 && /^FAIL/m.test(r.out) && !/plant's line|planted line/.test(r.out); if (!caught) bad += 1; console.log(`${caught ? 'caught' : 'MISSED'} ${name}: ${r.out.trim().split('\n').pop().slice(0, 220)}`); }); console.log(bad ? `${bad} planted faults missed` : 'every planted fault is caught'); process.exit(bad ? 1 : 0); }
  /* (The fifth fills every core by itself.) */ const asked = only ?? Object.keys(test); for (const some of [asked.filter((n) => n !== '5'), asked.filter((n) => n === '5')]) await pool(some, cores, async (n) => { const r = await child(['--one', n, ...extra]); if (r.code !== 0) bad += 1; console.log(r.out.trim()); }); console.log(bad ? `${bad} FAILED` : 'all good'); process.exit(bad ? 1 : 0);
})();
