// SECOND SUNS 5: the sea at dusk (docs/lanes/second-suns/BRIEF-5.md, 2026-12-23: "those visual artifacts detract from the gains"). Files it reads and plants on (named in full so checks:changed
// picks it up): app/lib/backdrops/starfieldplus/terrain/seaglass.ts, nightlight.ts, globe.ts. The bench is Temp/terrain-readable/lib.cjs.
//   AIMED   every plant's target text is still in its file
//   MIRROR  a wave's cell is never darker than the darkest of the sky it can mirror
//   STEP    away from the suns' paths two neighbouring cells of open sea hardly differ, by dusk and by night
//   SOFT    from the horizon down the sea darkens evenly: no row of it is a step under the row above, no column beside its neighbour
//   MOVES   over a second some of its cells change, and not most of them; from one picture to the next hardly any; with the air's clock stopped none
//   FAR     toward the horizon it is even; near by there are waves
//   PATH    under each low sun a broken path of light, and nowhere else
//   DAY     by day land and sea are the same to the bit as before this lane (163c7a95) with no glow in its air, and the sky, no sun being in view, but for a hair (SECOND SUNS 7: until then the day's glow lay over all of it, and noon was lilac)
//   COLOUR  in failing light the woods lose their colour as the sand does, and stay darker than it
//   LAND    by night the land is no brighter than the water that mirrors the brighter part of the sky
// Run: npm run checks -- --names check-terrain-dusk-sea.cjs   (or: node Temp/check-terrain-dusk-sea.cjs; --plants runs every plant, four at a time)
const path = require('node:path');
const { spawn } = require('node:child_process');
const { load, fly, worldOf, TERRAIN, text } = require('./terrain-readable/lib.cjs');

const [S, N, G] = ['seaglass.ts', 'nightlight.ts', 'globe.ts'];
/** The sea as it was: what "old" means. */
const OLD = '163c7a95';
const PLANTS = [
  { n: 1, red: 'MIRROR', what: 'waves darker than any sky', at: [[G, '? 0.5 + 0.5 * leanAt(', '? 0.5 + 1.6 * leanAt(']] },
  { n: 2, red: 'STEP', what: 'a wave leans five times as far', at: [[S, 'export const LEAN = 0.05;', 'export const LEAN = 0.25;'], [S, 'const STEP = 1.075;', 'const STEP = 1.2;']] },
  { n: 3, red: 'SOFT', what: 'its light in a few flat bands', at: [[S, 'const STEP = 1.075;', 'const STEP = 1.6;'], [S, '+ (d + 0.5) / 16)', '+ 0.5)']] },
  { n: 4, red: 'MOVES', what: 'waves that stand', at: [[S, 'const WAVE_PACE = 1.3;', 'const WAVE_PACE = 0;']] },
  { n: 5, red: 'MOVES', what: 'waves that race', at: [[S, 'const WAVE_PACE = 1.3;', 'const WAVE_PACE = 400;']] },
  { n: 6, red: 'MOVES', what: 'waves that go on while the air stands', at: [[G, 'const waveTime = (now.airClock ?? now.clock) % 65536;', 'const waveTime = now.clock % 65536;']] },
  { n: 7, red: 'FAR', what: 'single waves out to the horizon', at: [[S, 'const t = (cells - 3) / 9;', 'const t = 1;']] },
  { n: 8, red: 'FAR', what: 'no waves at all', at: [[S, 'const t = (cells - 3) / 9;', 'const t = 0;']] },
  { n: 9, red: 'PATH', what: 'no path under the second sun', at: [[G, 'for (const o of airSuns) {\n      const high', 'for (const o of airSuns.slice(0, 1)) {\n      const high']] },
  { n: 10, red: 'DAY', what: 'the dusk begun by day', at: [[N, 'export const DUSK_FROM = 0.3;', 'export const DUSK_FROM = 0.7;'], [N, 'smooth((0.3 - mu) / 0.32)', 'smooth((0.7 - mu) / 0.72)']] },
  { n: 11, red: 'COLOUR', what: 'woods that stay green', at: [[N, '0.9 * (1 - smooth(light / 0.8))', '0 * light']] },
  { n: 12, red: 'LAND', what: 'starlight as strong as dusk', at: [[N, 'const STARLIGHT = [0.1, 0.115, 0.145];', 'const STARLIGHT = [0.4, 0.46, 0.58];']] },
];
const PLANT = Number(process.env.SEA_PLANT ?? 0);

if (process.argv.includes('--plants')) {
  (async () => {
    let [bad, next] = [0, 0];
    const one = (p) => new Promise((done) => {
      const c = spawn(process.execPath, [__filename], { env: { ...process.env, SEA_PLANT: String(p.n), SEA_ONLY: p.red } });
      let out = '';
      c.stdout.on('data', (d) => (out += d));
      c.stderr.on('data', (d) => (out += d));
      c.on('close', () => {
        const red = out.split('\n').filter((l) => l.startsWith(`FAIL ${p.red}`));
        if (red.length === 0) bad += 1;
        console.log(`PLANT ${p.n} (${p.what}): ${red.length > 0 ? 'red as wanted' : 'NOT RED'}\n    ${(red[0] ?? out.trim().split('\n').slice(-2).join(' / ')).slice(0, 300)}`);
        done();
      });
    });
    await Promise.all(Array.from({ length: 4 }, async () => { while (next < PLANTS.length) await one(PLANTS[next++]); }));
    console.log(bad === 0 ? 'check-terrain-dusk-sea --plants: every plant turned its claim red' : `${bad} plant(s) did not`);
    process.exit(bad === 0 ? 0 : 1);
  })();
} else {
  const only = process.env.SEA_ONLY;
  let failed = 0;
  const claim = (name, ok, said) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${said}`); if (!ok) failed += 1; };
  const wants = (name) => only === undefined || only === name;
  for (const p of PLANTS) for (const [file, from] of p.at) if (!text(path.join(TERRAIN, file)).includes(from)) claim('AIMED', false, `plant ${p.n}: its text is gone from ${file}: ${from.slice(0, 60)}`);
  if (failed === 0) claim('AIMED', true, `${PLANTS.length} plants, each text in its file`);

  // (The sky as it is drawn toward any way, handed out for MIRROR: added in memory only.)
  const L = load({ plants: [[G, '  const levelL = Math.hypot(', '  globalThis.SKY_TOWARD = skyToward;\n  const levelL = Math.hypot('], ...(PLANTS.find((p) => p.n === PLANT)?.at ?? [])] });
  let was = null;
  const before = () => (was ??= load({ rev: OLD }));
  // (THE LANDS TOGETHER, 2026-12-24: a low sun shows the land's shape more, on purpose, from 38 degrees down. DAY asks of everything else, with that one law taken out: `toneNear` in globe.ts.)
  let plain = null;
  const LOW_SUN = [[G, 'tv += (toneNear(level, toneBy(level, 0.55 + (broad > 0 ? broad * day : 0) * 3.9) + adds) - tv) * evens;', 'tv += (toneBy(level, tv) - tv) * evens; void adds;'], [G, '        if (evens > 0) tv += (toneNear(level, tv) - tv) * evens;\n', '']];
  const asBefore = () => (plain ??= load({ plants: [...LOW_SUN, ...(PLANTS.find((p) => p.n === PLANT)?.at ?? [])] }));
  let bare = null;
  const glowless = () => (bare ??= load({ rev: OLD, plants: [[G, 'airFrame({ suns: airSuns', 'airFrame({ suns: []']] }));
  // (Two suns' day is this tree's own since 2026-12-25, their light added: it is asked against itself with no glow.)
  let own = null;
  const ownGlowless = () => (own ??= load({ plants: [[G, 'airFrame({ suns: airSuns', 'airFrame({ suns: []']] }));
  const WHITE = L.E.pixel(255, 250, 240);
  const RED = L.E.pixel(255, 120, 60);
  const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
  const mean = (list) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
  const [W, H] = [480, 270];
  /** A place over open sea, by the world's own heights: none but deep water for a long way ahead. */
  const w = worldOf(L, 'ocean', 0).w;
  const pts = L.T.fibonacci(3000);
  let over = null;
  for (let n = 0; n < 3000 && over === null; n += 1) {
    const g = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
    if (Math.abs(g[1]) > 0.5) continue;
    const l = Math.hypot(g[0], g[2]);
    const t = [g[2] / l, 0, -g[0] / l];
    const r = [g[1] * t[2] - g[2] * t[1], g[2] * t[0] - g[0] * t[2], g[0] * t[1] - g[1] * t[0]];
    const deep = (d, s) => { const q = g.map((v, i) => v + t[i] * d + r[i] * s); const m = Math.hypot(...q); return L.T.sample(w, ...q.map((v) => v / m), 0.01, false); };
    if ([0, 0.03, 0.06, 0.1, 0.15].every((d) => [-0.09, -0.04, 0, 0.04, 0.09].every((s) => deep(d, s) < -0.09))) over = { g, t };
  }
  if (over === null) throw new Error('no open sea found');
  const way = ({ g, t, right }, [high, round]) => {
    const [c, s] = [Math.cos((round * Math.PI) / 180), Math.sin((round * Math.PI) / 180)];
    return g.map((v, i) => v * high + (t[i] * c + right[i] * s) * Math.sqrt(1 - high * high));
  };
  /** Pictures of that sea with its sun at `first` ([height, round]) and a second, `frames` of them, the air's clock by `airs`. */
  const sea = (from, first, { second = null, frames = 1, airs = () => 500, kind = 'ocean', place = over, clouds = false, every = 1, user = 0, away = 1.006 } = {}) => {
    const out = [];
    const deep = from.T.SKYCOVER.depth;
    from.T.SKYCOVER.depth = 0.85;
    fly(from, { kind, path: 'still', away, frames, W, H, clouds, every, user, sunInk: WHITE, ...(place === null ? {} : { over: place }), airs, suns: (n, q) => {
      const o = second === null ? null : way(q, second);
      return { first: way(q, first), ...(o === null ? {} : { second: { x: o[0], y: o[1], z: o[2], lit1: 1, lit2: 0.6, ink: RED } }) };
    } }, (f) => {
      const { GW, SN } = f.probe.PROBE_AT;
      const kindOf = new Uint8Array(W * H).fill(255);
      for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
        const s = Math.floor(y / SN) * GW + Math.floor(x / SN);
        const b = f.probe.sBiome[s];
        if (b !== 255 && [s, s + 1, s + GW, s + GW + 1].every((k) => f.probe.sHit[k] === 1 && f.probe.sBiome[k] === b)) kindOf[y * W + x] = b % 27;
      }
      out.push({ px: f.px.slice(), kind: kindOf, f });
    });
    from.T.SKYCOVER.depth = deep;
    return out;
  };
  const isSea = (k) => k < 3;
  const [DUSK, NIGHT, BESIDE] = [[-0.03, 0], [-0.3, 0], [-0.03, 90]];
  /** The largest step of light between two cells side by side, both open sea. */
  const steps = (p, most = 256) => {
    const all = [];
    for (let y = 0; y < H - 1; y += 1) for (let x = 0; x < W - 1; x += 1) {
      const i = y * W + x;
      if (!isSea(p.kind[i])) continue;
      for (const j of [i + 1, i + W]) if (isSea(p.kind[j])) all.push(Math.min(most, Math.abs(lum(p.px[i]) - lum(p.px[j]))));
    }
    return all.sort((a, b) => a - b);
  };

  if (wants('MIRROR')) {
    const said = []; let ok = true;
    for (const at of [DUSK, NIGHT]) {
      const [p] = sea(L, at);
      const { CE, M, PROBE_AT, sQx, sQy, sQz } = p.f.probe;
      const { GW, SN, k: camK, cx, cy, r } = PROBE_AT;
      const lean = L.Glass.LEAN * 2;
      let [n, under, worst] = [0, 0, 9];
      for (let gy = 1; gy < Math.floor(H / SN) - 1; gy += 1) for (let gx = 1; gx < GW - 2; gx += 1) {
        const s = gy * GW + gx;
        if (!isSea(p.kind[gy * SN * W + gx * SN])) continue;
        let least = 1e9;
        // (By each corner of its block: near a low sun the sky changes from one to the next.)
        for (const s1 of [s, s + 1, s + GW, s + GW + 1]) {
        const [ux, vy] = [((gx + (s1 === s + 1 || s1 === s + GW + 1 ? 1 : 0)) * SN + 0.5 - cx) / r, ((gy + (s1 >= s + GW ? 1 : 0)) * SN + 0.5 - cy) / r];
        const d = [0, 1, 2].map((i) => CE[9 + i] + (ux * CE[3 + i] + vy * CE[6 + i]) * camK);
        const dl = Math.hypot(...d);
        const q = [sQx[s1], sQy[s1], sQz[s1]];
        const h = [0, 1, 2].map((i) => M[i] * q[0] + M[3 + i] * q[1] + M[6 + i] * q[2]);
        const down = d.reduce((a, v, i) => a + (v / dl) * h[i], 0);
        const to = d.map((v, i) => v / dl - 2 * down * h[i]);
        // (Far off the air before it is the horizon's: that is a sky it shows too.)
        const along = to.map((v, i) => v - CE[i] * (to.reduce((a, x, m) => a + x * CE[m], 0) / (CE[0] ** 2 + CE[1] ** 2 + CE[2] ** 2) + 0.12));
        const al = Math.hypot(...along);
        least = Math.min(least, lum(globalThis.SKY_TOWARD(along[0] / al, along[1] / al, along[2] / al)));
        for (let k = -4; k <= 4; k += 1) { const t = to.map((v, i) => v + h[i] * (k / 4) * lean); const m = Math.hypot(...t); least = Math.min(least, lum(globalThis.SKY_TOWARD(t[0] / m, t[1] / m, t[2] / m))); }
        }
        // (Its block's every cell; a dither step under it is the sky's own.)
        for (let y = 0; y < SN; y += 1) for (let x = 0; x < SN; x += 1) {
          const c = lum(p.px[(gy * SN + y) * W + gx * SN + x]);
          n += 1;
          if (c < least * 0.88 - 2) under += 1;
          worst = Math.min(worst, (c + 2) / (least + 2));
        }
      }
      ok &&= n > 20000 && under === 0;
      said.push(`${under} of ${n} cells under the darkest sky they could show, the least ${worst.toFixed(2)} of it`);
    }
    claim('MIRROR', ok, `by dusk ${said[0]}; by night ${said[1]}`);
  }
  if (wants('STEP')) {
    const said = []; let ok = true;
    for (const [name, at, limit] of [['by dusk', BESIDE, 24], ['by night', NIGHT, 4.5]]) {
      const [now, then] = [steps(sea(L, at)[0]), steps(sea(before(), at)[0])];
      ok &&= now.length > 40000 && now.at(-1) < limit && then.at(-1) > limit;
      said.push(`${name} ${now.at(-1).toFixed(1)} of 255 (limit ${limit}; old ${then.at(-1).toFixed(1)}), one in a hundred over ${now[Math.floor(now.length * 0.99)].toFixed(1)} (old ${then[Math.floor(then.length * 0.99)].toFixed(1)})`);
    }
    claim('STEP', ok, `the largest step between two cells of open sea: ${said.join('; ')}`);
  }
  if (wants('SOFT')) {
    const lines = (p) => {
      // (Blocks of 4 by 4: the dither's own mean.)
      const at = (y, x) => { let [sum, n] = [0, 0]; for (let b = 0; b < 4; b += 1) for (let a = 0; a < 4; a += 1) { const i = (y + b) * W + x + a; if (isSea(p.kind[i])) { sum += lum(p.px[i]); n += 1; } } return n === 16 ? sum / 16 : null; };
      const rows = []; const cols = [];
      for (let y = 0; y < H - 4; y += 4) { const v = []; for (let x = 0; x < W; x += 4) { const c = at(y, x); if (c !== null) v.push(c); } if (v.length > 100) rows.push(mean(v)); }
      for (let x = 0; x < W; x += 4) { const v = []; for (let y = 140; y < H - 4; y += 4) { const c = at(y, x); if (c !== null) v.push(c); } if (v.length > 25) cols.push(mean(v)); }
      const most = (v) => Math.max(...v.slice(1).map((c, i) => Math.abs(c - v[i]) / (4 + Math.min(c, v[i]))));
      return [most(rows), most(cols), rows.length];
    };
    const said = []; let ok = true;
    for (const [name, at] of [['after sunset', [-0.16, 0]], ['by night', NIGHT]]) {
      const [now, then] = [lines(sea(L, at)[0]), lines(sea(before(), at)[0])];
      ok &&= now[2] > 25 && now[0] < 0.12 && now[1] < 0.06;
      said.push(`${name} ${(100 * now[0]).toFixed(0)}% from row to row, ${(100 * now[1]).toFixed(0)}% from column to column (old ${(100 * then[0]).toFixed(0)} and ${(100 * then[1]).toFixed(0)})`);
    }
    claim('SOFT', ok, `the most its light changes, four cells on: ${said.join('; ')} (limits 12 and 6)`);
  }
  if (wants('MOVES')) {
    const share = (a, b, by) => { let [n, k] = [0, 0]; a.px.forEach((c, i) => { if (!isSea(a.kind[i]) || !isSea(b.kind[i])) return; n += 1; if (Math.abs(lum(c) - lum(b.px[i])) > by) k += 1; }); return k / n; };
    const run = sea(L, DUSK, { frames: 62, airs: (n) => 500 + n / 60 });
    const [second, next] = [share(run[0], run[60], 3), mean(run.slice(1, 40).map((p, i) => share(p, run[i], 3)))];
    const old = sea(before(), DUSK, { frames: 62, airs: (n) => 500 + n / 60 });
    const paused = sea(L, DUSK, { frames: 62, airs: () => 500 });
    const still = paused.slice(1).reduce((m, p) => Math.max(m, share(paused[0], p, 0)), 0);
    claim('MOVES', second > 0.03 && second < 0.5 && next < 0.05 && still === 0, `${(100 * second).toFixed(0)}% of its cells change by more than 3 of 255 in a second (from 3 to 50; old ${(100 * share(old[0], old[60], 3)).toFixed(1)}), ${(100 * next).toFixed(1)}% from one picture to the next (5); with the air's clock stopped ${(100 * still).toFixed(1)}%`);
  }
  if (wants('FAR')) {
    const uneven = (p, from, to) => {
      const v = [];
      for (let y = from; y < to; y += 1) for (let x = 0; x < W - 8; x += 1) { const i = y * W + x; if (isSea(p.kind[i]) && isSea(p.kind[i + 8])) v.push(Math.abs(lum(p.px[i]) - lum(p.px[i + 8])) / (4 + lum(p.px[i]))); }
      return mean(v);
    };
    const top = (p) => { for (let y = 0; y < H; y += 1) if (isSea(p.kind[y * W + W / 2])) return y; return H; };
    const [now, then] = [sea(L, BESIDE)[0], sea(before(), BESIDE)[0]];
    const y = top(now);
    const [far, near, old] = [uneven(now, y + 1, y + 13), uneven(now, H - 90, H - 30), uneven(then, y + 1, y + 13)];
    claim('FAR', far < 0.025 && near > 2 * far && near > 0.03, `cells eight apart (the same place in the dither) differ by ${(100 * far).toFixed(1)}% under the horizon (2.5; old ${(100 * old).toFixed(1)}), by ${(100 * near).toFixed(1)}% near by`);
  }
  if (wants('PATH')) {
    // Two suns low, 24 degrees to either side: glints are cells far over their neighbours' light.
    const [p] = sea(L, [0.06, -24], { second: [0.05, 24] });
    const cols = new Float64Array(W);
    for (let y = 0; y < H; y += 1) for (let x = 4; x < W - 4; x += 1) {
      const i = y * W + x;
      if (!isSea(p.kind[i])) continue;
      const round = [-4, 4].map((d) => lum(p.px[i + d * 1]));
      if (lum(p.px[i]) > Math.max(...round) + 22) cols[x] += 1;
    }
    const near = (deg) => { const x = Math.round(W / 2 + Math.tan((deg * Math.PI) / 180) * Math.max(W, H) * 0.55); let n = 0; for (let d = -45; d <= 45; d += 1) n += cols[x + d] ?? 0; return n; };
    const [a, b, all] = [near(-24), near(24), cols.reduce((m, c) => m + c, 0)];
    claim('PATH', a > 200 && b > 120 && a + b > 0.95 * all, `${a} glints under the one sun and ${b} under the other, ${all - a - b} anywhere else`);
  }
  if (wants('DAY')) {
    const ROUND = 0.001;
    const said = []; let bad = 0;
    for (const [name, first, more] of [['open sea', [0.5, 30], {}], ['a coast, the sun lower', [0.43, 10], { kind: 'temperate', place: null }], ['open sea, two suns', [0.7, -20], { second: [0.6, 40] }], ['a coast under clouds', [0.6, 60], { kind: 'temperate', place: null, clouds: true }], ['from higher up', [0.75, 20], { kind: 'temperate', place: null, away: 1.05 }]]) {
      const [[a], [b]] = more.second === undefined ? [sea(asBefore(), first, more), sea(glowless(), first, more)] : [sea(L, first, more), sea(ownGlowless(), first, more)];
      let [off, sky] = [0, 0];
      a.px.forEach((c, i) => { if (c === b.px[i]) return; if (a.kind[i] === 255) sky += 1; else off += 1; });
      if (off > 0 || sky > ROUND * W * H) bad += 1;
      said.push(`${name} ${off} and ${sky}`);
    }
    claim('DAY', bad === 0, `cells of the ground, and of the sky (${ROUND * W * H | 0} at most), other than with no glow by day: ${said.join(', ')}`);
  }
  if (wants('COLOUR')) {
    const Ni = L.Night;
    const { pixel } = L.E;
    const [sand, woods] = [pixel(150, 130, 95), pixel(30, 120, 50)];
    // (Against a white ground in the same light: starlight is blue, and what colour is left is to be the ground's own.)
    const colour = (c, white) => { const v = [0, 8, 16].map((k) => ((c >>> k) & 255) / Math.max(1, (white >>> k) & 255)); return (Math.max(...v) - Math.min(...v)) / Math.max(...v); };
    const at = (sky) => { const of = (list) => { Ni.darkFrame(list, pixel(110, 120, 80), pixel(sky, sky, sky), null); return list.map((_, k) => Ni.darkOf(k, 0, 0.5)); }; const [a, b] = of([sand, woods]); Ni.darkFrame([pixel(200, 200, 200)], pixel(200, 200, 200), pixel(sky, sky, sky), null); return [a, b, Ni.darkOf(0, 0, 0.5)]; };
    const row = [210, 120, 60, 25].map(at);
    const [s, t] = [0, 1].map((k) => row.map((r) => colour(r[k], r[2]) / colour(row[0][k], row[0][2])));
    const falls = (v) => v.every((x, i) => i === 0 || x < v[i - 1]);
    claim('COLOUR', falls(t) && t.at(-1) < 0.55 && t.every((x, i) => Math.abs(x - s[i]) < 0.25) && row.every(([a, b]) => lum(b) < 0.85 * lum(a)), `as the sky goes from bright to nearly dark the woods keep ${t.map((x) => (100 * x).toFixed(0)).join(', ')}% of their colour, the sand ${s.map((x) => (100 * x).toFixed(0)).join(', ')}%; the woods ${row.map(([a, b]) => (lum(b) / lum(a)).toFixed(2)).join(', ')} of the sand's light`);
  }
  if (wants('LAND')) {
    const said = []; let ok = true;
    for (const high of [-0.12, -0.22]) {
      const [p] = sea(L, [high, 0], { kind: 'temperate', place: null });
      const [far] = sea(L, [high, 0]);
      const land = []; p.px.forEach((c, i) => { if (p.kind[i] !== 255 && p.kind[i] > 3) land.push(lum(c)); });
      const water = []; far.px.forEach((c, i) => { if (isSea(far.kind[i]) && Math.floor(i / W) < 125) water.push(lum(c)); });
      ok &&= land.length > 5000 && water.length > 1000 && mean(land) < mean(water);
      said.push(`${mean(land).toFixed(0)} against ${mean(water).toFixed(0)}`);
    }
    claim('LAND', ok, `the land's light against the far water's, just after sunset and later: ${said.join('; ')}`);
  }
  console.log(failed === 0 ? 'check-terrain-dusk-sea: ok' : `check-terrain-dusk-sea: ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}
