/**
 * INTO A GAS WORLD (`starfieldplus/gas/`, docs/lanes/gas-world/), OMEGA's own engine in Node, no browser. What is claimed, each with a planted fault that it catches (`--plants`):
 *  1. OFF IS OFF: with GAS_WAY.on false the picture down a giant is main's, cell for cell, and the wheel stops where it did. (Against the files of the commit this lane began at, or `--base <commit>`.)
 *  2. ONE DRAWER: on, from zoom 0.8 to the dark, none of today's discs, cloud tops, skies or ripples is drawn on the giant followed; ever only the one.
 *  3. NO STAIR: no straight edge longer than 12 cells (three blocks of 4 in a row come by chance in any grain) across the ball near by, along rows or columns, where today has them of 40 and more. (A step of one tone between two neighbours, evened out of its pattern.)
 *  4. THE BELTS FOLLOW THE TURNING: more the faster, by the root of it; a slow one at most 5; and the grown air has them (counted on the map).
 *  5. IN AND OUT AGAIN is the same picture, the clock held.
 *  6. NO LEAP: rolled in and out ten rolls a second, no one picture changes by far more than those before and after it, and none by more than 36 of 255 on the whole (today 22; out through the cloud tops 32).
 *  7. THE SAME WORLD FOR EVERYBODY: the grown air has a fixed sum, and no built-in sine is in the files that grow it.
 *  8. CLOUD, NOT ROCK: from over a belt's edge the light changes more across the wind than along it (streets), and no field of small hard spots stands there.
 *  9. NO BRIGHT SPECKS where two clouds meet: light comes through a thin rim only where there is air behind it.
 * 10. NO UPRIGHT LINES on the film's own ride (`gas-way/ride.cjs`): runs of more than 8 cells of one step in light that the same view drawn fresh hasn't.
 * 11. NO GHOSTS on it: no cloud over the horizon where none stands in the same view drawn fresh, and no rows and scatters of single light dots under it. (A film's file by itself: `gas-way/faults.cjs`.)
 * 12. NO DOTTED OUTLINE of a storm on the ball, from any distance; its name stays, and a click where its ring would be.
 * 13. NOTHING LOOSE IN THE SKY: no scrap of 2 to 14 cells of cloud over the horizon that hangs together with no cloud, on the film's own ride, where the thunder head stands before the sky.
 * 14. NO DUST ON ITS NIGHT: the near ways' faint light (`system-dust.ts` layFaint) is laid on black sky, and never on a world's own black cells.
 * Run: npm run checks -- --only check-omega-gas-way     Plants: node Temp/check-omega-gas-way.cjs --plants
 */
'use strict';
setTimeout(() => process.exit(3), 6 * 60_000).unref();
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { execFileSync, spawn } = require('node:child_process');
const PLANT = process.env.GAS_PLANT ?? '', ROOT = path.join(__dirname, '..'), BASE = '3faef4abda6ecd6b7ee68d63eda46dd123bff69d';
const PLANTS = { 1: 'off', 2: 'drawer', 3: 'stair', 4: 'belts', 5: 'back', 6: 'leap', 7: 'sine', 8: 'crust', 9: 'specks', 10: 'upright', 11: 'ghost', 12: 'dotted', 13: 'loose', 14: 'night' };
if (process.argv.includes('--plants')) {
  // (Side by side, four at a time.)
  const list = Object.entries(PLANTS); let bad = 0, at = 0;
  const go = () => { const next = list[at++]; if (next === undefined) return; const [n, name] = next, p = spawn(process.execPath, [__filename, '--only', n], { env: { ...process.env, GAS_PLANT: name } }); let said = ''; p.stdout.on('data', (d) => (said += d)); p.stderr.on('data', (d) => (said += d)); p.on('close', (code) => { const red = code === 1 && said.includes(`FAIL ${n}`); console.log(`${red ? 'seen red' : 'NOT SEEN'}: ${name}: ${said.trim().split('\n').filter((l) => l.startsWith('FAIL'))[0] ?? said.trim().slice(-200)}`); if (!red) bad += 1; go(); if (--left === 0) process.exit(bad ? 1 : 0); }); };
  let left = list.length; for (let k = 0; k < 4; k += 1) go();
  return;
}
if (!process.argv.includes('--only')) {
  // (Each claim in a process of its own, three at a time.)
  const list = Object.keys(PLANTS); let bad = 0, at = 0, left = list.length;
  const go = () => { const n = list[at++]; if (n === undefined) return; const p = spawn(process.execPath, [__filename, '--only', n], { stdio: 'inherit' }); p.on('close', (code) => { if (code !== 0) { bad += 1; console.log(`claim ${n}: exit ${code}`); } go(); if (--left === 0) { console.log(bad ? `${bad} of ${list.length} claims red` : `ok: all ${list.length} claims`); process.exit(bad ? 1 : 0); } }); };
  for (let k = 0; k < 3; k += 1) go();
  return;
}
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null, wants = (n) => only === null || only === String(n);
let fail = 0, passed = 0;
const must = (n, ok, what) => { if (ok) passed += 1; else { fail += 1; console.log(`FAIL ${n}: ${what}`); } };
require('./gas-way/quick.cjs');
const P = require('./gas-way/page.cjs'), { kit, world, ST, engine, WAY, LIVE, HELP, K } = P;
const [W, H] = [300, 162], [k, p] = [7, 3];
/** The files as they were at a commit, in the temp folder; unpacked beside and moved into place, for two plants may ask for them at once. */
const unpacked = (commit) => {
  const dir = path.join(os.tmpdir(), `gas-way-at-${commit}`), aside = `${dir}.${process.pid}`;
  if (fs.existsSync(dir)) return dir;
  fs.mkdirSync(aside, { recursive: true });
  execFileSync('bash', ['-c', `git -C "${ROOT}" archive ${commit} app/lib Temp/gas-way Temp/gasgiants/world.cjs Temp/omega-sim.cjs Temp/omega-crowd/portrait-kit.cjs | tar x -C "${aside}"`]); fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(aside, 'node_modules'));
  try { fs.renameSync(aside, dir); } catch { fs.rmSync(aside, { recursive: true }); }
  return dir;
};
const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; return n; };
const lum = (c) => (c & 255) * 0.3 + ((c >>> 8) & 255) * 0.55 + ((c >>> 16) & 255) * 0.15;
/** The picture's light in 4 x 4 blocks: the pattern evened out. */
const blocks = (px) => { const out = new Float32Array((W >> 2) * (H >> 2)); for (let y = 0; y < (H >> 2) * 4; y += 1) for (let x = 0; x < W; x += 1) out[(y >> 2) * (W >> 2) + (x >> 2)] += lum(px[y * W + x]) / 16; return out; };
const apart = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 1) s += Math.abs(a[i] - b[i]); return s / a.length; };

if (wants(1)) {
  // The old files beside the new, each loaded by a kit of its own; both rolled down the same giant.
  const base = process.argv.includes('--base') ? process.argv[process.argv.indexOf('--base') + 1] : BASE, dir = path.join(os.tmpdir(), `gas-way-base-${base.slice(0, 9)}`);
  if (!fs.existsSync(path.join(dir, 'done'))) {
    fs.mkdirSync(dir, { recursive: true });
    execFileSync('bash', ['-c', `git -C "${ROOT}" archive ${base} app/lib Temp/omega-crowd/portrait-kit.cjs Temp/gasgiants/world.cjs Temp/omega-sim.cjs 2>/dev/null | tar x -C "${dir}"`]);
    fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules')); fs.writeFileSync(path.join(dir, 'done'), '');
  }
  const old = require(path.join(dir, 'Temp/gasgiants/world.cjs')), oldSee = old.kit.of('seeing', 'looking.ts'), newSee = kit.of('seeing', 'looking.ts');
  WAY.GAS_WAY.on = PLANT === 'off';
  const a = old.open(W, H, { colours: 'true' }), b = world.open(W, H, { colours: 'true' }), sa = old.follow(a, k, p), sb = world.follow(b, k, p);
  if (PLANT === 'off') P.ready(sb, k, p);
  let other = 0, seen = 0;
  for (let r = 0; r < 34; r += 1) {
    old.engine.action(sa, 'zoom-in', a.values, a.env); engine.action(sb, 'zoom-in', b.values, b.env);
    for (let n = 0; n < 6; n += 1) {
      old.run(a, sa, 1); world.run(b, sb, 1);
      if (n % 3 !== 0) continue;
      const pa = new Uint32Array(W * H), pb = new Uint32Array(W * H);
      oldSee.seeThrough(a.values); old.engine.render(sa, a.values, pa, old.kit.palette, a.env); oldSee.seeThrough(null);
      newSee.seeThrough(b.values); engine.render(sb, b.values, pb, kit.palette, b.env); newSee.seeThrough(null);
      other += differ(pa, pb); seen += 1;
    }
  }
  must(1, other === 0 && sa.visit.zoom === sb.visit.zoom, `off, ${other} cells differ from the page before this lane in ${seen} pictures; the wheel stops at ${sb.visit.zoom.toFixed(4)}, before at ${sa.visit.zoom.toFixed(4)}`);
}

WAY.GAS_WAY.on = true;
const w = P.open(W, H), state = world.follow(w, k, p), px = new Uint32Array(W * H);
if (!['1', '4', '7', '8', '9', '10', '11', '13', '14'].includes(only)) P.ready(state, k, p);
const pics = (n) => { for (let i = 0; i < n; i += 1) { world.run(w, state, 1); P.draw(w, state, px); } };

if (wants(2)) {
  const seen = [], C = kit.of('starfieldplus', 'closeup.ts'), G = kit.of('starfieldplus', 'giants.ts'), A = kit.of('starfieldplus', 'air.ts'), Z = kit.of('starfieldplus', 'zoomfx.ts'), D = kit.of('starfieldplus', 'gas', 'draw.ts');
  const big = () => state.pickR[p] * 0.98;
  const wrap = (m, name, r) => { const was = m[name]; m[name] = (...a) => { if (r(a) >= big()) seen.push(name); return was(...a); }; };
  wrap(C, 'bandedDisc', (a) => a[5]); wrap(C, 'cloudDisc', (a) => a[5]); wrap(G, 'cloudTops', (a) => a[5]); wrap(A, 'airSky', (a) => a[5]); wrap(Z, 'rippleDraw', (a) => a[5]);
  let ours = 0; const was = D.drawGas; D.drawGas = (...a) => { if (a[3].r >= big()) ours += 1; return was(...a); };
  pics(190); // (It has practised, and come in.)
  state.visit.zoom = 0.8; pics(40); seen.length = 0; ours = 0; let pictures = 0;
  for (const way of ['zoom-in', 'zoom-out']) for (let r = 0; r < 38; r += 1) { P.act(w, state, way); for (let i = 0; i < 5; i += 1) { if (PLANT === 'drawer' && r === 20) WAY.GAS_WAY.on = false; pics(1); WAY.GAS_WAY.on = true; pictures += 1; } if (state.visit.zoom >= 0.8 && way === 'zoom-out') break; }
  must(2, seen.length === 0 && ours === pictures, `one drawer from ball to dark and back: ours ${ours} times in ${pictures} pictures, others ${seen.length} (${[...new Set(seen)]})`);
  D.drawGas = was;
}
if (wants(8) || wants(9)) {
  // (Planted: the files as they were before this was mended, `4f166b20b`.)
  let kitOf = K;
  if (PLANT === 'crust' || PLANT === 'specks') {
    const dir = unpacked('4f166b20b');
    kitOf = require(path.join(dir, 'Temp/gas-way/kit.cjs'));
  }
  const view = (seed, turn, kind, lat, lon, height, ring) => kitOf.still(600, 323, { seed, turn, kind, lat, at: kitOf.atLon(lat, lon), ...(ring ? { view: { ring: [1.45, 2.3] } } : {}) }, height).px;
  if (wants(8)) for (const [name, ...one] of [['a Jupiter', 23, 1, 'ammonia', -9, 2.4, 0.075], ['one with a ring', 7, 0.9, 'pale', -22, -0.8, 0.075, true]]) {
    const px = view(...one), even = (x, y) => { let s = 0; for (let j = 0; j < 4; j += 1) for (let i = 0; i < 4; i += 1) s += lum(px[(y + j) * 600 + x + i]); return s / 16; };
    // (Under the ball's edge, in fours: how much the light changes along the wind, against across it; and how many small dark or light spots stand out on both sides.)
    let along = 0, across = 0, spots = 0;
    for (let y = 176; y < 312; y += 4) for (let x = 8; x < 588; x += 4) { const c = even(x, y), l = even(x - 4, y), r = even(x + 4, y); along += Math.abs(r - c); across += Math.abs(even(x, y + 4) - c); if ((c - l > 14 && c - r > 14) || (l - c > 14 && r - c > 14)) spots += 1; }
    must(8, across / along > 2.1 && spots < 45, `${name}, over a belt's edge: the light changes ${(across / along).toFixed(2)} times as much across the wind as along it, ${spots} hard spots`);
    if (process.env.SAY) console.log(name, (across / along).toFixed(2), spots);
  }
  if (wants(9)) {
    const px = view(7, 0.9, 'pale', -22, -0.8, -0.0014, true); let bright = 0;
    for (let y = 30; y < 165; y += 1) for (let x = 120; x < 300; x += 1) if (lum(px[y * 600 + x]) > 190) bright += 1;
    must(9, bright < 450, `where clouds meet, ${bright} cells as bright as the open sky's rim`);
    if (process.env.SAY) console.log('bright', bright);
  }
}
if (wants(3)) {
  /** The longest straight edge in the picture's middle: neighbours whose tone (evened over 4 cells along the edge) steps by as much, at the same place, one row after another. */
  const longest = (pix) => {
    let most = 0;
    const at = (x, y) => lum(pix[y * W + x]);
    for (const flip of [false, true]) {
      const [A, B] = flip ? [H, W] : [W, H], get = flip ? (a, b) => at(b, a) : at;
      for (let a = 8; a < A - 8; a += 1) {
        let run = 0;
        for (let b = (flip ? 8 : Math.floor(H * 0.62)); b < B - 8; b += 4) {
          if (flip && a < H * 0.62) { run = 0; continue; }
          let l = 0, r = 0, ll = 0, rr = 0;
          for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) { l += get(a - 1 - j, b + i); r += get(a + j, b + i); ll += get(a - 5 - j < 0 ? 0 : a - 5 - j, b + i); rr += get(a + 4 + j >= A ? A - 1 : a + 4 + j, b + i); }
          // (An edge: flat on both sides of it, and a step between.)
          if (Math.abs(l - r) / 16 > 12 && Math.abs(l - ll) / 16 < 3 && Math.abs(r - rr) / 16 < 3) { run += 4; most = Math.max(most, run); } else run = 0;
        }
      }
    }
    return most;
  };
  pics(190); let worst = 0, where = 0;
  for (let r = 0; r < 18; r += 1) { P.act(w, state, 'zoom-in'); pics(12); if (state.visit.shown < 0.2) { if (PLANT === 'stair') for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) px[y * W + x] = px[Math.floor(y / 24) * 24 * W + Math.floor(x / 24) * 24]; const e = longest(px); if (e > worst) [worst, where] = [e, state.visit.shown]; } }
  must(3, worst <= 12, `the longest straight edge from zoom 0.2 into the clouds is ${worst} cells, at ${where.toFixed(4)}`);
}
if (wants(4)) {
  const { beltsOf } = K.G, turns = [0.03, 0.12, 0.3, 0.6, 1, 1.6], said = turns.map((t) => (PLANT === 'belts' ? 9 : beltsOf(t)));
  must(4, said.every((b, i) => i === 0 || b >= said[i - 1]) && said[5] > said[0] * 3 && said[0] <= 5 && said[1] <= 7, `belts at turnings ${turns}: ${said}`);
  // (On the grown map: the jets, from what each row's ice is on the whole.)
  const count = (a) => { const row = new Float32Array(a.h); for (let j = 0; j < a.h; j += 1) { let s = 0; for (let i = 0; i < a.w; i += 1) s += a.cells[(j * a.w + i) * 4]; row[j] = s / a.w; } let n = 0, dir = 0, last = row[0]; for (let j = 1; j < a.h; j += 1) { if (Math.abs(row[j] - last) < 14) continue; const d = Math.sign(row[j] - last); if (d !== dir) n += 1; dir = d; last = row[j]; } return n; };
  const slow = count(K.air(5, 0.12)), fast = count(K.air(23, 1));
  must(4, fast >= slow + 4, `on the grown map a slow one's ice rises and falls ${slow} times from pole to pole, a fast one's ${fast}`);
}
if (wants(5)) {
  pics(190); for (let r = 0; r < 5; r += 1) { P.act(w, state, 'zoom-in'); pics(16); } pics(60);
  // (The clock and the hand stand still; only the wheel turns. Drawn whole, as a still picture is.)
  const DRAW = kit.of('starfieldplus', 'gas', 'draw.ts'), was = DRAW.drawGas; DRAW.drawGas = (a, b, c, v, ...rest) => was(a, b, c, { ...v, still: true, clock: 1000 }, ...rest);
  const at = { yaw: state.visit.yaw, pitch: state.visit.pitch }, zoom = state.visit.zoom, clocks = { clock: state.clock };
  const hold = (n) => { for (let i = 0; i < n; i += 1) { world.run(w, state, 1); Object.assign(state.visit, at); } };
  const look = () => { const it = kit.of('starfieldplus', 'gas', 'live.ts'); const view = grab(); return { view, it }; };
  let grabbed = null; const inner = DRAW.drawGas; DRAW.drawGas = (a, b, c, v, look2, skin, rows) => { grabbed = { v: { ...v, frame: Array.from(v.frame) }, look2, skin }; return inner(a, b, c, v, look2, skin, rows); };
  const grab = () => { P.draw(w, state, px); return grabbed; };
  void look; void clocks;
  // One view, drawn; gone down to the dark and come back to that very view: drawn again.
  const first = grab(), pic = () => { const q = new Uint32Array(W * H).fill(0xff080808); was(q, W, H, { ...first.v, still: true, clock: 1000 }, first.look2, first.skin, 1e9); return q; };
  const before = pic(); let deepest = 1;
  // (Down there it rests till the view has come after the wheel: in such a flurry it glides behind.)
  for (const way of ['zoom-in', 'zoom-out']) for (let r = 0; r < 30; r += 1) { P.act(w, state, way); hold(r === 29 && way === 'zoom-in' ? 60 : 4); P.draw(w, state, px); deepest = Math.min(deepest, state.visit.under ?? 1); }
  if (PLANT === 'back') first.v.height *= 0.93;
  const after = pic();
  must(5, deepest < -WAY.DEEP * 0.8 && differ(before, after) === 0 && Math.abs(Math.log(state.visit.zoom / zoom)) < 0.7, `down to ${(deepest / WAY.DEEP).toFixed(2)} of the way and out again: ${differ(before, after)} cells of the same view differ`);
  DRAW.drawGas = was;
}
if (wants(6)) {
  // Each picture against the last, in blocks: here, and today's own on the same rolls.
  const ride = (on) => {
    WAY.GAS_WAY.on = on; const s = world.follow(w, k, p); if (on) P.ready(s, k, p);
    const pic = () => { world.run(w, s, 1); return blocks(P.draw(w, s, px)); };
    for (let n = 0; n < 190; n += 1) pic();
    let last = pic(), most = 0, at = 0; const all = [];
    for (const way of ['zoom-in', 'zoom-out']) for (let r = 0; r < (on ? 34 : 17); r += 1) { engine.action(s, way, w.values, w.env); for (let i = 0; i < 6; i += 1) { if (on && PLANT === 'leap' && r === 12 && i === 3) s.visit.shown *= 0.4; const now = pic(), d = apart(now, last); last = now; if (kit.of('starfieldplus', 'gas', 'draw.ts').struckNow()) continue; all.push(d); if (d > most) [most, at] = [d, s.visit.shown]; } }
    // (A pop: one picture that changes by far more than the three before it and the three after it do.)
    let pop = 0, popAt = 0; const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
    for (let i = 3; i < all.length - 3; i += 1) { const over = all[i] - 1.5 * Math.max(mid(all.slice(i - 3, i)), mid(all.slice(i + 1, i + 4))); if (over > pop) [pop, popAt] = [over, i]; }
    WAY.GAS_WAY.on = true; all.sort((a, b) => a - b); return { most, at, middle: all[all.length >> 1], pop, popAt };
  };
  const today = ride(false), ours = ride(true);
  if (process.env.SAY) console.log('6', { today, ours });
  // (Not today's own pops, up to 17: held against those a planted leap of 14 went by unseen.)
  must(6, ours.pop <= 6 && ours.most <= 36, `one picture stands out from its neighbours by ${ours.pop.toFixed(1)} at most (its ${ours.popAt}th; today's by ${today.pop.toFixed(1)}); the greatest change from one picture to the next (0 to 255): ${ours.most.toFixed(1)} at zoom ${ours.at.toFixed(4)} (middle ${ours.middle.toFixed(1)}); today's ${today.most.toFixed(1)} at ${today.at.toFixed(4)} (middle ${today.middle.toFixed(1)})`);
}
if (wants(7)) {
  const sum = (cells) => { let h = 2166136261; for (let i = 0; i < cells.length; i += 1) h = Math.imul(h ^ cells[i], 16777619); return h >>> 0; };
  const made = sum(K.air(23, 1, true).cells), want = Number(fs.readFileSync(path.join(__dirname, 'gas-way/air.sum'), 'utf8').trim());
  must(7, made === want, `the air of world 23 sums to ${made}, not ${want}: it is another world than everybody's (grown differently on purpose? then write the new sum into Temp/gas-way/air.sum)`);
  const dir = path.join(ROOT, 'app/lib/backdrops/starfieldplus/gas');
  for (const f of ['grow.ts', 'curls.ts', 'skin.ts']) { const code = fs.readFileSync(path.join(dir, f), 'utf8') + (PLANT === 'sine' && f === 'grow.ts' ? '\nMath.sin(1)' : ''), found = [...code.matchAll(/Math\.(sin|cos|tan|exp|pow|atan2?|asin|acos|tanh|log)\b/g)].map((m) => m[0]); must(7, found.length === 0, `${f} asks the browser's own ${found}`); }
}
if (wants(14)) {
  const D = kit.of('starfieldplus', 'system-dust.ts'), sheet = D.faintSheet(null, 40, 40), black = new Uint32Array(1600).fill(0xff000000), world = new Uint8Array(1600).fill(1, 0, 800);
  for (const of of [sheet.r, sheet.g, sheet.b]) of.fill(60);
  sheet.any = true;
  D.layFaint(black, 40, 40, sheet, 1, PLANT === 'night' ? null : world);
  const lit = (from) => black.subarray(from, from + 800).filter((c) => (c & 0xffffff) !== 0).length;
  must(14, lit(0) === 0 && lit(800) > 400, `faint light on ${lit(0)} of a world's 800 black cells, and on ${lit(800)} of the sky's`);
}
if (wants(12)) {
  const Z = kit.of('starfieldplus', 'storms.ts'), was = Z.stormRings, seen = { cells: 0, named: 0, clicked: 0, storms: 0 };
  Z.stormRings = (storms, weather, pixels, w2, h2, white, view) => {
    const before = pixels.slice(); was(storms, weather, pixels, w2, h2, white, PLANT === 'dotted' ? { ...view, bare: false } : view);
    seen.cells += differ(before, pixels); seen.named += storms.tags.length; seen.clicked += storms.rings.length; seen.storms += storms.list.filter((one) => one.light > 0).length;
  };
  pics(190); state.visit.zoom = 0.8; pics(40);
  for (let r = 0; r < 22; r += 1) { P.act(w, state, 'zoom-in'); pics(8); }
  Z.stormRings = was;
  must(12, seen.cells === 0 && seen.storms > 100 && seen.named > 100 && seen.clicked > 100, `from the whole ball down to its clouds the storms' rings changed ${seen.cells} cells (${seen.storms} storms counted over the pictures, ${seen.named} names, ${seen.clicked} places to click)`);
  if (process.env.SAY) console.log('12', seen);
}
const end = () => { if (fail > 0) { console.log(`${fail} failed, ${passed} passed`); process.exit(1); } console.log(`ok: ${passed} claims`); process.exit(0); };
if (!wants(10) && !wants(11) && !wants(13)) end();
/** How many such scraps there may be in all those pictures (13). */
const LOOSE = 0;
/**
 * THE FILM ITSELF, from 4 to 20 s, every fifth picture against the same view drawn fresh. Said for each second by the middle one of its pictures: at each roll the camera leaps, and then for a
 * picture nearly everything is elsewhere. The limits come from fresh pictures alone, each held against the fresh one a picture later, which is what an honest picture may be behind by: a second's
 * middle there is 11 to 94 uprights (137 once), 0 to 185 cells in the sky, 3 to 39 dots. The pictures from 11 to 14 s, which are as they should be, have 35 to 121, none and 50 to 198 (441 as they
 * end). The film at fault has up to 455, 31,000 and 7,900. (Planted: the files of the film that was found at fault, `83b4e1ab1`.)
 */
const film = async () => {
  // (13's plant: the files of the film before the scraps were mended, `7410fbcff`.)
  const root = PLANT === 'upright' || PLANT === 'ghost' ? unpacked('83b4e1ab1') : PLANT === 'loose' ? unpacked('7410fbcff') : ROOT;
  const { besideFresh } = require('./gas-way/fresh.cjs'), F = require('./gas-way/faults.cjs'), seconds = {};
  if (wants(13)) {
    // (From 8.6 to 9.6 s and from 15.8 to 17 s: the head stands before the sky. Drawn fresh: what is loose there is loose in the cloud itself. Over the haze on the horizon, some rows from 125 on, whose own pattern falls into little runs.)
    const found = []; let looked = 0;
    await besideFresh(root, { to: 512, look: (f) => f % 3 === 0 && ((f >= 258 && f <= 288) || (f >= 474 && f <= 511)), see: ({ f, fresh, bare, over }) => { looked += 1; for (const one of F.scraps(fresh, bare, over, 600, 323)) if (one.y < 110) found.push({ f, ...one }); } });
    must(13, looked >= 20 && found.length <= LOOSE, `${found.length} loose scraps of cloud in the sky in ${looked} pictures: ${found.slice(0, 5).map((o) => `${(o.f / 30).toFixed(2)} s, ${o.cells} cells at ${o.x}, ${o.y}`).join('; ')}`);
    if (process.env.SAY) console.log('13', looked, found.length, found.map((o) => `${o.f}:${o.cells}@${o.x},${o.y}`).join(' '));
  }
  if (!wants(10) && !wants(11)) return;
  await besideFresh(root, { to: 600, look: (f) => f >= 120 && f % 5 === 0, bare: wants(11), see: ({ f, moved, fresh, bare, over }) => {
    const [w, h] = [600, 323], one = {};
    if (wants(10)) one.upright = F.uprightsOver(F.uprights(moved, w, h), F.uprights(fresh, w, h)).length;
    if (wants(11)) { one.ghost = F.ghosts(moved, fresh, bare, over, w, h).all; one.dots = F.specks(moved, fresh, over, w, h).dots; }
    (seconds[Math.floor(f / 30)] ??= []).push(one);
  } });
  const say = (n, what, most, words) => { const each = Object.entries(seconds).map(([s, l]) => [s, F.middle(l.map((o) => o[what]))]), red = each.filter(([, v]) => v > most); must(n, each.length === 16 && red.length === 0, `${words}, the middle picture of each second, over ${most}: ${red.map(([s, v]) => `${s} s ${v}`).join(', ')}`); if (process.env.SAY) console.log(what, each.map(([s, v]) => `${s}: ${v}`).join('  ')); };
  if (wants(10)) say(10, 'upright', 150, 'upright runs of more than 8 cells that the fresh view has not');
  if (wants(11)) { say(11, 'ghost', 400, 'cells of cloud in the sky where the fresh view has none within 6 cells'); say(11, 'dots', 1000, 'single light dots under the horizon that the fresh view has not'); }
};
film().then(end, (e) => { console.log(e); process.exit(2); });
