/**
 * THE LIGHT STAYS (docs/lanes/light-stays/REPORT.md): rolling into a galaxy, its light never goes out.
 *   1 off, every picture of the way in is the one the code before it drew, cell for cell (`--base <commit>`; a shallow copy without it says so)
 *   2 on, no roll into a young, a grown and an old galaxy leaves the picture less than four fifths of its light (from where a twentieth of it is lit, till a star is so near that NIGHT SKY draws all far things away)
 *   3 no fog: once its suns have all of its light, at least four cells in ten are black, and what they light are single suns, not areas: of a sun's cell's four neighbours most are darker by half
 *   4 every sun is in its own place: from the same place the same dots, whatever was drawn between, and on a slow way past a hundred places the same as if each were looked at first (its suns are kept from picture to picture); and from a hair aside nearly all of them within a cell of where they were
 *   5 a sun never darkens what it stands before
 *   6 there are as many from near as from far: looked at from half as far, a place has no fewer than three fifths of its light
 *   7 gliding on, no sun drags a dash behind it: with AFTERGLOW on, not one of their cells is in what it keeps
 * Run: node Temp/check-omega-light-stays.cjs [--only 2,3]    node Temp/check-omega-light-stays.cjs --plants (each planted fault must be caught)    What it costs: Temp/light-stays/browser.cjs
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), { spawn, spawnSync } = require('node:child_process'), { createHash } = require('node:crypto'), { ride, worst, lightOf } = require('./light-stays/ride.cjs'), { side } = require('./hearth/kit.cjs');
const ROOT = path.join(__dirname, '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; }, STAYS = 'starfieldplus/light-stays.ts', LIVE = 'starfieldplus/hearth-live.ts';
/** name: [file, what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  today: [LIVE, '  if (!STAYS.on || !HEARTH.on || field', '  if (STAYS.on || !HEARTH.on || field', '2'],
  leaks: ['starfieldplus/draw-behind.ts', '    if (ask !== null) drawAmong(', '    if (ask !== null) pixels[7] = 0xff112233; if (ask !== null) drawAmong(', '1'],
  fog: [LIVE, 'export const STAYS_HANDS = { flat: [2, 12], near: [0.09, 1] }', 'export const STAYS_HANDS = { flat: [0, 1], near: [0.001, 0.01] }', '3'],
  swims: [STAYS, 'let turn = Math.imul(cx + 4099,', 'let turn = Math.imul(cx + Math.floor(ox * 1e5) + 4099,', '4'],
  stale: [STAYS, 'const SLACK = 0.06;', 'const SLACK = 0.06;\nconst KEEPS = 9;', '4', ' / (SLACK * far);', ' / (KEEPS * SLACK * far);'],
  darkens: [STAYS, '((B > o ? B : o) << 16)', '(B << 16)', '5'],
  rain: ['starfieldplus/draw-last.ts', '  hideFar(staysCells, pixels);', '  void staysCells;', '7'],
  spent: [STAYS, '  sizes: 9,', '  sizes: 1,', '6'],
};
const only = opt('--only', null)?.split(','), plant = opt('--plant', null), plants = plant ? [PLANTS[plant].slice(0, 3), ...(PLANTS[plant].length > 4 ? [[PLANTS[plant][0], PLANTS[plant][4], PLANTS[plant][5]]] : [])] : [], hash = (a) => createHash('sha1').update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 16);
/** The suns alone, on an empty sheet, of a made-up galaxy with two arms, from a place looking at another. */
function alone() {
  const me = side(ROOT, { hearth: true, plants }), T = me.L(STAYS), H = me.L('starfieldplus/hearth.ts'), D = me.L('starfieldplus/hearth-dots.ts'), n = H.SIDE, map = new Float32Array(n * n * H.MAPS), w = 600, h = 323;
  for (let v = 0; v < n; v += 1) for (let u = 0; u < n; u += 1) { const [x, z] = [((u + 0.5) / n - 0.5) * H.BOX, ((v + 0.5) / n - 0.5) * H.BOX], r = Math.hypot(x, z), arm = Math.cos(2 * Math.atan2(z, x) - 9 * Math.log(r + 0.05)) ** 8, q = (v * n + u) * H.MAPS; if (r > 1.1) continue; map[q] = 2 * Math.exp(-r / 0.4); map[q + 1] = map[q + 2] = 4 * arm; map[q + 4] = 2 * arm; }
  const inks = H.inksAt((name) => me.palette[name], 0.2, false), dress = H.dress(map, n, 1, inks), crowds = T.newCrowds(), dyes = D.sunInks(me.palette); T.crowdsOf(map, 1, dress, H.heartTable(inks), crowds, 0, n);
  const from = (x, y, z, yaw, pitch) => { const c = { x, y, z, yaw, pitch, focal: w * 0.55 }; me.L('starfieldplus/universe.ts').aimCamera(c); return c; };
  return { w, h, from, draw: (c, px = new Uint32Array(w * h)) => { T.dustRound(map, 0.7, c.x, c.z); T.drawStays(px, w, h, c, 1, crowds, dyes, 50, 0.25, 1, 0xff050703); return px; } };
}
const lum = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
const test = {
  1() {
    const base = opt('--base', spawnSync('git', ['merge-base', 'HEAD', 'origin/main'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim()); if (spawnSync('git', ['cat-file', '-e', `${base}^{commit}`], { cwd: ROOT }).status !== 0) return `NOT PROVED HERE: this copy has no commit ${base}`;
    let many = 0;
    for (const age of ['young', 'old']) {
      const keep = [];
      for (const [tree, off] of [[base, false], [undefined, true]]) { const pics = []; ride({ age, tree, w: 384, h: 216, rolls: 20, marks: false, plants: tree ? [] : plants, set: (me) => { if (off) me.L(STAYS).STAYS.on = false; }, each: (r, me) => pics.push(hash(me.px)) }); keep.push(pics); }
      const n = keep[0].findIndex((x, k) => x !== keep[1][k]); assert.equal(n, -1, `${age}: picture ${n} is not the one ${base} draws`); many += keep[0].length;
    }
    return `${many} pictures, cell for cell`;
  },
  2() {
    const said = [];
    for (const age of opt('--ages', 'young,grown,old').split(',')) { const { rows } = ride({ age, rolls: 24, marks: false, plants }), [least, at] = worst(rows, 'mean'); assert.ok(least >= 0.8, `${age}: ${at} leaves ${(100 * least).toFixed(0)} in 100 of the light`); said.push(`${age} ${(100 * Math.min(1, least)).toFixed(0)}`); }
    return `the least a roll leaves of the light, in 100: ${said.join(', ')}`;
  },
  3() {
    let least = 100; const { rows } = ride({ age: 'young', rolls: 24, marks: false, plants, each: (r, me) => { if (Number(r.says.split(' ')[1]) >= 22) least = Math.min(least, 100 - lightOf(me.px).lit); } });
    // (The suns alone: the clouds are areas, and meant to be.)
    const a = alone(), { w, h } = a, px = a.draw(a.from(0.5, 0.06, -0.3, 2.4, -0.1)); let [suns, own] = [0, 0]; for (let y = 1; y < h - 1; y += 1) for (let x = 1; x < w - 1; x += 1) { const i = y * w + x, l = lum(px[i]); if (l < 40) continue; suns += 1; if ([1, -1, w, -w].filter((d) => lum(px[i + d]) < l / 2).length >= 3) own += 1; } const single = (100 * own) / Math.max(1, suns);
    assert.ok(rows.length > 20 && least >= 40, `only ${least.toFixed(0)} in 100 is black`); assert.ok(single > 50, `only ${single.toFixed(0)} in 100 of what is bright stands by itself`);
    return `${least.toFixed(0)} in 100 black or more; ${single.toFixed(0)} in 100 of what is bright stands by itself`;
  },
  4() {
    const a = alone(), at = a.from(0.5, 0.06, -0.3, 2.4, -0.1), first = a.draw(at), n = first.filter((p) => p !== 0).length; assert.ok(n > 3000, `only ${n} suns`); a.draw(a.from(-0.4, 0.2, 0.5, 0.3, -0.4)); assert.equal(hash(a.draw(at)), hash(first), 'from the same place other dots');
    const [slow, fresh] = [alone(), alone()]; for (let k = 0; k < 100; k += 1) { const c = a.from(0.5 - 0.0011 * k, 0.09 - 0.001 * k, -0.3 + 0.0007 * k, 2.4 + 0.002 * k, -0.1 + 0.001 * k), one = slow.draw(c); if (k % 9 !== 8) continue; fresh.draw(a.from(-0.4, 0.2, 0.5, 0.3, -0.4)); assert.equal(hash(one), hash(fresh.draw(c)), `on the way, at ${k}, other dots than looked at first`); }
    const next = a.draw(a.from(0.5002, 0.06, -0.3, 2.4, -0.1)); let stay = 0; for (let y = 1; y < a.h - 1; y += 1) for (let x = 1; x < a.w - 1; x += 1) { const i = y * a.w + x; if (first[i] === 0) continue; let near = false; for (let v = -1; v <= 1 && !near; v += 1) for (let u = -1; u <= 1 && !near; u += 1) near = next[i + v * a.w + u] !== 0 && Math.abs(lum(next[i + v * a.w + u]) - lum(first[i])) < 12; if (near) stay += 1; }
    assert.ok(stay > 0.85 * n, `a hair aside only ${((100 * stay) / n).toFixed(0)} in 100 are still there`); return `the same dots; a hair aside ${((100 * stay) / n).toFixed(0)} in 100 of ${n} within a cell`;
  },
  5() {
    const a = alone(), px = new Uint32Array(a.w * a.h).map((_, i) => 0xff000000 | ((Math.imul(i + 1, 0x9e3779b1) >>> 8) & 0xffffff)), was = px.slice(); a.draw(a.from(0.5, 0.06, -0.3, 2.4, -0.1), px); let lit = 0;
    for (let i = 0; i < px.length; i += 1) { if (px[i] !== was[i]) lit += 1; for (const s of [0, 8, 16]) assert.ok(((px[i] >>> s) & 255) >= ((was[i] >>> s) & 255), `cell ${i} is darker than it was`); } assert.ok(lit > 500); return `${lit} cells brighter, none darker`;
  },
  6() {
    const a = alone(), said = []; let before = null; for (const y of [0.8, 0.4, 0.2, 0.1]) { const l = lightOf(a.draw(a.from(0.45, y, 0, 0, -1.5))).mean; if (before !== null) assert.ok(l > 0.6 * before, `from ${y} there is ${l.toFixed(1)} of light where from twice as far there was ${before.toFixed(1)}`); said.push(l.toFixed(1)); before = l; } return `the light from 0.8, 0.4, 0.2 and 0.1 over an arm: ${said.join(', ')}`;
  },
  7() {
    let [own, streaks] = [0, 0];
    ride({ age: 'grown', w: 384, h: 216, rolls: 16, marks: false, plants, set: (me) => { const G = me.L('starfieldplus/draw-glow.ts'), T = me.L(STAYS), was = G.keepGlow; G.keepGlow = (state, values, pixels, ...rest) => { const c = T.staysCells; for (let n = 0; n < c.count; n += 1) { own += 1; if (pixels[c.at[n]] === c.colour[n]) streaks += 1; } return was(state, values, pixels, ...rest); }; } });
    assert.ok(own > 10000, `only ${own} cells of theirs`); assert.equal(streaks, 0, `${streaks} of ${own} cells are kept in the afterglow`); return `${own} cells, none kept`;
  },
};
if (argv.includes('--plants')) {
  let bad = 0; const names = Object.keys(PLANTS), go = () => { const name = names.shift(); if (!name) return Promise.resolve(); return new Promise((done) => { let text = ''; const it = spawn(process.execPath, [__filename, '--plant', name, '--only', PLANTS[name][3], ...(name === 'today' ? ['--ages', 'young'] : [])]); it.stdout.on('data', (d) => (text += d)); it.stderr.on('data', (d) => (text += d)); it.on('close', () => { const caught = new RegExp(`^RED ${PLANTS[name][3]}:`, 'm').test(text); if (!caught) bad += 1; console.log(`${caught ? 'caught' : 'MISSED'} ${name}: ${text.split('\n').find((l) => /^(RED|ok|.*Error)/.test(l))}`); done(); }); }).then(go); };
  Promise.all([go(), go(), go()]).then(() => { console.log(bad ? `RED: ${bad} not caught` : 'PASS: every planted fault is caught'); process.exit(bad ? 1 : 0); });
} else if (only || argv.includes('--here')) {
  let bad = 0; for (const n of only ?? Object.keys(test)) try { console.log(`ok ${n}: ${test[n]()}`); } catch (e) { bad += 1; console.log(`RED ${n}: ${e.message.split('\n')[0]}`); } process.exit(bad ? 1 : 0);
} else {
  // (Each by itself, three at a time: under a minute.)
  let bad = 0; const jobs = [['2', '--ages', 'young'], ['2', '--ages', 'grown'], ['2', '--ages', 'old'], ['1'], ['3'], ['4,5,6'], ['7']], go = () => { const job = jobs.shift(); if (!job) return Promise.resolve(); return new Promise((done) => { const it = spawn(process.execPath, [__filename, '--only', ...job], { stdio: ['ignore', 'pipe', 'inherit'] }); it.stdout.pipe(process.stdout, { end: false }); it.on('close', (code) => { if (code !== 0) bad += 1; done(); }); }).then(go); };
  Promise.all([go(), go(), go()]).then(() => { console.log(bad ? `${bad} not as they should be` : 'PASS'); process.exit(bad ? 1 : 0); });
}
