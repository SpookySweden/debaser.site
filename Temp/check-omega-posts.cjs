/**
 * THE POSTS (docs/lanes/the-posts/BRIEF.md), round 1: a galaxy's map at rest, and the way down through its disc.
 *   1 off, every picture is the one the code before it drew: into a galaxy, down among its arms, out, a dwarf (against the commit it was begun on; `--base <commit>`; a shallow copy without it says so)
 *   2 the map comes only at rest and only at the post, 0.8 s after the view stands; a roll puts it out in 0.15 s; the pointer alone leaves it; motion off it is there or not
 *   3 every name stands beside its own thing (the sun it names, where the engine draws that sun), no two overlap, none is on the heart, on a road or on a border: five galaxies, three windows
 *   4 in and out by the same rolls: the same places, dot for dot the same disc; and the light changes by no more than 5 in 100 a roll
 *   5 IT CLOSES: at the lowest point no square of the picture has more than a tenth of bare black; and along every line of sight the gas grows with the distance as the sum of a disc that thins out evenly has it: no step, no gap
 *   6 what one points at stays within two cells of its place all the way down and out
 *   7 every sun one can visit is where it was, with its name and its pointer
 *   (the times: Temp/posts/browser.cjs; what pops: Temp/posts/slow.cjs, pops.cjs)
 * Run: node Temp/check-omega-posts.cjs [--only 1,3]        node Temp/check-omega-posts.cjs --plants (each planted fault must be caught). About a minute each on four cores.
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), { spawn, spawnSync } = require('node:child_process'), { createHash } = require('node:crypto');
const { open, side, dotOf, into } = require('./posts/kit.cjs'), { sizeOf } = require('./posts/map.cjs');
const ROOT = path.join(__dirname, '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const POSTS = 'starfieldplus/posts.ts', MAP = 'cyclical/post-map.ts', HAZE = 'starfieldplus/posts-haze.ts', LIVE = 'starfieldplus/hearth-live.ts';
/** name: [file, what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  on: [POSTS, 'export const POSTS = { on: false as boolean };', 'export const POSTS = { get on() { return true; }, set on(v: boolean) { void v; } };', '1'],
  rolling: [MAP, '  const stands = moved < STILL && post.glide === null && !post.rolled &&', '  const stands =', '2'],
  onway: [MAP, 'Math.abs(rollsOff(galaxy, kind)) <= POST.rolls + 0.05 && allIn(galaxy, kind, c);\n  post.stands', 'true;\n  post.stands', '2'],
  carried: [MAP, 'Math.abs(Math.log(to / visit.shown)) > Math.log(POST.step) * (POST.rolls + 0.3)', 'false', '2'],
  mirrored: [MAP, "names.push({ id: `sun-${k}`, text: s.name, kind: 'sun', star: k, x: p.x,", "names.push({ id: `sun-${k}`, text: s.name, kind: 'sun', star: k, x: w - p.x,", '3'],
  heaped: ['post-names.ts', '    if (out.some((o) =>', '    if (false && out.some((o) =>', '3'],
  crossed: ['post-names.ts', 'const { heart, lines = [] } = says;', 'const { heart } = says; const lines: number[] = [];', '3'],
  another: [POSTS, '  const low = (visit.low ??= begun(', '  if (visit.zoom > visit.shown * 1.0005) return own;\n  const low = (visit.low ??= begun(', '4'],
  sheets: [HAZE, 'LOOK.until], 34);', '[0.05, 0.15, 0.35, 0.8, 9].findLast((v) => v <= LOOK.until) ?? 0.01], 34);', '5'],
  black: [HAZE, 'old: [0.27, 0.12] as Two', 'old: [0.27, 0] as Two', '5'],
  unturned: ['cyclical/road.ts', '  turnFrom(camera, rayOf(camera, w, h, wantX, wantY),', '  if (visit.low === undefined) turnFrom(camera, rayOf(camera, w, h, wantX, wantY),', '6'],
  ring: [POSTS, '(hasWay(state) ? 1 - evenly(1.02, 1.12, 1 + state.outer.p) : 1)', '1', '8'],
  moved: ['starfieldplus/draw-systems.ts', 'if (near && sunInFront && drawn < MOST_DRAWN) {\n      s.kind[drawn] = 0;\n      s.sx[drawn] = where.sx;', 'if (near && sunInFront && drawn < MOST_DRAWN) {\n      s.kind[drawn] = 0;\n      s.sx[drawn] = where.sx + (f.hearth >= 1 ? 3 : 0);', '7'],
};
const only = opt('--only', null)?.split(','), plant = opt('--plant', null), plants = plant ? [PLANTS[plant].slice(0, 3)] : [];
const hash = (a) => createHash('sha1').update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 16);
const light = (px, ground) => { let s = 0; for (const q of px) { const p = q || ground; s += 0.3 * (p & 255) + 0.5 * ((p >>> 8) & 255) + 0.2 * ((p >>> 16) & 255); } return (s / px.length / 255) * 100; };
const rest = (me, many) => { for (let k = 0; k < many; k += 1) { me.step(); if (k % 3 === 0) me.draw(); } };
const followed = (me) => { const v = me.g.visit; return v.heart ?? v.spot ?? me.g.systems[v.system]; };
const cellOf = (c, p, w, h) => { const [x, y, z] = [p.x - c.x, p.y - c.y, p.z - c.z], d = x * c.fx + y * c.fy + z * c.fz; return [w / 2 + ((x * c.rx + y * c.ry + z * c.rz) * c.focal) / d, h / 2 - ((x * c.ux + y * c.uy + z * c.uz) * c.focal) / d, d]; };

const test = {
  1() {
    const base = opt('--base', 'e2e36f3d'), has = spawnSync('git', ['cat-file', '-e', `${base}^{commit}`], { cwd: ROOT }).status === 0; if (!has) return `NOT PROVED HERE: this copy has no commit ${base}`;
    let tick = 0; const own = performance.now; performance.now = () => (tick += 0.01);
    const film = (root, p) => {
      tick = 1000; const g = [], me = side(root, { hearth: true, plants: p }), keep = () => { me.draw(); g.push(hash(me.px)); };
      for (const [kind, nth, inward] of [['spiral', 3, 22], ['dwarf', 0, 10]]) { if (g.length) { for (let k = 0; k < 40 && me.state.rung !== 'cosmos'; k += 1) { me.act('wheel-out'); for (let j = 0; j < 10; j += 1) me.step(); } } into(me, dotOf(me, kind, nth)); keep(); me.env.pointer = { x: 170, y: 130, down: false }; for (const [way, many] of [['wheel-in', inward], ['wheel-out', inward + 3]]) for (let k = 0; k < many; k += 1) { me.act(way); for (let j = 0; j < 8; j += 1) { me.step(); if (j === 4 && k % 3 === 0) keep(); } } keep(); }
      return g;
    };
    const [a, b] = [film(base, []), film(ROOT, plants)]; performance.now = own; assert.equal(a.length, b.length); const n = a.findIndex((x, k) => x !== b[k]); assert.equal(n, -1, `picture ${n} of ${a.length} is not the one ${base} draws`); return `${a.length} pictures, cell for cell`;
  },
  2() {
    const me = open({ nth: 3, plants }), M = me.L(MAP), now = () => M.mapNow(me.g), T = M.COMES; me.point(192, 108);
    // (At the post: how long from the last movement till it begins.)
    let stood = 0, last = null, began = null; for (let k = 0; k < 240 && began === null; k += 1) { me.step(); me.draw(); const c = me.cam(), at = [c.x, c.y, c.z, c.fx * me.R, c.fy * me.R]; const moved = last === null ? 9 : Math.max(...at.map((v, n) => Math.abs(v - last[n]))) / me.R; last = at; stood = moved < 1e-5 ? stood + 1 / 60 : 0; if (now().suns > 0) began = stood; }
    assert.ok(began !== null, 'at rest at the post no map comes'); assert.ok(began >= T.after - 0.25 && began <= T.after + 0.15, `it comes ${began.toFixed(2)} s after the view stands`);
    rest(me, 100); assert.deepEqual([now().suns, now().rest], [1, 1], 'it is not all there after 1.2 s more');
    me.point(250, 60); rest(me, 30); assert.equal(now().suns, 1, 'the pointer alone puts it out');
    // A roll: gone in 0.15 s; and never there while one rolls on.
    me.act('wheel-in'); let gone = 0; for (let k = 0; k < 60; k += 1) { me.step(); if (now().suns > 0) gone = k + 1; } assert.ok(gone / 60 <= T.out + 0.021, `a roll puts it out in ${(gone / 60).toFixed(2)} s`);
    let seen = 0; for (let n = 0; n < 9; n += 1) { me.act(n < 4 ? 'wheel-out' : 'wheel-in'); for (let j = 0; j < 14; j += 1) { me.step(); me.draw(); if (now().suns > 0) seen += 1; } } assert.equal(seen, 0, `it shows while one rolls (${seen} pictures)`);
    // On the way: rest at three places, no map.
    for (let n = 0; n < 9; n += 1) { me.roll(1, 24, (j) => j % 3 === 0 && me.draw()); if (n % 3 === 1) { rest(me, 130); assert.equal(now().suns, 0, `it shows at rest on the way, ${me.far().toFixed(2)} off the middle`); } }
    // A rest within two rolls of it, coming: the bed takes one there; leaving it, not.
    for (let n = 0; n < 30 && me.far() < 1.9; n += 1) me.roll(-1, 16); me.roll(-1, 30); for (let n = 0; n < 2; n += 1) me.roll(1, 16); rest(me, 200); const far = me.far(); assert.ok(Math.abs(far - me.P.POST.at) < 0.03, `the bed leaves one ${far.toFixed(2)} off`); assert.equal(now().suns, 1);
    me.roll(1, 30); rest(me, 120); assert.ok(me.far() < me.P.POST.at / 1.1, 'one roll away from the post is taken back');
    // Beside a sun at the rim, just out of it: within two rolls of the post by the galaxy's middle, but not by the hand's: nobody is carried off from there.
    { const rim = open({ nth: 3, plants }), v = rim.g.visit, out = (n) => Math.abs(Math.hypot(rim.g.systems[n].x, rim.g.systems[n].z) / rim.R - 0.97), k = rim.g.systems.reduce((b, _, n) => (out(n) < out(b) ? n : b), 0), q = rim.g.systems[k], off = () => { const c = rim.cam(); return Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z) / rim.R; };
      for (const it of ['spot', 'heart', 'low', 'off', 'trail', 'twist', 'held']) delete v[it]; Object.assign(v, { system: k, yaw: Math.atan2(-q.x, -q.z), pitch: -0.28, arrive: 1, zoom: 5000, shown: 5000 }); rim.g.outer.slip = 0; for (let n = 0; n < 4; n += 1) rim.step();
      for (let n = 0; n < 24 && off() < 0.085; n += 1) rim.roll(-1, 12); rim.roll(1, 20); const [was, from] = [off(), rim.far()]; assert.ok(was > 0.05 && was < 0.12 && from > 1, `beside no sun at the rim: ${was.toFixed(2)}, ${from.toFixed(2)}`); for (let n = 0; n < 150 && rim.state.rung === 'galaxy'; n += 1) rim.step(); assert.ok(rim.state.rung === 'galaxy' && off() < was * 1.3, `the bed carries one off from beside a sun at the rim, from ${was.toFixed(2)} radii to ${off().toFixed(2)}`); }
    // Pointing at its very middle all the way in, as nearly everybody does: the road follows the heart itself then.
    const mid = open({ nth: 3, plants, post: 4 }), N = mid.L(MAP); for (let k = 0; k < 40; k += 1) mid.step(); for (let k = 0; k < 12 && mid.far() > 1.9; k += 1) { const [x, y] = cellOf(mid.cam(), { x: 0, y: 0, z: 0 }, 384, 216); mid.point(x, y); mid.roll(1, 70); } rest(mid, 220); assert.ok(mid.g.visit.heart !== undefined, 'the middle pointed at, the heart is not followed'); assert.equal(N.mapNow(mid.g).suns, 1, 'pointing at the middle, no map comes');
    // Motion off.
    const still = open({ nth: 3, plants, still: true }), S = still.L(MAP); for (let k = 0; k < 4; k += 1) { still.step(); still.draw(); } const a = S.mapNow(still.g); assert.ok(a.suns === 1 && a.rest === 1 && a.says !== null, 'motion off, it is not there'); for (let n = 0; n < 5; n += 1) { still.act('wheel-in'); still.step(); still.draw(); } assert.equal(S.mapNow(still.g).suns, 0, 'motion off, it stays on the way');
    return `${began.toFixed(2)} s after the view stands; gone in ${(gone / 60).toFixed(2)} s; the bed to ${far.toFixed(2)} radii`;
  },
  3() {
    const said = []; const cases = [['spiral', 3, 384, 216], ['spiral', 0, 480, 258], ['spiral', 6, 600, 323], ['giant', 0, 384, 216], ['dwarf', 1, 384, 216]].filter((_, k) => k % 2 === Number(opt('--part', 0)));
    for (const [kind, nth, w, h] of cases) {
      const me = open({ kind, nth, w, h, plants, post: kind === 'spiral' ? 1.55 : kind === 'dwarf' ? 3.4 : 2.3 }), M = me.L(MAP); me.point(w / 2, h / 2); rest(me, 200); const { says } = M.mapNow(me.g); assert.ok(says !== null, `${kind} ${nth}: no map`); const c = me.cam();
      let suns = 0; for (const n of says.names) if (n.star !== undefined) { const s = me.g.systems[n.star], [x, y] = cellOf(c, s, w, h); assert.equal(n.text, s.name); assert.ok(Math.hypot(x - n.x, y - n.y) < 1, `${kind} ${nth}: ${n.text} stands ${Math.hypot(x - n.x, y - n.y).toFixed(0)} cells from its sun`); suns += 1; }
      if (kind !== 'dwarf') { const [x, y] = cellOf(c, { x: 0, y: 0, z: 0 }, w, h), heart = says.names.find((n) => n.kind === 'heart'); assert.ok(heart && Math.hypot(heart.x - x, heart.y - y) < 1, 'the heart is named elsewhere'); }
      // (An arm's name stands on its arm: the angle it is at is the arm's.)
      const { placeNames } = me.L('post-names.ts'), cell = 1920 / w, placed = placeNames(says, (n) => sizeOf(n, cell), w, h, 12);
      for (const p of placed) { const n = p.name, near = [n, ...(n.places ?? [])].some((q) => Math.hypot(Math.max(p.x - q.x, 0, q.x - p.x - p.w), Math.max(p.y - q.y, 0, q.y - p.y - p.h)) <= n.room + 9); assert.ok(near, `${n.text} is written far from its thing`); for (let q = 0; q < says.lines.length; q += 2) assert.ok(says.lines[q] <= p.x || says.lines[q] >= p.x + p.w || says.lines[q + 1] <= p.y || says.lines[q + 1] >= p.y + p.h, `${kind} ${nth}: ${n.text} lies on a road or a border`); for (const o of placed) assert.ok(o === p || p.x + p.w <= o.x || o.x + o.w <= p.x || p.y + p.h <= o.y || o.y + o.h <= p.y, `${kind} ${nth}: ${n.text} and ${o.name.text} overlap`); if (says.heart !== null) assert.ok(Math.hypot(Math.max(p.x - says.heart.x, 0, says.heart.x - p.x - p.w), Math.max(p.y - says.heart.y, 0, says.heart.y - p.y - p.h)) >= says.heart.r * 0.89, `${n.text} is on the heart`); }
      assert.ok(suns > 0 || kind === 'dwarf', `${kind} ${nth}: no great sun`); said.push(`${kind} ${suns} suns, ${placed.length} of ${says.names.length} words`);
    }
    return said.join('; ');
  },
  4() {
    const me = open({ nth: Number(opt('--nth', 3)), plants }), { w, h } = me, H = me.L(LIVE); { const [mx, my] = opt('--heart') ? cellOf(me.cam(), { x: 0, y: 0, z: 0 }, w, h) : [0.45 * w, 0.62 * h]; me.point(mx, my); } rest(me, 60); me.roll(1, 40); const at = [], lights = [];
    // (The same disc, by itself, from where one stood: nine times over, so every row of it, and its dress, is of this place; its maps put in by hand.)
    const work = me.L('cyclical/hearth-gas.ts').gasSteps(me.g.portrait.field.seed); let made; do made = work.next(); while (!made.done); const gasMap = made.value, settle = () => { const Z = me.L(HAZE), it = Z.hazeMaps(me.g.portrait.field.seed, gasMap, { gas: 0.9, young: 0.7 }, me.L('starfieldplus/nebula/folds.ts').foldsTable()); while (!it.next().done); }, alone = ({ of, ...cam }) => { let px; const v = me.g.visit, was = { system: v.system, spot: v.spot, heart: v.heart }; Object.assign(v, of); for (let k = 0; k < 9; k += 1) { px = new Uint32Array(w * h); const it = H.hearthNow(me.g, me.g.portrait, cam, px, w, h, { wave: 1, palette: me.palette, still: false, ground: me.ground, age: 0.3, gas: 0.9, young: 0.7 }); it.draw(); it.last(); } Object.assign(v, was); for (const k of ['spot', 'heart']) if (was[k] === undefined) delete v[k]; return px; };
    const keep = () => { const c = { ...me.cam(), of: { system: me.g.visit.system, spot: me.g.visit.spot, heart: me.g.visit.heart } }; at.push(c); }; keep(); for (let n = 0; n < 8; n += 1) { me.roll(1, 34, (j) => j % 4 === 0 && me.draw()); keep(); } settle(); const down = at.map(alone); const back = []; for (let n = 8; n >= 0; n -= 1) { if (n < 8) me.roll(-1, 34, (j) => j % 4 === 0 && me.draw()); back[n] = { ...me.cam() }; }
    let off = 0; at.forEach((c, n) => { off = Math.max(off, Math.hypot(c.x - back[n].x, c.y - back[n].y, c.z - back[n].z) / Math.hypot(c.x, c.y, c.z)); }); if (argv.includes('--rolls')) console.log(at.map((c, n) => (Math.hypot(c.x - back[n].x, c.y - back[n].y, c.z - back[n].z) / Math.hypot(c.x, c.y, c.z)).toFixed(4)).join(' ')); assert.ok(off < 0.004, `the way out is not the way in: ${(off * 100).toFixed(1)} in 100 off it`);
    settle(); const up = at.map(alone); up.forEach((px, n) => assert.equal(hash(px), hash(down[n]), `from the same place, ${n} rolls down, another picture`));
    down.forEach((px) => lights.push(light(px, me.ground))); const steps = lights.slice(1).map((v, n) => v - lights[n]), worst = Math.max(...steps.map(Math.abs)); if (argv.includes('--rolls')) console.log(lights.map((v) => v.toFixed(1)).join(' ')); assert.ok(worst <= 5, `one roll changes the light by ${worst.toFixed(1)} in 100 (${lights.map((v) => v.toFixed(1)).join(' ')})`);
    return `the way out within ${(off * 100).toFixed(2)} in 100 of the way in, the same pictures; a roll changes the light by ${worst.toFixed(1)} in 100 at most`;
  },
  5() {
    const said = [];
    for (const [nth, x, y] of [[3, 0.45, 0.62], [0, 0.62, 0.42]]) {
      const me = open({ nth, plants, before: (L) => { L('cyclical/glow.ts').glowIn = () => ({ gas: 1, dust: 1, glow: 1 }); } }), { w, h } = me; me.point(x * w, y * h); rest(me, 90); let best = null; for (let n = 0; n < 10; n += 1) { me.roll(1, 40, (j) => j % 3 === 0 && me.draw()); for (let k = 0; k < 3; k += 1) { me.step(); me.draw(); } const high = me.cam().y / me.R; if (best === null || high < best.high) best = { high, px: me.px.slice(), cam: { ...me.cam() } }; }
      let worst = 0; for (let Y = 0; Y + 12 <= h; Y += 12) for (let X = 0; X + 12 <= w; X += 12) { let bare = 0; for (let j = Y; j < Y + 12; j += 1) for (let i = X; i < X + 12; i += 1) { const p = best.px[j * w + i]; if (p === 0 || (p & 0xffffff) === (me.ground & 0xffffff)) bare += 1; } worst = Math.max(worst, bare / 144); } assert.ok(best.high < 0.016, `the lowest point is ${best.high.toFixed(3)} high`); assert.ok(worst <= 0.1, `at the lowest point a square has ${(worst * 100).toFixed(0)} in 100 of bare black`);
      // How much gas a line has met by so far off, in a disc of even gas, against its sum.
      const Z = me.L(HAZE), S = 256, even = new Float32Array(S * S * 5).fill(1), it = Z.hazeMaps(-1, even, { gas: 1, young: 1 }, me.L('starfieldplus/nebula/folds.ts').foldsTable()); while (!it.next().done); Object.assign(Z.LOOK, { dust: [0.85, 0.85], lumps: [0, 0] });
      const inks = me.L('starfieldplus/hearth.ts').inksAt((n) => me.palette[n], 0.3), dists = Array.from({ length: 26 }, (_, k) => 0.1 * 1.12 ** k), c = best.cam, W = Math.ceil(w / 4), got = dists.map((d) => { Z.LOOK.until = d; Z.drawHaze(new Uint32Array(w * h), w, h, c, me.R, inks, null, 4, 1, me.ground, 1); return Z.seenThrough.sky.slice(); });
      const under = (v) => (Math.sign(v) * (1 - Math.exp(-Math.abs(v) / 0.01125))) / 2; let wrong = 0, lines = 0, where = ''; const by = 4 / c.focal, [ox, oy, oz] = [c.x / me.R, c.y / me.R, c.z / me.R];
      for (let j = 1; j < h / 4; j += 3) for (let i = 1; i < W; i += 7) { const a = (i + 0.5 - W / 2) * by, b = (h / 8 - j - 0.5) * by, d = [c.fx + a * c.rx + b * c.ux, c.fy + a * c.ry + b * c.uy, c.fz + a * c.rz + b * c.uz], l = Math.hypot(...d), dy = d[1] / l; if (Math.abs(dy) < 0.003) continue; const all = (t) => (0.85 * Math.abs(under(oy + dy * t) - under(oy))) / Math.abs(dy), q = (j * W + i) * 4 + 3; if (all(dists.at(-1)) - all(0.1) < 0.02) continue; lines += 1; for (let k = 1; k < dists.length; k += 1) { if (all(dists[k]) > 3.5 || Math.hypot(ox + (d[0] / l) * dists[k], oz + (d[2] / l) * dists[k]) > 1.3) break; const e = Math.abs(got[k][q] - got[0][q] - (all(dists[k]) - all(0.1))) / Math.max(0.05, all(dists[k]) - all(0.1)); if (e > wrong) { wrong = e; where = `line ${i}, ${j}, ${dists[k].toFixed(2)} off`; } } }
      assert.ok(lines > 100, `only ${lines} lines asked`); assert.ok(wrong < 0.06, `along a line the gas is ${(wrong * 100).toFixed(0)} in 100 off its sum: a gap or a sheet (${where})`); said.push(`${best.high.toFixed(3)} high: ${(worst * 100).toFixed(0)} in 100 bare at most, ${lines} lines within ${(wrong * 100).toFixed(1)} in 100`);
    }
    return said.join('; ');
  },
  8() {
    // A sun being born has a ring about it, and that is never small beside it: risen out of the galaxy it stood on the disc as wide as a neighbour galaxy. (The film's own road: in and out by the same rolls.)
    const me = open({ nth: 3, post: 4, plants }), { w, h } = me; for (let k = 0; k < 9 && me.far() < 3.6; k += 1) me.roll(-1, 40); me.point(w / 2, h / 2); for (let k = 0; k < 240; k += 1) { me.step(); if (k % 4 === 0) me.draw(); }
    const IN = [0.3, 0.6, 0.95, 1.35, ...Array.from({ length: 9 }, (_, n) => 8 + n * 1.08)], OUT = Array.from({ length: 9 }, (_, n) => 20 + n * 0.52), at = (l, f) => l.some((t) => Math.round(t * 30) === f); let most = 0, seen = 0;
    for (let f = 0; f < 747; f += 1) { const go = Math.max(0, Math.min(1, (f / 30 - 6) / 0.8)); me.point(w * (0.5 - 0.05 * go), h * (0.5 + 0.12 * go)); if (at(IN, f)) me.act('wheel-in'); if (at(OUT, f)) me.act('wheel-out'); me.step(); me.step(); if (f % 5 !== 0) continue; me.draw(); if (me.g.outer.p < 0.3 || f < 600) continue; seen += 1; const v = me.g.visit, [sx, sy] = cellOf(me.cam(), followed(me), w, h); void v; let red = 0; for (let y = Math.max(0, sy - 14 | 0); y < Math.min(h, sy + 14); y += 1) for (let x = Math.max(0, sx - 8 | 0); x < Math.min(w, sx + 8); x += 1) { const p = me.px[y * w + x]; if ((p & 255) > 110 && ((p >>> 8) & 255) < 90 && ((p >>> 16) & 255) < 60) red += 1; } most = Math.max(most, red); }
    assert.ok(seen > 10, 'never seen from outside'); assert.ok(most < 40, `${most} cells of a newborn sun's ring stand on the galaxy`); return `a newborn sun one follows, from outside: ${most} red cells round it at most`;
  },
  6() {
    let most = 0, where = ''; for (const [nth, x, y] of [[3, 0.45, 0.62], [0, 0.62, 0.42], [6, 0.35, 0.5]]) { const me = open({ nth, plants }), { w, h } = me; me.point(x * w, y * h); rest(me, 90); let had = null; const look = (n) => { const v = me.g.visit, c = me.cam(), [sx, sy] = cellOf(c, followed(me), w, h), what = v.spot ? 'spot' : v.system; if (had !== null && had.what === what && v.off !== undefined && (v.trail?.length ?? 0) === had.trail) { const d = Math.hypot(sx - had.x, sy - had.y); if (d > most) { most = d; where = `spiral ${nth}, roll ${n}`; } } else had = { what, x: sx, y: sy, trail: v.trail?.length ?? 0 }; }; me.roll(1, 40); for (let n = 1; n < 9; n += 1) me.roll(1, 24, () => look(n)); if (me.g.visit.low === undefined && !plant) throw new Error('it never went the lower way'); }
    assert.ok(most <= 2, `what is pointed at goes ${most.toFixed(1)} cells from its place (${where})`); return `within ${most.toFixed(2)} cells`;
  },
  7() {
    const me = open({ nth: 3, plants }), D = me.L('starfieldplus/draw-lists.ts'), P = me.P.POSTS, { w, h } = me; me.point(0.45 * w, 0.62 * h); rest(me, 60); let asked = 0, named = 0;
    // (The same ten places, drawn today's way and this: what can be pointed at, where, and what it says.)
    const seen = (on) => { P.on = on; me.draw(); const { k, sx, sy, n } = D.farPick, list = Array.from({ length: n }, (_, i) => [k[i], +sx[i].toFixed(3), +sy[i].toFixed(3)]), drawn = Array.from({ length: D.drawnLast.is }, (_, i) => (D.scratch.kind[i] <= 1 ? [D.scratch.system[i], +D.scratch.sx[i].toFixed(3), +D.scratch.sy[i].toFixed(3)] : null)), says = [], c = me.cam(); for (let i = 0; i < me.g.systems.length; i += 1) { const [x, y, d] = cellOf(c, me.g.systems[i], w, h); if (d > 0 && x >= 0 && y >= 0 && x < w && y < h) says.push([i, me.L('starfieldplus/hands-picks.ts').bodyUnder(me.g, x, y)?.[0] ?? -1, me.O.omegaEngine.probe(me.state, x, y, me.v, me.env)]); } P.on = true; return { list, drawn, says }; };
    for (let n = 0; n < 10; n += 1) { if (n > 0) me.roll(1, 30, (j) => j % 3 === 0 && me.draw()); const c = me.cam(), a = seen(false), b = seen(true); assert.deepEqual(b.list, a.list, `${n} rolls down: the suns to point at are not where they were`); assert.deepEqual(b.drawn, a.drawn, `${n} rolls down: a sun or a world stands elsewhere`); assert.deepEqual(b.says, a.says, `${n} rolls down: a sun says something else`); asked += b.says.filter((q) => q[1] === q[0]).length; for (const [k, x, y] of b.list) { const [X, Y] = cellOf(c, me.g.systems[k], w, h); assert.ok(Math.hypot(x - X, y - Y) <= 1.5, `${me.g.systems[k].name} is not where it stands`); } named += b.says.filter((q) => typeof q[2] === 'string').length; }
    assert.ok(named > 100 && asked > 100, `only ${asked} to point at, ${named} named`); return `${asked} suns to point at in ten pictures, each in its place as before; ${named} say their names as before`;
  },
};
const JOBS = [['1'], ['2'], ['3', '--part', '0'], ['3', '--part', '1'], ['4'], ['4', '--nth', '0'], ['4', '--nth', '3', '--heart', '1'], ['5'], ['6'], ['7'], ['8']];
const child = (args) => new Promise((done) => { const c = spawn(process.execPath, [__filename, ...args], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', (code) => done([code, out])); });
async function all(jobs, each) { const line = [...jobs]; await Promise.all(Array.from({ length: Math.max(1, Math.min(4, require('node:os').cpus().length)) }, async () => { while (line.length) await each(line.shift()); })); }
(async () => {
  if (argv.includes('--one')) { const k = opt('--one'); try { console.log(`ok ${k}: ${test[k]()}`); } catch (e) { console.log(`RED ${k}: ${e.message.split('\n')[0]}`); if (argv.includes('--stack')) console.log(e.stack); process.exit(1); } return; }
  let bad = 0;
  if (argv.includes('--plants')) await all(!opt('--plants') || opt('--plants').startsWith('--') ? Object.keys(PLANTS) : opt('--plants').split(','), async (name) => { const claim = PLANTS[name][3], got = await child(['--one', claim, '--plant', name]), red = got[0] !== 0 && got[1].includes(`RED ${claim}`) && !/plant's line/.test(got[1]); if (!red) bad += 1; console.log(`${red ? 'caught' : 'NOT CAUGHT'} ${name}: ${got[1].trim().split('\n')[0].slice(0, 200)}`); });
  else await all(JOBS.filter((j) => !only || only.includes(j[0])), async (job) => { const [code, out] = await child(['--one', ...job, ...(opt('--base') ? ['--base', opt('--base')] : []), ...(argv.includes('--rolls') ? ['--rolls'] : [])]); if (code !== 0) bad += 1; console.log(out.trim()); });
  if (bad > 0) { console.log(`${bad} not as they should be`); process.exit(1); } console.log('PASS');
})();
