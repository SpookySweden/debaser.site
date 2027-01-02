/*
 * A CLOUD IN THREE WAYS (`starfieldplus/nebula/march.ts` Phase, `kept.ts` paintDeep, `live.ts` MET): afar as ever, before you a body that moves as one, round you full; no cut on the way; no light without a sun.
 *   node Temp/check-omega-nebula-near.cjs [--plant afar|gaps|flat|cut|lamp|more|torn|sliver|twice|stays|held|fog|plain|floor|discs|alone|pops|old|bare]     each plant must turn it red
 */
const path = require('node:path'), { spawnSync } = require('node:child_process'), { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const plant = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : null;
const M = 'starfieldplus/nebula/march.ts', K = 'starfieldplus/nebula/kept.ts';
const PLANTS = {
  afar: [M, 'smooth(0.045, 0.19, skyOf(off))', 'smooth(0.01, 0.19, skyOf(off))'], gaps: [M, 'if (rim > 0) haze +=', 'if (rim > 9) haze +='], flat: [K, 'export const DEPTHS = [-0.35, 0.1] as const;', 'export const DEPTHS = [-9, -9] as const;'],
  plain: ['starfieldplus/nebula/live.ts', "c.stood.making.kind === 'dark' && MET.dark);", "c.stood.making.kind === 'dark' && MET.dark && c.off > 99);"], floor: [M, 'const falls = stops * SKYLIT.much * sky[4]', 'const falls = stops * SKYLIT.much * (0.1 + sky[4])'],
  cut: [M, 'smooth(0.5, 0.72, skyOf(off))', '(skyOf(off) > 0.5 ? 1 : 0)'], lamp: [M, 'let [thrown, blue] = [1, 1];', 'let [thrown, blue] = [1, 1];\n      sGlow += 0.01 * nears;'], more: [M, 'return sum / weights;', 'return (sum / weights) * (on.every(Boolean) ? 1 : 2.5);'], torn: [K, 'export const SHARED = 0.2;', 'export const SHARED = 0.0001;'], sliver: null,
  twice: [M, 'if (open > 0) counts', 'if (open > 9) counts'], stays: ['starfieldplus/nebula/air.ts', '!isWalked(ball, w, h, c)) walk(ball, w, h, c);', '!isWalked(ball, w, h, c)) walk(ball, w, h, { ...c, x: ball.x, y: ball.y, z: ball.z });'],
  discs: ['starfieldplus/nebula/air.ts', 'if (w !== walkedW || h !== walkedH || sx < 0', 'if (sx < 0'],
  // (Only one of the clouds a star stands in made ahead.)
  alone: ['starfieldplus/nebula/live.ts', 'const withIt = (c: Cloud, clouds: readonly Cloud[]): Cloud[] => [...clouds.filter((q) => q !== c', 'const withIt = (c: Cloud, clouds: readonly Cloud[]): Cloud[] => [...clouds.filter((q) => q === null'],
  pops: ['starfieldplus/nebula/live.ts', '* dt) / (STAGES.turned * (0.12', '* dt) / (0.01 * (0.12'],
  // (The old picture held on to till 0.6, as it was; and nothing made ahead, only the soft look, as it was on 2026-12-25 at 09:14.)
  held: ['starfieldplus/nebula/live.ts', 'const goesIn = (c: Cloud): boolean => (', 'const goesIn = (c: Cloud): boolean => c.off < 0.6 && ('],
  // (A picture held on to however near its gas is; and no fine fire where one stands.)
  old: ['starfieldplus/nebula/live.ts', 'holds: [0.35, 0.6], wants: 0.2, rests: 0.32,', 'holds: [9, 10], wants: 9, rests: 9,'],
  bare: ['starfieldplus/nebula/live.ts', 'if (fires === null || fires.at.length === 0)', 'if (fires !== undefined)'],
  fog: ['starfieldplus/nebula/live.ts', '  if (path === null) return false;', '  if (path !== null) return false;'],
};
if (plant !== null && !(plant in PLANTS)) throw new Error(`no plant ${plant}`);
// (A plant is only shown to the part that must see it.)
const SEES = { afar: ['afar'], gaps: ['full'], flat: ['moves'], torn: ['moves'], lamp: ['suns'], more: ['suns'], sliver: ['sliver'], twice: ['round'], stays: ['round'], held: ['way0', 'way1'], fog: ['way0', 'way1'], discs: ['round'], alone: ['among'], pops: ['among'], plain: ['dark'], floor: ['dark'], cut: ['cut1', 'cut2'], old: ['stops'], bare: ['stops'] };
// (`only=round,suns`: those parts alone.)
const only = process.argv.find((a) => a.startsWith('only='))?.slice(5).split(',');
const PARTS = only !== undefined ? only : plant !== null ? SEES[plant] : ['stops', 'way0', 'way1', 'among', 'dark', 'round', 'afar', 'full', 'moves', 'suns', 'sliver', 'cut0', 'cut1', 'cut2', 'cut3', 'cut4', 'cut5'];
if (isMainThread) {
  const { told } = require('./nebula-near/cloud.cjs'), said = told(), all = {}, todo = [...PARTS];
  let left = todo.length;
  const done = () => {
    // The way in, joined: no part of the picture may change over 1.6 times what it does in the pictures beside it.
    const way = [...PARTS.filter((q) => q.startsWith('cut')).flatMap((q) => all[q])].sort((a, b) => a.n - b.n), pops = way.map((q, k) => (k > 1 && k < way.length - 1 ? [q.off, q.most / (1 + Math.max(way[k - 1].most, way[k + 1].most))] : [q.off, 0])), worst = pops.reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0]);
    const lines = [...['afar', 'full', 'moves', 'stops', 'way0', 'way1', 'among', 'dark', 'round', 'suns'].flatMap((q) => all[q] ?? []), ...(way.length === 0 ? [] : [{ ok: worst[1] <= 1.6, say: `no cut on the way in: from 2.7 to 0.1 of its size in ${way.length} steps no part changes over ${worst[1].toFixed(2)} times what it does in the steps beside it (1.6 allowed), at ${worst[0].toFixed(2)}` }]), ...(all.sliver ?? [])];
    for (const { ok, say } of lines) console.log(`${ok ? 'ok  ' : 'FAIL'} ${say}`);
    const bad = lines.filter((q) => !q.ok).length;
    console.log(bad === 0 ? 'a cloud in three ways: all held' : `a cloud in three ways: ${bad} not held`);
    process.exit(bad === 0 ? 0 : 1);
  };
  const go = () => { const part = todo.shift(); if (part === undefined) return; const w = new Worker(__filename, { argv: process.argv.slice(2), workerData: { part, told: said } }); w.on('error', (e) => { console.error(e); process.exit(1); }); w.on('message', (m) => { all[part] = m; w.terminate(); go(); if ((left -= 1) === 0) done(); }); };
  for (let k = 0; k < 4; k += 1) go();
} else {
  const { ROOT, loader, tell, cloudOf, inksOf, norm } = require('./nebula-near/cloud.cjs');
  tell(workerData.told);
  const { part } = workerData, every = [[M, 'export const SLABS = 14;', 'export const SLABS = 1500;'], [M, 'const SLABS_NEAR = 48;', 'const SLABS_NEAR = 1500;'], [M, 'if (sDust < 0.004 && sGlow < 0.0008) return;', 'if (sDust <= 0 && sGlow <= 0) return;'], [M, '    now = s;\n', '    close();\n    now = s;\n']];
  const L = part === 'sliver' || part === 'stops' || part === 'among' || part === 'dark' || part.startsWith('way') ? null : loader(ROOT, [...(plant !== null && PLANTS[plant] ? [PLANTS[plant]] : []), ...(part === 'full' || part === 'moves' ? every : [])]), of = (n) => L.of(`starfieldplus/nebula/${n}.ts`);
  const ways = (n) => Array.from({ length: n }, (_, q) => { const z = 1 - (2 * (q + 0.5)) / n, a = q * 2.399963, c = Math.sqrt(1 - z * z); return [c * Math.cos(a), z, c * Math.sin(a)]; }), at = (l, p) => [...l].sort((a, b) => a - b)[Math.floor(l.length * p)] ?? 0;
  const focal = 0.9 * 323, both = { near: true, inside: true };
  const frameAt = (eye, w, h, wide = 600) => { const f = norm(eye.map((q) => -q)), r = norm([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]]; return { nx: f[0], ny: f[1], nz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], plane: 1, left: -wide / 2 / focal, low: -161 / focal, wide: wide / focal, high: 322 / focal, w, h }; };
  const JOBS = {
    afar: () => {
      const KP = of('kept'), V = of('volume'), MK = of('makers'), R = of('march'), { inks } = { inks: inksOf(L) };
      // (Dot for dot by the plain code; by the helper's kernel, whose numbers are half as long, as near as nobody can tell.)
      const Q = of('looking'); let [n, other, off_, all] = [0, 0, 0, 0];
      for (const seed of [3, 9, 71]) { const v = V.finish(MK.makeNebula({ kind: 'birth', seed, along: seed * 0.7, long: 1.4, thick: 0.6, lamps: [{ x: 0.1, y: 0.25, z: 0, heat: 0.95, power: 1 }], side: 40 })); V.finish(V.lightVolume(v, 0.4, () => true));
        for (const off of [2.37, 2.6, 4]) for (const w of [[0, 0.3, 1], [1, 0.1, -0.4]]) { const [x, y, z] = norm(w).map((q) => q * off), f = KP.outside(x, y, z, 80), a = V.finish(KP.paint([{ v, on: [true], x, y, z }], f, inks)), [c, b] = [true, false].map((kernel) => { Q.LOOKS.kernel = kernel; return V.finish(KP.paint([{ v, on: [true], x, y, z }], f, inks, 1, both)); }); n += 1; for (let k = 0; k < c.under.length; k += 1) { all += 1; if (Math.abs((c.over[k] >>> 24) - (b.over[k] >>> 24)) > 3 || [0, 8, 16].some((s) => Math.abs(((c.over[k] >>> s) & 255) - ((b.over[k] >>> s) & 255)) > 20)) off_ += 1; } if (R.skyOf(off) > 0.045) throw new Error('not afar'); if (a.under.some((q, k) => q !== b.under[k]) || a.over.some((q, k) => q !== b.over[k]) || a.near.some((q, k) => q !== b.near[k])) other += 1; } }
      return [{ ok: off_ / all < 0.01 && all > 50000, say: `and by the helper's kernel ${(100 * off_ / all).toFixed(2)} dots in 100 are others (1 allowed: a tone falls the other way)` }, { ok: other === 0, say: `afar it is the same: under 4.5 in 100 of the sky ${n - other} of ${n} pictures of three clouds are dot for dot today's` }];
    },
    full: () => {
      const R = of('march'), { v, on, told } = cloudOf(L), out = R.newTold(), ds = 2 / R.LOOK.steps, gaps = [];
      for (const eye of [[0.1, 0.08, 0.1], [0.22, 0.05, 0.15], [0.05, -0.04, -0.02], [-0.08, 0, -0.1], [0.2, 0.1, -0.15], [-0.2, 0.05, 0.15], [0, 0.25, 0.1], [0.1, -0.25, 0], [-0.2, -0.1, -0.15], [0.05, 0.1, 0.25]]) for (const d of ways(120)) {
        const off = Math.hypot(...eye);
        R.look(v, on, ...eye, ...d, 0.5, out, 1, { near: R.nearAt(off), inside: R.insideAt(off), pixel: 1 / focal, to: Infinity });
        // (To where the cloud thins out; and not behind a wall, where the look ends.)
        let [last, most] = [0, 0];
        for (let k = 0; k < out.n; k += 1) { const s = out.at[k], p = eye.map((q, i) => q + d[i] * s); if (Math.hypot(...p) > 0.72) break; if (out.slab[k].glow + out.slab[k].dust < 1e-5) continue; const mid = eye.map((q, i) => q + (d[i] * (s + last)) / 2); if (!told.lamps.some((l) => Math.hypot(l.x - mid[0], l.y - mid[1], l.z - mid[2]) < 0.12)) most = Math.max(most, s - last - ds); last = s; }
        gaps.push(most);
      }
      const most = Math.max(...gaps);
      return [{ ok: most <= 0.1, say: `round you it is full: on ${gaps.length} lines from ten places inside the longest gap with nothing in it is ${most.toFixed(2)} of its size (0.1 allowed)` }];
    },
    moves: () => {
      const R = of('march'), KP = of('kept'), Y = L.of('seeing/layers.ts'), { v, on } = cloudOf(L), inks = inksOf(L), out = R.newTold(), seen = Y.newSeen(), misses = [];
      for (const far of [1.6, 1.35, 1.1]) for (const w of [[0, 0.62, 0.78], [-0.65, 0.12, -0.75]]) { const eye = norm(w).map((q) => q * far), front = eye.map((q) => -q / far), how = { near: R.nearAt(far), inside: 0, pixel: 1 / focal, to: Infinity };
        for (const d of ways(1800)) { if (d[0] * front[0] + d[1] * front[1] + d[2] * front[2] < 0.5) continue; R.look(v, on, ...eye, ...d, 0.5, out, 1, how); let pass = 1; const bits = []; for (let k = 0; k < out.n; k += 1) { Y.see(out.slab[k], inks.eye, seen); bits.push([out.at[k], pass * (Math.max(seen.r, seen.g, seen.b) + 0.15 * (1 - seen.passG))]); pass *= seen.passG; }
          const all = bits.reduce((s, b) => s + b[1], 0); if (all <= 1e-6) continue; let miss = 0;
          for (let n = 0; n < 3; n += 1) { const mine = bits.map(([a, m]) => [a, m * KP.shareOf(a - far, n)]), sum = mine.reduce((s, b) => s + b[1], 0); if (sum <= 0) continue; const one = mine.reduce((s, b) => s + b[1] / Math.max(0.02, b[0]), 0) / sum; for (const [a, m] of mine) miss += m * Math.abs(Math.atan(0.1 / Math.max(0.02, a)) - Math.atan(0.1 * one)); }
          misses.push((miss / all) * focal); } }
      const [mid, ten] = [at(misses, 0.5), at(misses, 0.9)], said = [{ ok: mid <= 3 && ten <= 8, say: `before you it moves as a body: after a move of a tenth of it light is ${mid.toFixed(1)} cells out of place, one line in ten ${ten.toFixed(1)} (3 and 8 allowed)` }];
      // (By blocks of 6 cells, as every still is held against the truth: the light, and not which cell of a scattered tone has it. The one picture is dotted by its own rule.)
      // At rest the depths laid one on the other are the one picture; and moved, no black cracks in the gas.
      const L2 = loader(ROOT, plant !== null && PLANTS[plant] ? [PLANTS[plant]] : []), K2 = L2.of(K), V2 = L2.of('starfieldplus/nebula/volume.ts'), c = cloudOf(L2), eye = norm([0, 0.62, 0.78]).map((q) => q * 1.2), here = { v: c.v, on: c.on, x: eye[0], y: eye[1], z: eye[2] }, fr = K2.outside(...eye, 560), law = { near: true, inside: false };
      // (Both with threads down to one dot's width: kept in depths a cloud shows finer ones (`kept.ts` SEES), and a picture with them beside one without tells of the threads and not of the depths.)
      K2.SEES.half = 1;
      const deep = V2.finish(K2.paintDeep(here, fr, inksOf(L2), 1, law)), one = V2.finish(K2.paint([here], fr, inksOf(L2), 1, law));
      const [W, H] = [300, 162], lay = (tiles, to) => { const f = norm(to.map((q) => -q)), r = norm([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]], sheet = new Int32Array(W * H); K2.lay(sheet, W, H, { x: to[0], y: to[1], z: to[2], fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal: 145 }, tiles, ...eye, 0, 256, 0, 1, { light: 1, hides: 1, scattered: true, ground: inksOf(L2).ground, big: 0 }); return Float32Array.from(sheet, (q) => (q & 255) + ((q >>> 8) & 255) + ((q >>> 16) & 255)); };
      const soft = (p) => { const o = []; for (let j = 0; j + 6 <= H; j += 6) for (let i = 0; i + 6 <= W; i += 6) { let s = 0; for (let y = 0; y < 6; y += 1) for (let x = 0; x < 6; x += 1) s += p[(j + y) * W + i + x]; o.push(s / 36); } return o; };
      const [a, b] = [soft(lay(deep, eye)), soft(lay([one], eye))], apart = a.reduce((s, q, k) => s + Math.abs(q - b[k]), 0) / b.reduce((s, q) => s + q, 0);
      said.push({ ok: apart < 0.04, say: `at rest its three depths laid one on the other are the one picture: ${(100 * apart).toFixed(1)}% apart (4 allowed)` });
      const crack = (p) => { let n = 0; for (let j = 2; j < H - 2; j += 1) for (let i = 2; i < W - 2; i += 1) { const k = j * W + i; if (p[k] < 30 && Math.min(p[k - 2], p[k + 2]) > 130) n += 1; else if (p[k] < 30 && Math.min(p[k - 2 * W], p[k + 2 * W]) > 130) n += 1; } return n; };
      const to = [eye[0] + 0.1, eye[1], eye[2]], [now, was] = [crack(lay(deep, to)), crack(lay([one], to))];
      said.push({ ok: now <= was * 1.5 + 12, say: `and moved a tenth they do not come apart: ${now} black cracks in bright gas, ${was} in the one picture moved as far` });
      return said;
    },
    round: () => {
      // The sky round you as the page has it: kept open, the ball of gas about you looked through anew: after a move of a tenth, against the truth, and against the same sky kept whole.
      const KP = of('kept'), A = of('air'), R = of('march'), V = of('volume'), { v, on, told } = cloudOf(L), inks = inksOf(L), [W, H] = [300, 162], f0 = 0.9 * H, eye = [0.1, 0.08, 0.1], look = norm([-0.3, -0.1, -0.35]), r = norm([look[2], 0, -look[0]]), u = [look[1] * r[2] - look[2] * r[1], look[2] * r[0] - look[0] * r[2], look[0] * r[1] - look[1] * r[0]];
      const air = { n: 64, ...V.finish(A.airing(v, on, KP.eyeWithin(inks.eye), 64)), lamps: told.lamps }, cam = (e) => ({ x: e[0], y: e[1], z: e[2], fx: look[0], fy: look[1], fz: look[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal: f0 });
      const sky = (law) => KP.joined(KP.within((x, y, z) => (x * look[0] + y * look[1] + z * look[2] > 0.1 ? 64 : 6)).map((f) => V.finish(KP.paint([{ v, on, x: eye[0], y: eye[1], z: eye[2] }], f, inks, 1, law)))), cell = 1 / f0, open = sky({ ...both, open: 0, cell }), whole = sky({ ...both, cell });
      const sets = R.eyeSets(R.brightRound(v, on), ...eye);
      const lay = (tiles, c, ball) => { const s = new Int32Array(W * H); KP.lay(s, W, H, c, tiles, ...eye, 0, 256, 0, 1, { light: 1, hides: 1, scattered: true, ground: inks.ground, big: 0, full: true, sky: { off: Math.hypot(...eye), inside: 1, expose: 1, sets, ...(ball ? { eye: c, ball: { air, other: null, part: 0, x: eye[0], y: eye[1], z: eye[2], much: 1 } } : {}) } }); return s; };
      const soft = (s) => { const o = []; for (let j = 0; j + 6 <= H; j += 6) for (let i = 0; i + 6 <= W; i += 6) for (const by of [0, 8, 16]) { let n = 0; for (let y = 0; y < 6; y += 1) for (let x = 0; x < 6; x += 1) n += (s[(j + y) * W + i + x] >>> by) & 255; o.push(n / 36); } return o; };
      const to = eye.map((q, k) => q + 0.07 * r[k] + 0.07 * look[k]), c1 = cam(to), t = V.finish(KP.paint([{ v, on, x: to[0], y: to[1], z: to[2] }], { nx: look[0], ny: look[1], nz: look[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], plane: 1, left: -W / 2 / f0, low: -H / 2 / f0, wide: W / f0, high: H / f0, w: W, h: H }, inks, 1, { ...both, cell })), px = new Int32Array(W * H);
      for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const k = j * W + i, ink = KP.WHICH[((j & 63) << 6) + (i & 63)] < (t.under[k] >>> 24) ? t.over[k] & 0xffffff : t.under[k] & 0xffffff; px[(H - 1 - j) * W + i] = ink; }
      const truth = soft(px), all = truth.reduce((a, b) => a + b, 0), apart = (l) => (100 * l.reduce((s, q, k) => s + Math.abs(q - truth[k]), 0)) / all, [now, was] = [soft(lay(open, c1, true)), soft(lay(whole, c1, false))], light = now.reduce((a, b) => a + b, 0) / all;
      const px2 = new Uint32Array(W * H).fill(0xff050703), many = A.grainsIn(px2, W, H, c1, air, 1, 1, 0x050703), none = A.grainsIn(new Uint32Array(W * H), W, H, c1, { ...air, cells: new Uint16Array(air.cells.length) }, 1, 1, 0);
      // (A sun behind the gas asks what comes through: of a picture nobody has looked through yet, after the sums were warmed up on a tiny one, all of it; it was no number at all, and every sun in the sky a black disc, in a real browser alone, 2026-12-25.)
      A.warmed({ ...air }, 1, KP.WHICH);
      const suns = [[590, 310], [10, 10], [300, 160]].map(([x, y]) => A.throughAir(600, 323, x, y));
      return [{ ok: suns.every((q) => q === 1), say: `no black disc where a sun is: through a picture not looked through yet comes ${suns.join(', ')} of its light` }, { ok: apart(was) < 25 && apart(was) < apart(now), say: `the sky round you, kept whole, is after a move of a tenth ${apart(was).toFixed(1)}% other than the truth (25 allowed), and nearer to it than with the gas right about you looked through on the page: ${apart(now).toFixed(1)}% (so it is kept whole, live.ts OPENED)` }, { ok: light > 0.92 && light < 1.08, say: `and no gas is missing there or there twice: ${(100 * light).toFixed(0)}% of its light` }, { ok: many > 40 && none === 0, say: `grains and wisps hang only where there is lit gas: ${many} of them, ${none} in a cloud with every sun out` }];
    },
    suns: () => {
      const R = of('march'), V = of('volume'), told = workerData.told, MK = of('makers'), lamps = told.lamps, make = () => V.finish(MK.makeNebula({ kind: told.kind, seed: told.seed, along: told.along, lamps, waist: 0, axis: norm([0.3, 1, 0.2]), long: told.long, thick: told.thick, dusty: told.dusty, side: 56 })), v = make(), out = R.newTold(), lights = [];
      // (The galaxy's own faint light on its cold dust is not a sun of the cloud's: left out.)
      const measure = (on) => { V.finish(V.lightVolume(v, told.age, (k) => on[k])); const l = []; for (const eye of [[0.1, 0.08, 0.1], [-0.15, 0.05, -0.1]]) for (const d of ways(500)) { const off = Math.hypot(...eye); R.look(v, on, ...eye, ...d, 0.5, out, 1, { near: 1, inside: R.insideAt(off), pixel: 1 / focal, to: Infinity }); let s = 0; for (let k = 0; k < out.n; k += 1) s += out.slab[k].glow + 0.0008 * out.slab[k].lit * out.slab[k].dust; l.push(s); } return l; };
      const all = lamps.map(() => true), whole = measure(all), none = measure(all.map(() => false)).reduce((a, b) => a + b, 0);
      let more = 0;
      lamps.forEach((_, k) => { const l = measure(all.map((__, q) => q !== k)); lights.push(l.reduce((a, b) => a + b, 0)); l.forEach((q, n) => { if (q > whole[n] * 1.05 + 1e-3) more += 1; }); });
      const sum = whole.reduce((a, b) => a + b, 0);
      return [{ ok: none === 0, say: `every sun of it out, and it is black inside: light ${none}` }, { ok: more <= whole.length * lamps.length * 0.01, say: `one sun out and only its own light goes: brighter without it are ${more} of ${whole.length * lamps.length} lines; left with each of ${lamps.length} out ${lights.map((q) => ((100 * q) / sum).toFixed(0)).join(', ')}%` }];
    },
    cut: () => {
      const KP = of('kept'), V = of('volume'), { v, on } = cloudOf(L, {}, 64), inks = inksOf(L), STEPS = 156, third = Number(part.slice(3)), rows = [], from = Math.floor((STEPS * third) / 6) - (third > 0 ? 1 : 0), to = Math.floor((STEPS * (third + 1)) / 6);
      let was = null;
      for (let n = from; n < to; n += 1) { const off = 2.7 / 1.0215 ** n, eye = norm([0.05, 0.62, 0.78]).map((q) => q * off), blk = new Float32Array(15 * 8), t = V.finish(KP.paint([{ v, on, x: eye[0], y: eye[1], z: eye[2] }], frameAt(eye, 120, 64), inks, 1, both));
        for (let j = 0; j < 64; j += 1) for (let i = 0; i < 120; i += 1) { const k = j * 120 + i, share = (t.under[k] >>> 24) / 255, ink = (q) => 0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255); blk[(j >> 3) * 15 + (i >> 3)] += (ink(t.under[k]) * (1 - share) + ink(t.over[k]) * share) / 64; }
        if (was !== null) rows.push({ n, off, most: Math.max(...blk.map((q, k) => Math.abs(q - was[k]))) });
        was = blk; }
      return rows;
    },
    way: () => {
      // The page itself, rolled into the star-birth cloud that tore (`nebula-near/ride.cjs`), beside what each still should be: from 2.2 to 0.4 of its sizes no hole where there is gas, and nothing where there is none.
      const { ride, truthOf } = require('./nebula-near/ride.cjs'), [w, h] = [240, 130], B = 8, got = [], quick = part === 'way1', through = [];
      ride({ told: '0', size: `${w}x${h}`, met: 'near,inside', stop: 0.4, wait: 6, ...(quick ? { every: 12 } : { rest: 0.8, slow: 2 }), swaps: plant !== null ? [PLANTS[plant]] : [] }, (p, i) => {
        // (What a sun behind it has left: a share, and some of it where the gas is thin. After the sums were warmed up on a tiny picture, as the page does while you stand.)
        if (i.off < 4) { const A = p.L.of('starfieldplus/nebula/air.ts'), n = 64; A.warmed({ n, cells: new Uint16Array(n ** 3 * 5), by: new Float32Array(5).fill(1), lamps: [] }, 1, p.L.of(K).WHICH); for (let k = 0; k < 60; k += 1) through.push(p.Y.throughNebulae(p.sky(), w, h, 4 + ((k * 53) % (w - 8)), 4 + ((k * 29) % (h - 8)), 1e6)); }
        if (i.off > 2.2 || i.off < 0.4) return;
        const light = (px) => { const o = []; for (let j = 0; j + B <= h; j += B) for (let k = 0; k + B <= w; k += B) { let s = 0; for (let y = 0; y < B; y += 1) for (let x = 0; x < B; x += 1) { const q = px[(j + y) * w + k + x]; s += (0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255)) / (B * B); } o.push(s); } return o; };
        let at = null;
        const [mine, truth] = [light(p.px), light((at = truthOf(p)))], gas = truth.filter((q) => q > 25).length;
        // (Farther off the galaxy's own light, which the truth here has none of, is a good part of the picture.)
        // (How much a cell differs from those two on, where there is gas: threads and skins; a fog has none.)
        const fine = (px) => { let s = 0; const l = (q) => 0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255); for (let j = 0; j < h - 6; j += 1) for (let k = 0; k < w - 6; k += 1) { if (truth[Math.floor(j / B) * Math.floor(w / B) + Math.floor(k / B)] > 25 || truth[Math.floor(j / B) * Math.floor(w / B) + Math.floor(k / B)] === undefined) { const at = j * w + k, m = (o) => { let n = 0; for (let y = 0; y < 3; y += 1) for (let x = 0; x < 3; x += 1) n += l(px[o + y * w + x]); return n / 9; }; s += Math.max(0, Math.abs(m(at) - m(at + 3)) - 3) + Math.max(0, Math.abs(m(at) - m(at + 3 * w)) - 3); } } return s; };
        got.push([i.off, truth.filter((q, k) => q > 25 && mine[k] < q * 0.2).length / Math.max(1, gas), mine.reduce((s, q, k) => s + Math.abs(q - truth[k]), 0) / truth.reduce((s, q) => s + q, 0), fine(p.px) / fine(at)]);
      });
      const [hole, other] = [1, 2].map((k) => got.filter((q) => k === 1 || q[0] < 1.2).reduce((a, b) => (b[k] > a[k] ? b : a)));
      // (Soft for a moment, as the next picture comes up, it may be; not from one still to the next.)
      const sharp = got.filter((q) => q[0] < 1.6).map((q) => Math.min(1, q[3])), mean = sharp.reduce((a, b) => a + b, 0) / sharp.length, soft = sharp.some((q, k) => k > 0 && q < 0.45 && sharp[k - 1] < 0.45);
      const what = quick ? 'rolled without a stop' : 'roll by roll (a helper half as quick as a laptop has)';
      const wrong = through.filter((q) => !(q >= 0 && q <= 1)).length;
      return [{ ok: through.length > 0 && wrong === 0, say: `a sun behind it is dimmed, and no black disc: of ${through.length} asked for ${wrong} are no share at all (0 allowed); ${through.filter((q) => q > 0.5).length} have over half of it left` }, { ok: got.length >= 4 && hole[1] < 0.08, say: `into a star-birth cloud ${what}, from ${got[0][0].toFixed(1)} to ${got[got.length - 1][0].toFixed(1)} of its sizes: no hole where there is gas: at the worst (${hole[0].toFixed(2)}) ${(100 * hole[1]).toFixed(0)}% of the bright gas is not there (8 allowed)` }, { ok: other[2] < 0.8, say: `and nothing of an old picture drawn out: at the worst (${other[0].toFixed(2)}) the still is ${(100 * other[2]).toFixed(0)}% other than what is there (80 allowed, for the galaxy's own light is in it too); all: ${got.map((q) => `${q[0].toFixed(2)} ${(100 * q[2]).toFixed(0)}`).join(', ')}` }, { ok: mean > 0.55 && !soft, say: `and no fog: its threads and skins stand out ${(100 * mean).toFixed(0)}% as much as they truly do (55 wanted${soft ? ', and never two stills on end under 45' : ''}); all: ${got.map((q) => `${q[0].toFixed(2)} ${(100 * q[3]).toFixed(0)}`).join(', ')}` }];
    },
    stops: () => {
      // The page rolled in one turn of the wheel at a time, with a long look about after each (`nebula-near/ride.cjs`): each still held against the truth of its own stop and of the one before; and the fine edges it has at rest.
      const { ride, truthOf } = require('./nebula-near/ride.cjs'), [w, h] = [600, 323], B = 6, got = [];
      let was = null;
      const told_ = (px) => { const light = []; let edges = 0; for (let j = 0; j + B <= h; j += B) for (let i = 0; i + B <= w; i += B) for (const by of [0, 8, 16]) { let n = 0; for (let y = 0; y < B; y += 1) for (let x = 0; x < B; x += 1) n += (px[(j + y) * w + i + x] >>> by) & 255; light.push(n); } for (let j = 0; j < h; j += 1) for (let i = 0; i + 2 < w; i += 1) if (Math.abs((px[j * w + i] & 255) - (px[j * w + i + 2] & 255)) > 40) edges += 1; return { light, edges }; };
      ride({ told: '0', size: `${w}x${h}`, met: 'near,inside', rest: 4, rests: 3, thin: 5, rolls: 30, swaps: plant !== null ? [PLANTS[plant]] : [] }, (p, i) => {
        if (i.off > 1.8) return;
        const truth = told_(truthOf(p)), mine = told_(p.px), apart = (t) => mine.light.reduce((s, q, k) => s + Math.abs(q - t.light[k]), 0) / t.light.reduce((a, b) => a + b, 0);
        got.push([i.off, apart(truth), was === null ? Infinity : apart(was), mine.edges / truth.edges]);
        was = truth;
      });
      const list = (f) => got.map((q) => `${q[0].toFixed(2)} ${f(q)}`).join(', ');
      const mean = got.reduce((a, q) => a + q[1], 0) / got.length;
      return [{ ok: got.length >= 3 && got.every((q) => q[1] < q[2]) && mean <= 0.4, say: `no picture held on to once its gas has gone by: over the stops the page is ${(100 * mean).toFixed(0)}% other than the truth (40 allowed), and at every stop of the way in the page is nearer to the truth of this stop than to that of the one before: ${list((q) => `${(100 * q[1]).toFixed(0)} against ${(100 * q[2]).toFixed(0)}% other`)}` }, { ok: got.length >= 3 && got.filter((q) => q[0] > 0.8).every((q) => q[3] >= 0.5), say: `and once one has looked a while its fine threads are there: ${list((q) => `${(100 * q[3]).toFixed(0)}%`)} of the truth's fine edges (50 wanted)` }];
    },
    among: () => {
      // To a star that stands in three clouds at once, right after a flight (`nebula-body/film.cjs`): all of them in each picture made ahead, and those up all the way.
      const run = spawnSync(process.execPath, [path.join(__dirname, 'nebula-body', 'film.cjs'), path.join(__dirname, 'shots', 'near'), 'name=among', 'on=1', 'pick=new', 'stars=in', 'stand=0.5', 'every=14', 'cell=4', 'lag=laptop', 'steady=1', 'which=0', 'minute=24', 'cycle=60', 'met=near,inside', 'watch=1', 'jumps=1', ...(plant !== null ? [`swap=${encodeURIComponent(JSON.stringify(PLANTS[plant]))}`] : [])], { encoding: 'utf8', maxBuffer: 1e8 });
      if (run.status !== 0) return [{ ok: false, say: `the page's own film: ${run.stderr.slice(0, 300)}` }];
      const lines = run.stdout.split('\n'), asked = lines.filter((l) => /asked look stage/.test(l)).map((l) => Number(/ (\d+) [\d.]+ s, \d+ before/.exec(l)[1])), up = lines.filter((l) => /film \d+:/.test(l)).map((l) => [Number(/film (\d+):/.exec(l)[1]), Number(/ of ([\d.]+) within/.exec(l)[1]), Number(/within (\d+)/.exec(l)[1])]).filter(([n, , w_]) => n < 330 && w_ > 0), held = up.filter((q) => q[1] >= 0.9).length;
      // (A roll of the wheel every seventh picture, from the first on, moves everything, and that dies away evenly: a jump is light that leaps up again in between. How quickly one picture gives way to the next in a quick roll, up to 1.6 to 2.3 times, is not counted here.)
      const light = (lines.find((l) => l.startsWith('LIGHT')) ?? '').split(' ').slice(1).map(Number), jumps = light.map((q, n) => [n, q]).filter(([n, q]) => n > 30 && n < 330 && (n - 1) % 7 >= 2 && q > 12 && q > 2.5 * light[n - 1]);
      return [{ ok: light.length > 330 && jumps.length === 0, say: `and none of them comes with a jump: between two rolls of the wheel in no picture does the light of any part leap to over 2.5 times what it changed by just before: ${jumps.length} do${jumps.slice(0, 5).map(([n, q]) => ` (${n}: ${q})`).join('')} (0 allowed)` }, { ok: asked.length > 3 && Math.min(...asked.slice(1)) >= 2, say: `where a star stands in several clouds each picture made ahead has them all: ${asked.join(', ')} in each` }, { ok: up.length > 5 && held >= up.length * 0.85, say: `and right after a flight they are up all the way: ${held} of ${up.length} times looked at in them (85% wanted)` }];
    },
    dark: () => {
      // Through a dark cloud by the wheel (`nebula-near/ride.cjs`, with the road's own switch): in it never plain black for long, stars go out in it and come back, and all of its light is the galaxy's.
      const { ride } = require('./nebula-near/ride.cjs'), [w, h] = [240, 130], got = [], stars = [];
      const p = ride({ told: '0', kind: 'dark', road: '1', dark: '1', met: 'near,inside', size: `${w}x${h}`, rest: 0.6, stop: 0, past: 3, swaps: plant !== null ? [PLANTS[plant]] : [] }, (q, i) => {
        if (i.off > 1.3) return;
        let s = 0;
        for (const c of q.px) s += (0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255)) / (w * h);
        if (i.off < 0.8) got.push([i.off, s]);
        // (How much of far suns' light comes through, at the same places of the screen.)
        stars.push(Array.from({ length: 40 }, (_, k) => q.Y.throughNebulae(q.sky(), w, h, 12 + ((k * 53) % (w - 24)), 10 + ((k * 29) % (h - 20)), 1e6)));
      });
      const floor = 0.3 * (p.env.ground & 255) + 0.59 * ((p.env.ground >>> 8) & 255) + 0.11 * ((p.env.ground >>> 16) & 255);
      let [run, most] = [0, 0];
      for (const [, s] of got) { run = s < floor + 6 ? run + 1 : 0; most = Math.max(most, run); }
      const both = stars[0].filter((_, k) => { const l = stars.map((q) => q[k]), least = Math.min(...l), at = l.indexOf(least); return least < 0.35 && Math.max(...l.slice(at)) > least + 0.3; }).length;
      const M2 = p.L.of(M), MK = p.L.of('starfieldplus/nebula/makers.ts'), V = p.L.of('starfieldplus/nebula/volume.ts'), out = M2.newTold();
      const light = (much) => { const { sky } = p.it.making, v = V.finish(MK.makeNebula({ ...p.it.making, sky: [sky[0], sky[1], sky[2], sky[3], much], side: 40 })); V.finish(V.lightVolume(v, 0.5, () => false)); let s = 0; for (const eye of [[0.1, 0, 0.1], [0, 0.2, -0.3], [0, 0, 1.3]]) for (const d of ways(200)) { const off = Math.hypot(...eye); M2.look(v, [], ...eye, ...d, 0.5, out, 1, { near: M2.nearAt(off), inside: M2.insideAt(off), pixel: 1 / focal, to: Infinity }); for (let k = 0; k < out.n; k += 1) s += out.slab[k].glow + out.slab[k].lit * out.slab[k].dust; } return s; };
      const [none, some] = [light(0), light(1)];
      return [{ ok: got.length >= 4 && most <= 2, say: `in a dark cloud it is not plain black: of ${got.length} rolls in it ${most} on end are (2 allowed); its light ${got.map((q) => q[1].toFixed(0)).join(', ')}, the page's own ${floor.toFixed(0)}` }, { ok: both >= 8, say: `stars go out in it and come back: ${both} of 40 places of the screen (8 wanted)` }, { ok: none === 0 && some > 0, say: `and all its light is the galaxy's: without that ${none.toFixed(3)}, with it ${some.toFixed(1)}` }];
    },
    sliver: () => {
      // The page itself: the way in on which a cloud was a torn sliver (`nebula-body/film.cjs`), counted clock, a helper as slow as a laptop's.
      const run = spawnSync(process.execPath, [path.join(__dirname, 'nebula-body', 'film.cjs'), path.join(__dirname, 'shots', 'near'), 'name=check', 'on=1', 'pick=new', 'stars=in', 'stand=0.1', 'every=14', 'cell=10', 'lag=laptop', 'steady=1', 'which=1', 'cloud=284718271', 'edge=1', plant === 'sliver' ? 'met=' : 'met=near'], { encoding: 'utf8', maxBuffer: 1 << 28 });
      if (run.status !== 0) return [{ ok: false, say: `the page's own film: ${run.stderr.slice(0, 300)}` }];
      const bad = run.stdout.split('\n').filter((l) => /^EDGE film/.test(l) && Number(/up ([\d.]+)/.exec(l)[1]) > 0.2).length;
      return [{ ok: bad === 0, say: `no torn sliver on the way in: a cloud's picture made from over 60 degrees round is up in ${bad} of the film's looked-at pictures` }];
    },
  };
  parentPort.postMessage((JOBS[part] ?? (part.startsWith('way') ? JOBS.way : JOBS.cut))());
}
