// THIRST (Luke, 2026-12-23; docs/lanes/thirst/): bands of green across the slope where rain falls short. Files it reads and plants on: app/lib/backdrops/starfieldplus/terrain/grown/thirst.ts,
// grown/life.ts, biome.ts, planet.ts, tiles.ts. Off against the branch it was cut from, cell for cell: Temp/thirst/same.cjs. The 18 claims of who lives where with this on: THIRST=1.
//   AIMED   every plant's text is still in its file
//   OFF     both switches ship off; this one does nothing without GROWN.on
//   ACROSS  on real slopes of eight worlds where bands plainly show they lie within 25 degrees across the slope (the ground's fall as the trains read it, over one band's width) at 85% of the places
//   RAIN    less rain, less green, all the way; holes on the wet side, spots on the dry
//   EDGE    walked over a cube's edge the pattern turns quickly no oftener than in open ground
//   ROADS   the same place the same whatever was asked before it, to the bit
//   ONLY    only grass, bare ground and the in-between kinds of the two change places, and only where they live nearly as well as each other
//   HEIGHTS one land at every height: from orbit (tiles 3 deep) to the ground (10 deep) as much of the belt is green, within 6 in a hundred, and from one depth to the next no more than 12% of its places change by more than half
//   GROWS   in a fall from 2.2 radii to 1.003 in 4 s the bands take at least a third of a second to come out of the middle tone, evenly: never more than a tenth of the way in one picture
//   FLAT    ground too flat for bands is as it was
//   WATER   no band in a river's or a lake's own green, nor within a wave of a river, as it is drawn (thin brooks run through the bands)
//   CRUMBS  no more of the land in crumbs under four samples than without it (a thousandth of a percent of slack; the tiles laid together, so a crumb over a joint is seen)
//   STILL   a band stays where it is as one comes nearer: tiles 9 and 11 deep agree on the samples they share, but for one in a hundred at an edge
//   STEADY  a slow drag low over a belt, bands in sight: where no two colours meet no more than a tenth of a percent more of the ground changes a picture than without it (bands coming in far off),
//           where they meet no more than 15% more; in all no more than 55% more, as there are more lines. A fall onto the belt in 4 s: no more than a fifteenth more, the pattern's coming in and all
// Run: node Temp/check-thirst.cjs [--plants]     About half a minute.
const path = require('node:path'); const { spawn } = require('node:child_process');
const { load, fly, worldOf, text, TERRAIN } = require('./terrain-readable/lib.cjs'); const { grower, laid } = require('./who-lives-where/measure.cjs'); const { belts } = require('./thirst/map.cjs'); const { heights } = require('./thirst/heights.cjs');
const [T, LIFE] = ['grown/thirst.ts', 'grown/life.ts'];
const PLANTS = [
  { n: 1, red: 'OFF', what: 'on without the first switch', at: [['planet.ts', 'thirst: GROWN.on && GROWN.thirst.on,', 'thirst: true,']] },
  { n: 2, red: 'ACROSS', what: 'waves run any way', at: [[T, '    t[6] = part(4);', '    { const r = [part(5) - 0.5, part(6) - 0.5, part(7) - 0.5]; const o = r[0] * t[0] + r[1] * t[1] + r[2] * t[2]; let m = 0; for (let n = 0; n < 3; n += 1) { r[n] -= o * t[n]; m += r[n] * r[n]; } for (let n = 0; n < 3; n += 1) t[3 + n] = r[n] / Math.sqrt(m) / LONG; }\n    t[6] = part(4);'], [T, 'smooth(ONE_WAY, ONE_WAY_FULL, (', 'smooth(-2, -1, (']] },
  { n: 3, red: 'RAIN', what: 'rain turned round', at: [[LIFE, 'const q = better / BELT;', 'const q = (-6 * better) / BELT;']] },
  { n: 4, red: 'EDGE', what: "trains of one face only", at: [[T, '    if (d <= 0) continue;', '    const face = (a: number, b: number, c: number): number => { const [p, q, r] = [a, b, c].map(Math.abs); return p >= q && p >= r ? (a > 0 ? 0 : 1) : q >= r ? (b > 0 ? 2 : 3) : c > 0 ? 4 : 5; };\n    if (d <= 0 || face(near[n], near[n + 1], near[n + 2]) !== face(x, y, z)) continue;']] },
  { n: 5, red: 'ROADS', what: 'a train as it was asked for', at: [[T, 't[6] = part(4);', 't[6] = (ONES.size % 97) / 97;']] },
  { n: 6, red: 'HEIGHTS', what: 'a hard border from afar, then whole bands at once', at: [[T, '  if (WHOLE[1] === 0) {', '  if (WHOLE[1] === 0) {\n    WHOLE[0] = 0;\n    return 0;']] },
  { n: 13, red: 'GROWS', what: 'whole bands at once', at: [[T, 'return s <= 0 ? 0 : s >= 1 ? 1 : s;', 'return s <= 0.5 ? 0 : 1;']] },
  { n: 7, red: 'ONLY', what: 'the belt without an end', at: [[LIFE, 'if (Math.abs(better) < BELT) {', 'if (better < 9) {'], [LIFE, 'const MOST_OF_IT = 0.92;', 'const MOST_OF_IT = 3;'], [T, 'const EASY = 0.36;', 'const EASY = 99;']] },
  { n: 8, red: 'FLAT', what: 'any ground steep enough', at: [[T, 't[7] = smooth(STEEP_NONE, STEEP_FULL, s * RELIEF);', 't[7] = 1;']] },
  { n: 9, red: 'WATER', what: 'the pattern before the river', at: [[LIFE, 'const dry = WHOLE[0] > 0 ? (1 - smooth(0, 0.1, Math.max(at.stream, at.lake))) * smooth(BY_WATER, BY_WATER * 1.5, at.run()) : 0;', 'const dry = 1;']] },
  { n: 10, red: 'CRUMBS', what: 'waves a sample long', at: [[T, 'export const LONG = 0.0028;', 'export const LONG = 0.0006;'], [T, 'export const KNOWN = LONG / 2.5;', 'export const KNOWN = 0.0028 / 2.5;']] },
 { n: 12, red: 'STEADY', what: 'ragged to the last sample', at: [[T, 'return (one * skin * re) /', 'return (one * skin * re + 12 * one * ((Math.abs(x * 700001) % 1) - 0.5)) /']] },
  { n: 11, red: 'STILL', what: 'the waves go by how near one looks', at: [[T, 'const turns = dx', 'const turns = 300 * fp + dx']] },
];
const PLANT = Number(process.env.THIRST_PLANT ?? 0);
if (process.argv.includes('--plants')) (async () => {
  let bad = 0, next = 0;
  const one = (p) => new Promise((done) => { const c = spawn(process.execPath, [__filename], { env: { ...process.env, THIRST_PLANT: String(p.n), THIRST_ONLY: p.red } }); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', () => { const red = out.split('\n').find((l) => l.startsWith(`FAIL ${p.red}`)); if (red === undefined) bad += 1; console.log(`PLANT ${p.n} (${p.what}): ${red ? 'red as wanted' : 'NOT RED'}\n    ${(red ?? out.trim().split('\n').pop()).slice(0, 260)}`); done(); }); });
  await Promise.all([0, 1, 2, 3].map(async () => { while (next < PLANTS.length) await one(PLANTS[next++]); }));
  console.log(bad === 0 ? 'check-thirst --plants: every plant turned its claim red' : `${bad} plant(s) did not`); process.exit(bad === 0 ? 0 : 1);
})(); else {
  const only = process.env.THIRST_ONLY; let failed = 0; const wants = (...n) => only === undefined || n.includes(only);
  const claim = (name, ok, said) => { if (!wants(name) && ok) return; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${said}`); if (!ok) failed += 1; };
  for (const p of PLANTS) for (const [f, from] of p.at) if (!text(path.join(TERRAIN, f)).includes(from)) claim('AIMED', false, `plant ${p.n}: its text is gone from ${f}: ${from.slice(0, 60)}`);
  claim('AIMED', failed === 0, `${PLANTS.length} plants, each text in its file`);
  const plants = PLANTS.find((p) => p.n === PLANT)?.at ?? []; const fresh = () => load({ plants }); const L = fresh(); const B = L.T.BIOME; const { GROWN, KINDS, groundOf, smooth } = L.LIFE; const bandsAt = L.THIRST.bandsAt; /** A band is grass, and what lies between two of them bare ground, however strongly the picture shows it. */ const own = (k) => { const b = L.G_BELTS.find((r) => r[0] === k); return b === undefined || (b[4] !== 0 && b[4] !== 1) ? k : b[4] === 1 ? b[1] : b[2]; }; const FINE = 0.00015; const LONG = L.THIRST.LONG;
  if (wants('OFF')) { const ship = [GROWN.on, GROWN.thirst.on]; const a = worldOf(L, 'temperate', 0).w.thirst; GROWN.thirst.on = true; const b = worldOf(L, 'temperate', 0).w.thirst; claim('OFF', !ship[0] && !ship[1] && a === false && b === false, `ship ${ship.map((v) => (v ? 'ON' : 'off')).join(' and ')}; a world made with this one alone on: ${b ? 'has it' : 'as it was'}`); }
  GROWN.on = true; GROWN.thirst.on = true;
  const kept = new Map(); const world = (nth) => { if (!kept.has(nth)) kept.set(nth, worldOf(L, 'temperate', nth).w); return kept.get(nth); };
  const axes = (p) => { const l = Math.hypot(p[0], p[2]) || 1; const e = [p[2] / l, 0, -p[0] / l]; return [e, [p[1] * e[2], p[2] * e[0] - p[0] * e[2], -p[1] * e[0]]]; };
  const off = (p, e, n, a, b) => { const q = p.map((v, i) => v + e[i] * a + n[i] * b), l = Math.hypot(...q); return q.map((v) => v / l); };
  const pts = L.T.fibonacci(30000); const pt = (k) => [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]];
  if (wants('ACROSS')) {
    let good = 0, all = 0; const worlds = [0, 1, 2, 4, 9, 14, 16, 34]; const each = [];
    for (const nth of worlds) { const w = world(nth); let [g, a] = [0, 0]; for (let k = 0; k < 30000 && a < 40; k += 53) { const p = pt(k); if (L.T.sample(w, ...p, L.T.BIOME_FOOTPRINT, true) < 0.01) continue; const s = L.T.slopeOfOut(); if (s < 0.0028 || s > 0.02) continue; const [e, n] = axes(p); const up = [0, 0]; for (let j = -3; j <= 3; j += 1) for (let i = -3; i <= 3; i += 1) { L.T.sample(w, ...off(p, e, n, (i * LONG) / 3, (j * LONG) / 3), 0.012, true); up[0] += OUTof(L, e); up[1] += OUTof(L, n); } let xx = 0, yy = 0, xy = 0, most = 0; const d = LONG / 8;
      for (let j = -5; j <= 5; j += 1) for (let i = -5; i <= 5; i += 1) { const v = (x, y) => bandsAt(w, ...off(p, e, n, x * d, y * d), FINE); const u = v(i + 0.5, j) - v(i - 0.5, j), q = v(i, j + 0.5) - v(i, j - 0.5); xx += u * u; yy += q * q; xy += u * q; most = Math.max(most, Math.abs(v(i, j))); }
      if (most < 0.6) continue; let t = Math.abs(0.5 * Math.atan2(2 * xy, xx - yy) - Math.atan2(up[1], up[0])) % Math.PI; t = Math.min(t, Math.PI - t); a += 1; if (t < 0.4363) g += 1; } good += g; all += a; each.push(`${((100 * g) / a).toFixed(0)}`); }
    claim('ACROSS', all > 200 && good / all >= 0.85, `${((100 * good) / all).toFixed(0)}% of ${all} places with bands within 25 degrees (by world ${each.join(' ')})`);
  }
  if (wants('RAIN')) {
    // Real slopes, one rain over each square at a time.
    const N = 72, d = LONG / 12, w = world(16); const DRY = { stream: 0, lake: 0, sea: 0, up: 1, run: () => 1, fp: FINE }; const rows = [0, 1, 2, 3, 4].map(() => ({ green: 0, holes: 0, spots: 0 })); let squares = 0;
    // (The rains at which grass lives so much better, or worse, than bare ground, by the law's own needs.)
    const need = (v, n) => (v <= n[0] || v >= n[3] ? 0 : smooth(n[0], n[1], v) * (1 - smooth(n[2], n[3], v))); const better = (rain) => { const ss = (0.003 * 2.35e-4) / 0.0012; const q = groundOf(rain * 1.25, ss, DRY); const v = (k) => need(12, KINDS[k].heat) * need(q.wet, KINDS[k].wet) * need(q.soil, KINDS[k].soil) * (1 - smooth(KINDS[k].steep * 0.75, KINDS[k].steep * 1.25, ss)) * (0.55 + 0.45 * KINDS[k].height); const [g, b] = [v(2), Math.max(0.16, v(0))]; return (g - b) / (g + b); };
    const rains = [0.3, 0.15, 0, -0.15, -0.3].map((want) => { let [a, b] = [0.12, 0.3]; for (let k = 0; k < 40; k += 1) { const m = (a + b) / 2; if (better(m) < want) a = m; else b = m; } return a; });
    for (let k = 0; k < 30000 && squares < 8; k += 13) { const p = pt(k); if (L.T.sample(w, ...p, 0.004, true) < 0.01) continue; const s = L.T.slopeOfOut(); if (s < 0.003 || s > 0.012) continue; const [e, n] = axes(p); if (Math.min(...[[-3, -3], [3, -3], [-3, 3], [3, 3], [0, 0]].map(([a, b]) => { let m = 0; for (let i = 0; i < 6; i += 1) m = Math.max(m, Math.abs(bandsAt(w, ...off(p, e, n, (a + i / 6) * LONG * 0.9, (b + i / 9) * LONG * 0.9), FINE))); return m; })) < 0.45) continue; squares += 1;
      rains.forEach((rain, r) => { const g = new Uint8Array(N * N); for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const kind = L.LIFE.lives(w, ...off(p, e, n, (x - N / 2) * d, (y - N / 2) * d), 12, rain, 0.003 * 3, DRY, bandsAt); g[y * N + x] = kind === 'GRASS' || kind.endsWith('GREEN') ? 1 : 0; } for (const v of g) rows[r].green += v;
        const seen = new Uint8Array(N * N); for (let i = 0; i < N * N; i += 1) { if (seen[i]) continue; const l = [i]; seen[i] = 1; let rim = false; for (let a = 0; a < l.length; a += 1) { const x = l[a] % N, y = (l[a] / N) | 0; if (x === 0 || y === 0 || x === N - 1 || y === N - 1) { rim = true; } for (const [q, ok] of [[l[a] - 1, x > 0], [l[a] + 1, x < N - 1], [l[a] - N, y > 0], [l[a] + N, y < N - 1]]) if (ok && !seen[q] && g[q] === g[i]) { seen[q] = 1; l.push(q); } } if (!rim) rows[r][g[i] ? 'spots' : 'holes'] += 1; } }); }
    claim('RAIN', squares === 8 && rows.every((v, k) => k === 0 || v.green < rows[k - 1].green) && rows[0].holes > 2 * rows[0].spots && rows[4].spots > 2 * rows[4].holes, `${squares} squares, much rain to little: ${rows.map((v) => `${((100 * v.green) / (squares * N * N)).toFixed(0)}% green ${v.holes} holes ${v.spots} spots`).join(' | ')}`);
  }
  if (wants('EDGE')) {
    const V = new Float64Array(3); const walk = (a0) => { let [turns, steps] = [0, 0]; for (const nth of [0, 2, 4, 16]) { const w = world(nth); for (let f = 0; f < 6; f += 1) for (let b = -0.95; b < 0.96; b += 0.05) { L.TL.facePoint(f, a0, b, V); if (L.T.sample(w, V[0], V[1], V[2], 0.004, true) < 0.01 || L.T.slopeOfOut() < 0.0025) continue; let was = null; for (let i = -200; i < 200; i += 1) { L.TL.facePoint(f, a0 + i * 0.00003, b, V); const v = bandsAt(w, V[0], V[1], V[2], FINE); if (was !== null && Math.abs(v - was) > 0.12) turns += 1; was = v; steps += 1; } } } return [turns, steps]; };
    const [e, es] = walk(1), [o, os] = walk(0.8); claim('EDGE', es > 20000 && e <= o + 1, `${e} quick turns in ${es} steps over a cube's edge, ${o} in ${os} in open ground`);
  }
  if (wants('ROADS')) {
    const at = []; for (let k = 0; k < 30000 && at.length < 500; k += 7) { const p = pt(k); if (L.T.sample(world(16), ...p, 0.004, false) > 0) at.push(p); }
    const M = fresh(); M.LIFE.GROWN.on = true; M.LIFE.GROWN.thirst.on = true; const w2 = worldOf(M, 'temperate', 16).w; const a = at.map((p) => bandsAt(world(16), ...p, FINE)); const b = [...at].reverse().map((p) => M.THIRST.bandsAt(w2, ...p, FINE)).reverse(); const some = a.filter((v) => Math.abs(v) > 0.01).length; const other = a.filter((v, i) => v !== b[i]).length; claim('ROADS', some > 100 && other === 0, `${at.length} places asked forwards and backwards, ${some} with a pattern, ${other} not the same`);
  }
  if (wants('ONLY', 'FLAT', 'WATER', 'CRUMBS')) {
    const need = (x, n) => (x <= n[0] || x >= n[3] ? 0 : smooth(n[0], n[1], x) * (1 - smooth(n[2], n[3], x))); const worth = (k, heat, wet, soil, s) => { const K = KINDS[k]; return need(heat, K.heat) * need(wet, K.wet) * need(soil, K.soil) * (1 - smooth(K.steep * 0.75, K.steep * 1.25, s)) * (0.55 + 0.45 * K.height); };
    const FOUR = new Set([B.GRASS, B.SAVANNA, B.HOT_DESERT, B.COLD_DESERT]); let [wrong, far, deep, flat, wet, flats, wets] = [0, 0, 0, 0, 0, 0, 0]; const bad = { on: 0, off: 0, land: 0 }; const V = new Float64Array(3); const RO = L.T.makeRiverOut();
    // (A river within a wave, as `riverAt` draws it from low down and not by the law's own measure of the way: asked at eight places round, most of a wave off.)
    const drawn = (net, v) => { const p = [...v], [e, n] = axes(p); for (let k = 0; k < 8; k += 1) { L.T.riverAt(net, ...off(p, e, n, Math.cos((k * Math.PI) / 4) * LONG * 0.8, Math.sin((k * Math.PI) / 4) * LONG * 0.8), 0.00025, RO); if (RO.river > 0.5 && RO.flow >= L.T.RIVER_SHOW) return true; } L.T.riverAt(net, ...p, 0.00025, RO); return RO.river > 0.5 && RO.flow >= L.T.RIVER_SHOW; };
    for (const nth of [2, 4, 9, 16]) { const w = world(nth), before = { ...w, thirst: false }; const net = L.T.makeRivers(w); L.T.bakeRiversSome(net, Infinity); const [on, was] = [grower(L, w, net), grower(L, before, net)];
      for (const p of [...belts(L, before, { many: 4 }), ...belts(L, before, { many: 3, least: 0, most: 0.0008 })]) { L.TL.faceOf(...p); const [f, a, b] = L.TL.FA; const lv = 9, i0 = Math.max(0, Math.min(504, Math.floor((a + 1) * 256) - 4)), j0 = Math.max(0, Math.min(504, Math.floor((b + 1) * 256) - 4)); for (const [g, k] of [[on, 'on'], [was, 'off']]) { const c = laid(L, g, f, lv, i0, j0, 8, 4); bad[k] += c.bad; if (k === 'on') bad.land += c.land; }
        for (let j = 0; j < 8; j += 1) for (let i = 0; i < 8; i += 1) { const [x, y] = [on, was].map((g) => g.tile(f, lv, i0 + i, j0 + j)); for (let s = 0; s < 289; s += 1) { const slope = x.biomeSlope[s]; const [xk, yk] = [own(x.biome[s]), own(y.biome[s])]; const other = xk !== yk; if (slope < 0.0008 * 3 && FOUR.has(yk)) { flats += 1; } if (!other && !FOUR.has(yk)) continue; L.TL.facePoint(f, x.a0 + ((s % 17) / 16) * x.side, x.b0 + (((s / 17) | 0) / 16) * x.side, V); const h = L.T.sample(w, V[0], V[1], V[2], 0.0005, false); const at = L.WATER.waterAt(w, net, V[0], V[1], V[2], h, 0.0005); const watered = at !== null && (Math.max(at.stream, at.lake) > 0.12 || drawn(net, V)); if (watered) wets += 1; if (!other) continue; deep += 1; if (!FOUR.has(xk) || !FOUR.has(yk)) wrong += 1; if (slope < 0.0008 * 3) flat += 1; if (watered) wet += 1;
          L.T.climateAt(w, V[0], V[1], V[2], x.height[s]); const ss = (slope * 2.35e-4) / 0.0012 / 3; const q = groundOf(L.T.CLIMATE[1] * 1.25, ss, at ?? { stream: 0, lake: 0, sea: 0, up: 1, run: () => 1, fp: 1 }); const [G, C] = [worth(2, L.T.CLIMATE[0], q.wet, q.soil, ss), Math.max(0.16, worth(0, L.T.CLIMATE[0], q.wet, q.soil, ss))]; if (Math.abs(G - C) / (G + C) > 0.7 + 0.02) far += 1; } } } }
    claim('ONLY', deep > 5000 && wrong < deep * 0.001 && far < deep * 0.005, `9 deep ${deep} samples changed, ${wrong} of them not between grass and bare ground (crumbs swept), ${far} where one lives far better than the other`);
    claim('FLAT', flats > 2000 && flat < flats * 0.02, `${flat} of ${flats} samples of flat ground changed`);
    claim('WATER', wets > 1000 && wet < wets * 0.002, `${wet} of ${wets} samples in a river's or lake's green, or within a wave of a river as drawn, changed`);
    const [a, b] = [(100 * bad.on) / bad.land, (100 * bad.off) / bad.land]; claim('CRUMBS', bad.land > 50000 && a <= b + 0.001, `${a.toFixed(3)}% of the land in crumbs, ${b.toFixed(3)}% without it`);
  }
  if (wants('STILL')) {
    const miss = [0, 0]; let n = 0; for (const nth of [2, 16]) { const w = world(nth), before = { ...w, thirst: false }; const net = L.T.makeRivers(w); L.T.bakeRiversSome(net, Infinity); const g = [grower(L, before, net), grower(L, w, net)]; const FOUR = new Set([B.GRASS, B.SAVANNA, B.HOT_DESERT, B.COLD_DESERT]);
      for (const p of belts(L, before, { many: 6 })) { L.TL.faceOf(...p); const [f, a, b] = L.TL.FA; const i = Math.floor((a + 1) * 256), j = Math.floor((b + 1) * 256); for (let y = 0; y < 64; y += 4) for (let x = 0; x < 64; x += 4) { const kinds = g.map((q) => { const t = q.tile(f, 9, i, j).biome[(y / 4) * 17 + x / 4]; const u = q.tile(f, 11, i * 4 + (x >> 4), j * 4 + (y >> 4)).biome[(y & 15) * 17 + (x & 15)]; return [own(t), own(u)]; }); if (!kinds.flat().every((k) => FOUR.has(k))) continue; n += 1; kinds.forEach(([t, u], k) => { if (t !== u) miss[k] += 1; }); } } }
    claim('STILL', n > 1200 && miss[1] <= miss[0] + n * 0.01, `of ${n} samples in belts that tiles 9 and 11 deep share ${miss[1]} are another kind (${miss[0]} without the pattern)`);
  }
  if (wants('HEIGHTS')) {
    const h = heights(L, [2, 4, 16, 28, 3, 5, 7, 12]); const [least, most] = [Math.min(...h.share), Math.max(...h.share)]; const jump = Math.max(...h.jump);
    claim('HEIGHTS', h.n > 900 && most - least <= 0.06 && jump <= 0.12, `green in the belt, tiles 3 to 10 deep: ${h.share.map((v) => (100 * v).toFixed(0)).join(', ')}% of ${h.n} places; changing by more than half from one to the next at most ${(100 * jump).toFixed(1)}%`);
  }
  if (wants('GROWS')) {
    // How plainly the bands stand at twelve places ahead, by the ground a cell covers from where the camera really is in each picture; and that it is the depth really drawn, wherever ground is in sight.
    L.FIN.READ.on = true; const over = { g: [0.3101, -0.3757, 0.8733], t: [0.7592, 0.6494, 0.044] }; 
    const APART = Number(text(path.join(TERRAIN, 'globe.ts')).match(/const READ_APART = ([\d.]+);/)[1]); const FOCAL = 0.55 * 600;
    const depth = (C, p) => { const d = p.map((v, i) => v - C[i]), dist = Math.hypot(...d), facing = -(d[0] * p[0] + d[1] * p[1] + d[2] * p[2]) / dist; L.TL.faceOf(...p); const lx = 2 / 16 / (Math.sqrt(1 + L.TL.FA[1] ** 2 + L.TL.FA[2] ** 2) * APART * (dist / (FOCAL * Math.sqrt(Math.max(0.12, facing))))); return Math.max(0, Math.floor(Math.log2(lx))); }; const strong = (C, p) => { const d = p.map((v, i) => v - C[i]), dist = Math.hypot(...d), facing = -(d[0] * p[0] + d[1] * p[1] + d[2] * p[2]) / dist; return L.THIRST.strongAt(dist / (FOCAL * Math.sqrt(Math.max(0.12, facing)))); };
    const spots = Array.from({ length: 12 }, (_, k) => { const p = over.g.map((v, i) => v + over.t[i] * 0.001 * (k + 1)), l = Math.hypot(...p); return p.map((v) => v / l); }); const seen = spots.map(() => []); let [right, asked] = [0, 0];
    fly(L, { kind: 'temperate', nth: 28, over, W: 600, H: 240, path: 'down', away: 1.003, frames: 240, steer: (cam, n) => { cam.lhAim = Math.log(1.2) + (Math.log(0.003) - Math.log(1.2)) * Math.min(1, n / 239); } }, (f) => { const { sTile, sHit, sQx, sQy, sQz, CE, PROBE_AT: at } = f.probe; const C = [CE[0], CE[1], CE[2]]; spots.forEach((p, k) => seen[k].push(strong(C, p)));
      if (f.n % 20 === 0) for (let s = 0; s < at.GW * 60; s += 7) if (sHit[s] === 1 && sTile[s] !== null && Math.hypot(sQx[s], sQy[s], sQz[s]) > 0.5) { const q = [sQx[s], sQy[s], sQz[s]], l = Math.hypot(...q); asked += 1; if (Math.abs(depth(C, q.map((v) => v / l)) - sTile[s].level) <= 1) right += 1; } });
    const took = seen.map((l) => l.findIndex((v) => v === 1) - l.findIndex((v) => v > 0)), step = Math.max(...seen.map((l) => Math.max(...l.slice(1).map((v, k) => v - l[k])))); const whole = seen.every((l) => l.includes(1) && l[0] === 0);
    claim('GROWS', whole && asked > 5000 && right > asked * 0.9 && Math.min(...took) >= 20 && step <= 0.1, `in a fall of 4 s the bands of twelve places take ${(Math.min(...took) / 60).toFixed(2)} to ${(Math.max(...took) / 60).toFixed(2)} s from the first streak to whole, at most ${(100 * step).toFixed(0)}% of the way in one picture (the depth asked is the one drawn at ${((100 * right) / asked).toFixed(0)}% of ${asked} samples)`);
  }
  if (wants('STEADY')) {
    const { measure } = require('./terrain-readable/flicker.cjs'); const { edges } = require('./thirst/edges.cjs'); L.FIN.READ.on = true; const over = { g: [0.3106, -0.376, 0.873], t: [0.7592, 0.6494, 0.044] }; const base = { kind: 'temperate', nth: 28, over, W: 600, H: 240, away: 1.012 }; const f = (v) => v.toFixed(2);
    const [was, now] = [false, true].map((on) => { GROWN.thirst.on = on; return edges(L, { ...base, path: 'drag', frames: 30, skip: 40 }); }); const [fallWas, fallNow] = PLANT ? [{ change: 0 }, { change: 0 }] : [false, true].map((on) => { GROWN.thirst.on = on; return measure(L, { ...base, path: 'down', frames: 240 }); });
    const ok = now.cells > 200000 && now.edge > was.edge * 1.1 && now.off <= was.off + 0.1 && now.onEdge <= was.onEdge * 1.15 && now.all <= was.all * 1.55 && fallNow.change <= fallWas.change * 1.067; const said = [`drag, of the ground a picture ${f(now.all)}% (${f(was.all)}% without): where no colours meet ${f(now.off)}% (${f(was.off)}%), where they meet ${f(now.onEdge)}% (${f(was.onEdge)}%), which is ${f(now.edge)}% of it (${f(was.edge)}%)`, `fall ${fallNow.change}% (${fallWas.change}%)`]; GROWN.thirst.on = true;
    claim('STEADY', ok, said.join('; '));
  }
  console.log(failed === 0 ? 'check-thirst: all claims held' : `${failed} claim(s) failed`); process.exit(failed === 0 ? 0 : 1);
}
function OUTof(L, axis) { return L.PLANET.OUT[1] * axis[0] + L.PLANET.OUT[2] * axis[1] + L.PLANET.OUT[3] * axis[2]; }
