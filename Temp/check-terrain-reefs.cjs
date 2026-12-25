// REEFS AND RINGS (terrain/grown/reefs.ts; Luke, 2026-12-23, of ten lands: "i like all"; docs/lanes/reefs/). Files it reads and plants on (named in full so
// checks:changed picks it up): app/lib/backdrops/starfieldplus/terrain/grown/reefs.ts, grown/life.ts, planet.ts, biome.ts, drowned.ts, tiles.ts, finish.ts,
// palette.ts, read.ts.
//   AIMED   every plant's target text is still in its file, once
//   OFF     the switch is off in the file; without it OCEAN, TEMPERATE, EYE and DROWNED worlds are as claude/dried-sea (f194d977) made them, to the bit
//   ELSE    with it on, every other kind of world is the same, sample for sample; and on a world with reefs only an island's own place and the shallows are touched
//   AGE     along a string no island has more hill than the younger one before it
//   DEEP    every island stands in deep sea, far from any ground of its world's own
//   WARM    no reef where the sea is under 19 degrees (an island and a ring go by their middle)
//   RING    no ring is sliced: an island's rim is met on at least 70% of the ways out from its middle, or on none
//   MOAT    no dark water between a hill and its rim, however warm the sea
//   COAST   a coast's reef moves no coastline: the same samples are land with it and without; and there are such reefs
//   SLOPE   the slope said is the height's own
//   SPECKS  as the tiles are drawn, from orbit to 0.02 radians wide, at most one piece of reef in twenty is under 8 samples
//   STAYS   from orbit to the ground an island is where it was: a hill stays a hill, its lagoon and rim pale water or a bank, at every fineness
//   FALL    coming down on a string in four seconds, the worst picture changes at most a twentieth of the ground more than over the bare sea
//   HEAT    how warm the sea is here is what biome.ts says it is
//   ROADS   a place is the same to the bit whichever way it is come to, in a helper's copy of the world too
// Run: npm run checks -- --names check-terrain-reefs.cjs   (--plants runs every plant; REEFS_ONLY=NAME one claim)
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { load, TERRAIN, text } = require('./terrain-readable/lib.cjs');
const D = require('./reefs/lib.cjs');
const R = 'grown/reefs.ts';
const PLANTS = [
  { n: 1, red: 'OFF', at: [['drowned.ts', 'const LAGOON = -0.045;', 'const LAGOON = -0.046;']] },
  { n: 2, red: 'ELSE', at: [['planet.ts', 'if (w.reefs === undefined) return groundRaw(w, x, y, z, footprint, withSlope);', 'if (w.reefs === undefined) return groundRaw(w, x, y, z, footprint, withSlope) + 1e-9;']] },
  { n: 3, red: 'AGE', at: [[R, 'const age = k + 0.4 * at(5);', 'const age = (k === 1 ? 3 : k === 3 ? 1 : k) + 0.4 * at(5);'], [R, 'if (k > 0 && under < sunk + LOWER)', 'if (k > 99)']] },
  { n: 4, red: 'DEEP', at: [[R, 'const OVER_FLOOR = 0.1;', 'const OVER_FLOOR = 0.5;']] },
  { n: 5, red: 'WARM', at: [[R, 'export const lit = (heat: number): number => smooth(CORAL_FROM, CORAL_FULL, heat);', 'export const lit = (heat: number): number => (heat > -99 ? 1 : 0);']] },
  { n: 6, red: 'RING', at: [[R, '  if (I[o + F.coral] <= 0) return;', '  if (I[o + F.coral] <= 0 || lit(seaWarmth(w, w.reefs as Reefs, x, y, z, false)) < 0.6) return;']] },
  { n: 7, red: 'MOAT', at: [[R, 'isle[F.lagoon] = lagoon + (-0.062 - lagoon) * (1 - coral);', 'isle[F.lagoon] = lagoon - 0.35 * (1 - coral);']] },
  { n: 8, red: 'COAST', at: [[R, 'const TOP = -0.004;', 'const TOP = 0.004;']] },
  { n: 9, red: 'SLOPE', at: [[R, 'const d = (much * -0.1 * off) / DEEP_GIVE;', 'const d = (much * -0.05 * off) / DEEP_GIVE;']] },
  { n: 10, red: 'SLOPE', at: [[R, 'sx = a * (dx + e * lean * I[o + F.ax]) + b * FB[1];', 'sx = a * (dx + e * lean * I[o + F.ax]);']] },
  { n: 11, red: 'SPECKS', at: [[R, 'const COAST_SEEN = 3.4;', 'const COAST_SEEN = 0.8;'], ['tiles.ts', 'sweep(t.biome, TILE, REEFY, BIOME.REEF, 2);', '']] },
  { n: 12, red: 'STAYS', at: [[R, '  const dx = x - I[o];\n  const dy', '  const dx = x - I[o] + 2 * fp;\n  const dy']] },
  { n: 13, red: 'FALL', at: [[R, '  const dx = x - I[o];\n  const dy', '  const dx = x - I[o] + 0.03 * (Math.floor(Math.log2(1 / fp)) & 1);\n  const dy']] },
  { n: 14, red: 'HEAT', at: [[R, 'const physics = 14 + 38', 'const physics = 13 + 38']] },
  { n: 15, red: 'ROADS', at: [[R, 'ask(w, cx / l, cy / l, cz / l, GRID_READ)', 'ask(w, cx / l, cy / l, cz / l, GRID_READ * (1 + (kept.corners.size % 3)))']] },
];
const NAMES = [...new Set(PLANTS.map((p) => p.red))];
const run = (env) => new Promise((done) => { let t = ''; const c = spawn(process.execPath, [__filename], { env: { ...process.env, ...env } }); c.stdout.on('data', (d) => (t += d)); c.stderr.on('data', (d) => (t += d)); c.on('close', () => done(t)); });
/** Four at a time. */
const pool = async (list, one) => { const left = [...list]; await Promise.all([1, 2, 3, 4].map(async () => { for (let x = left.shift(); x !== undefined; x = left.shift()) await one(x); })); };
if (process.argv.includes('--plants')) {
  let bad = 0;
  pool(PLANTS, async (p) => {
    const out = await run({ REEFS_PLANT: String(p.n) });
    const line = out.split('\n').find((l) => l.startsWith('FAIL') && l.split(/\s+/)[1] === p.red);
    if (line === undefined) bad += 1;
    console.log(`PLANT ${p.n} (${p.red}): ${line !== undefined ? `red as wanted: ${line.slice(13, 190)}` : `NOT RED\n${out.slice(-700)}`}`);
  }).then(() => { console.log(bad === 0 ? 'check-terrain-reefs --plants: every plant turned its claim red' : `${bad} plant(s) did not`); process.exit(bad === 0 ? 0 : 1); });
} else if (process.env.REEFS_PLANT === undefined && process.env.REEFS_ONLY === undefined) {
  // (Each claim in a process of its own, four at a time.)
  let failed = 0;
  const said = {};
  pool(['AIMED', ...NAMES], async (name) => { const out = await run({ REEFS_ONLY: name }); const line = out.split('\n').find((l) => /^(ok|FAIL) /.test(l)); if (line === undefined || line.startsWith('FAIL')) failed += 1; said[name] = line ?? `FAIL ${name} ${out.slice(-600)}`; }).then(() => {
    for (const name of ['AIMED', ...NAMES]) console.log(said[name]);
    console.log(failed === 0 ? 'check-terrain-reefs: all claims held' : `${failed} claim(s) failed`);
    process.exit(failed === 0 ? 0 : 1);
  });
} else {
  const plant = PLANTS.find((p) => p.n === Number(process.env.REEFS_PLANT ?? 0));
  const only = plant?.red ?? process.env.REEFS_ONLY;
  const claim = (ok, said) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${only.padEnd(7)} ${said}`); process.exit(ok ? 0 : 1); };
  const plants = plant?.at ?? [];
  if (only === 'AIMED') {
    const lost = PLANTS.filter((p) => p.at.some(([f, from]) => text(path.join(TERRAIN, f)).split(from).length !== 2)).map((p) => p.n);
    claim(lost.length === 0, `each of ${PLANTS.length} plants finds its places once${lost.length ? ` (lost: ${lost})` : ''}`);
  }
  D.switchOn(only !== 'OFF');
  const L = load({ plants });
  const { T, G_BIOME: B, REEFS } = L;
  const { rim: RIM, hill: HILL, lagoon: LAGOON, coast: LINE } = REEFS.LIES;
  const N = 20000, PTS = T.fibonacci(N);
  const place = (k) => [PTS[k * 3], PTS[k * 3 + 1], PTS[k * 3 + 2]];
  const pct = (v) => `${(100 * v).toFixed(1)}%`;
  const go = (p, u, t) => p.map((v, i) => v * Math.cos(t) + u[i] * Math.sin(t));
  const roundOf = (c, a) => { const l = Math.hypot(c[0], c[2]), e = [c[2] / l, 0, -c[0] / l], u = [c[1] * e[2], c[2] * e[0] - c[0] * e[2], -c[1] * e[0]]; return e.map((v, m) => v * Math.cos(a) + u[m] * Math.sin(a)); };
  /** The height at a place and what of this lies there. */
  const at = (w, p, fp, slope = false) => { const h = T.sample(w, p[0], p[1], p[2], fp, slope); return [h, w.reefs === undefined ? 0 : REEFS.LAID[0]]; };

  if (only === 'OFF') {
    const print = require('./reefs/print.cjs').printOf(L);
    const on = /export const GROWN[^\n]*= \{[^}]*true/.test(text(path.join(TERRAIN, R)));
    const was = JSON.parse(fs.readFileSync(path.join(__dirname, 'reefs', 'print.json'), 'utf8')).print;
    claim(!on && print === was, `the switch is ${on ? 'ON' : 'off'}; the ground of 36 worlds without it ${print === was ? 'as it was, to the bit' : `MOVED (${print})`}`);
  }

  if (only === 'ELSE') {
    D.switchOn(false);
    const W = load();
    let [asked, moved, strange, worlds] = [0, 0, 0, 0];
    // (Steep land is drawn in planes between corners 0.003 apart: one with a corner in the raised shallows leans by a hair.)
    const HAIR = 5e-4;
    for (const kind of ['desert', 'ice', 'volcanic', 'metal', 'airless']) for (const [k, { w }] of D.worldsOf(L, kind, 3).entries()) {
      const v = D.worldsOf(W, kind, 1, k)[0].w;
      worlds += 1;
      for (let n = 0; n < N; n += 7) for (const fp of [0.01, 0.0005]) { asked += 1; const [a, b] = [D.kindAt(L, w, place(n), fp), [...L.T.OUT]]; const [c, d] = [D.kindAt(W, v, place(n), fp), [...W.T.OUT]]; if (a.join() !== c.join() || b.join() !== d.join()) moved += 1; }
    }
    for (const kind of ['ocean', 'temperate']) for (let k = 0; k < 3; k += 1) {
      const { w } = D.worldsOf(L, kind, 1, k)[0], v = D.worldsOf(W, kind, 1, k)[0].w, isles = D.stringsOf(L, w).flat();
      for (let n = 0; n < N; n += 3) {
        const p = place(n), [a, b] = [T.sample(w, ...p, 0.001, false), W.T.sample(v, ...p, 0.001, false)];
        asked += 1;
        if (Math.abs(a - b) > HAIR && (b >= 0 || (b < -0.2 && !isles.some((i) => Math.hypot(...i.at.map((o, m) => o - p[m])) < 3.5 * i.r)))) strange += 1;
      }
    }
    claim(moved === 0 && strange === 0, `${moved} samples of ${worlds} worlds of other kinds moved; ${strange} on worlds with reefs, off their islands and shallows (${asked} asked)`);
  }

  const seas = only === 'HEAT' || only === 'ELSE' ? [] : D.worldsOf(L, 'ocean', only === 'SPECKS' ? 6 : 16);
  const lists = seas.map(({ id, w }) => ({ id, w, strings: D.stringsOf(L, w) }));

  if (only === 'AGE') {
    let [pairs, rises, first] = [0, 0, 0];
    const by = Array.from({ length: 9 }, () => []);
    for (const { w, strings } of lists) for (const s of strings) {
      let was = 9;
      for (const i of s) {
        const q = D.square(i.at, 1.6 * i.r, 50);
        let hill = 0;
        for (let k = 0; k < 2500; k += 1) { const [h, lies] = at(w, q(k % 50, (k / 50) | 0), 0.001); if (h > 0 && lies === HILL) hill += 1; }
        hill /= 2500;
        if (was < 9) { pairs += 1; if (hill > was + 0.006) rises += 1; }
        by[Math.min(8, Math.floor(i.age))].push(hill);
        was = hill;
      }
      first += 1;
    }
    const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1];
    claim(pairs > 300 && rises === 0, `${rises} of ${pairs} islands have more hill than the younger one before them (${first} strings on ${lists.length} worlds); the hill of an island's square by age: ${by.map((l) => pct(mid(l) ?? 0)).join(', ')}`);
  }

  if (only === 'DEEP') {
    const Off = (() => { D.switchOn(false); return load(); })();
    let [count, high] = [0, -9];
    for (const kind of ['ocean', 'temperate']) for (let k = 0; k < 16; k += 1) {
      const { w } = D.worldsOf(L, kind, 1, k)[0];
      if (w.reefs === undefined) continue;
      const v = D.worldsOf(Off, kind, 1, k)[0].w;
      for (const i of D.stringsOf(L, w).flat()) { count += 1; high = Math.max(high, Off.T.sample(v, ...i.at, 0.02, false)); }
    }
    claim(count > 300 && high <= -0.195, `${count} islands on 32 worlds; the highest ground of the world's own under one lies at ${high.toFixed(3)} (0 the sea, -0.3 the floor they are built from)`);
  }

  if (only === 'WARM') {
    let [reefs, cold, isles, dead] = [0, 0, 0, 0];
    const heatAt = (w, p) => { T.climateAt(w, ...p, -0.1); return T.CLIMATE[0]; };
    for (const kind of ['ocean', 'temperate', 'eye']) for (const { w } of D.worldsOf(L, kind, 8)) {
      if (w.reefs === undefined) continue;
      const all = D.stringsOf(L, w).flat();
      for (const i of all) { isles += 1; if (i.coral > 0 && heatAt(w, i.at) < 19) dead += 1; }
      for (let n = 0; n < N; n += 1) {
        const p = place(n);
        if (D.kindAt(L, w, p, 0.0008)[0] !== B.REEF) continue;
        const own = all.find((i) => Math.hypot(...i.at.map((o, m) => o - p[m])) < 2 * i.r);
        reefs += 1;
        if (heatAt(w, p) < 18.999 && (own === undefined || own.coral <= 0)) cold += 1;
      }
    }
    claim(reefs > 300 && cold === 0 && dead === 0, `${cold} of ${reefs} places of reef lie in water under 19 degrees; ${dead} of ${isles} islands have coral there`);
  }

  if (only === 'RING' || only === 'MOAT') {
    let [rings, sliced, least, dark, asked, half] = [0, 0, 1, 0, 0, 0];
    for (const { w, strings } of lists) for (const i of strings.flat()) {
      let met = 0;
      // (Where the water is only half warm the rim lies too low to be drawn as reef: there is no ring to be sliced.)
      if (i.coral <= 0 || (only === 'RING' && i.crest <= -0.022)) continue;
      if (i.coral > 0 && i.coral < 0.6) half += 1;
      for (let a = 0; a < 48; a += 1) {
        const u = roundOf(i.at, a * 0.1309);
        const line = [];
        for (let t = 0.02; t < (only === 'MOAT' ? 0.5 * i.shore : 1.7 * i.shore); t += 0.025) line.push(at(w, go(i.at, u, t * i.r), 0.0006));
        if (line.some(([, lies]) => lies === RIM)) met += 1;
        // (Half way out to the first shore, whatever the outline: hill, or the lagoon it left.)
        for (const [h] of line) { asked += 1; if (h < -0.07) dark += 1; }
      }
      { rings += 1; least = Math.min(least, met / 48); if (met / 48 < 0.7) sliced += 1; }
    }
    if (only === 'RING') claim(rings > 80 && sliced === 0, `${sliced} of ${rings} rings are met on under 70% of the ways out (the least: ${pct(least)}); the rest of the islands have none drawn`);
    claim(asked > 1e4 && half > 5 && dark / asked < 0.002, `${pct(dark / asked)} of ${asked} places within a rim are dark water (${half} of the islands in water of middling warmth)`);
  }

  if (only === 'COAST') {
    // (The same worlds with no reef along their coasts.)
    const Bare = load({ plants: [[R, 'if (R.coasts && h < 0', 'if (R.coasts && h > 9']] });
    let [asked, moved, reef, dry] = [0, 0, 0, 0];
    for (const kind of ['ocean', 'temperate']) for (let k = 0; k < 12; k += 1) {
      const { w } = D.worldsOf(L, kind, 1, k)[0], v = D.worldsOf(Bare, kind, 1, k)[0].w;
      if (w.reefs === undefined) continue;
      for (let n = 0; n < N; n += 1) {
        const p = place(n), b = Bare.T.sample(v, ...p, 0.001, false);
        if (b > 0.02 || b < -0.21) continue;
        const [h, lies] = at(w, p, 0.001, true);
        asked += 1;
        if (h >= 0 !== b >= 0) moved += 1;
        if (b < 0 && h < b) dry += 1;
        if (lies === LINE) reef += 1;
      }
    }
    claim(moved === 0 && dry === 0 && reef / asked > 0.006, `${moved} of ${asked} places by the coasts of 24 worlds changed from water to land or back; reef is seen on ${pct(reef / asked)} of them`);
  }

  if (only === 'SLOPE') {
    let [count, off, steps] = [0, 0, 0];
    const kinds = {};
    // (Without them, for the places where planet.ts says its own ground's slope a little wrong: at a plate's edge.)
    D.switchOn(false);
    const Bare = load();
    let own = 0;
    const right = (X, w, p, u) => { const h = X.T.sample(w, ...p, 0.0006, true), told = [1, 2, 3].reduce((s, m) => s + X.T.OUT[m] * u[m - 1], 0), f = (t) => X.T.sample(w, ...go(p, u, t), 0.0006, true), real = (f(1e-7) - f(-1e-7)) / 2e-7; return [h, Math.abs(real - told) <= 0.05 + 0.02 * Math.abs(real)]; };
    const ask = (w, p, bare) => {
      const h = T.sample(w, ...p, 0.0006, true), lies = REEFS.LAID[0], u = roundOf(p, (count + own) * 2.4), [b, sure] = right(Bare, bare, p, u);
      if (h === b) return;
      if (!sure) { own += 1; return; }
      steps = Math.max(steps, Math.abs(T.sample(w, ...go(p, u, 1e-9), 0.0006, true) - T.sample(w, ...go(p, u, -1e-9), 0.0006, true)));
      count += 1;
      const key = lies === HILL ? 'hill' : lies === LAGOON ? 'lagoon' : lies === RIM ? 'rim' : h > -0.2 && h < 0 ? 'shallow' : 'other';
      kinds[key] = (kinds[key] ?? 0) + 1;
      if (!right(L, w, p, u)[1]) off += 1;
    };
    // (Under the finish, which draws planes of its own: the ground it is given; without the hills' wearing, whose slope planet.ts holds still.)
    const level = (w) => ({ ...w, eight: false, erosion: 0 });
    for (const kind of ['ocean', 'temperate']) for (let k = 0; k < 7; k += 1) {
      const { w } = D.worldsOf(L, kind, 1, k)[0], v = level(w), b = level(D.worldsOf(Bare, kind, 1, k)[0].w);
      if (w.reefs === undefined) continue;
      for (const i of D.stringsOf(L, w).flat()) for (let n = 0; n < 40; n += 1) ask(v, go(i.at, roundOf(i.at, n * 2.4), i.r * 0.045 * n), b);
      for (let n = 0; n < N; n += 1) { const h = T.sample(v, ...place(n), 0.0006, false); if (h < 0 && h > -0.2) ask(v, place(n), b); }
    }
    claim(count > 5000 && (kinds.shallow ?? 0) > 300 && off / count < 0.005 && steps < 1e-5, `the slope is wrong at ${off} of ${count} places this has raised (${Object.entries(kinds).map(([k, n]) => `${n} ${k}`).join(', ')}); no step over ${steps.toExponential(0)}`);
  }

  if (only === 'SPECKS') {
    const { count, LEVELS } = require('./reefs/specks.cjs'), { overCoast } = require('./reefs/look.cjs');
    const o = {};
    for (const { w, strings } of [...lists, ...D.worldsOf(L, 'temperate', 5).map((e) => ({ w: e.w, strings: D.stringsOf(L, e.w) }))]) {
      if (w.reefs === undefined) continue;
      count(L, w, overCoast(L, w).g, o);
      const s = [...strings].sort((a, b) => D.warmth(b) - D.warmth(a))[0];
      if (s !== undefined) count(L, w, s[3].at, o);
    }
    const [all, small] = LEVELS.reduce((t, l) => [t[0] + o[l][0], t[1] + o[l][1]], [0, 0]);
    claim(all > 150 && small / all <= 0.05, `${small} of ${all} pieces of reef are under 8 samples (by the tiles' level: ${LEVELS.map((l) => `${l}: ${o[l][1]} of ${o[l][0]}`).join(', ')})`);
  }

  if (only === 'STAYS') {
    // (0 deep water, 1 pale water or a bank, 2 the hill.)
    const FINE = [0.0075, 0.005, 0.003, 0.0015, 0.0007, 0.0003, 0.0001];
    const lost = FINE.map(() => 0);
    let [asked, gone] = [0, 0];
    for (const { w, strings } of lists.slice(0, 10)) for (const i of strings.flat()) for (let k = 0; k < 60; k += 1) {
      const p = go(i.at, roundOf(i.at, k * 2.4), i.r * 1.5 * Math.sqrt(k / 60));
      const what = FINE.map((fp) => { const [h, lies] = at(w, p, fp, true); return lies === HILL && h > 0 ? 2 : h > -0.07 ? 1 : 0; });
      asked += 1;
      what.forEach((v, n) => { if (v !== what[FINE.length - 1]) lost[n] += 1; });
      if (k === 0 && what[FINE.length - 1] === 2 && what.some((v) => v !== 2)) gone += 1;
    }
    claim(asked > 5000 && lost.every((n, m) => n / asked < (m < 1 ? 0.07 : m < 3 ? 0.05 : 0.03)) && gone < 10, `of ${asked} places on and about islands another kind than on the ground: ${lost.slice(0, -1).map((n, m) => `${pct(n / asked)} at ${FINE[m]}`).join(', ')}; ${gone} hilltops not there from every height`);
  }

  if (only === 'FALL') {
    const { measure } = require('./terrain-readable/flicker.cjs'), { overString } = require('./reefs/look.cjs');
    D.switchOn(false);
    const Was = load();
    const said = [];
    let ok = true;
    for (const { id, w, strings } of [lists[3], lists[2]]) {
      const n = strings.map((s, k) => [D.warmth(s), k]).sort((a, b) => b[0] - a[0])[0][1];
      const conf = { id, path: 'down', away: 1.01, frames: 240, clouds: false, over: overString(L, w, n, 2) };
      const [now, was] = [measure(L, conf), measure(Was, conf)];
      if (now.worst > was.worst + 5) ok = false;
      said.push(`${id} ${now.worst}% (bare sea ${was.worst}%)`);
    }
    claim(ok, `the worst picture of a fall in four seconds changes: ${said.join('; ')}`);
  }

  if (only === 'HEAT') {
    let [most, asked] = [0, 0];
    for (const kind of ['ocean', 'temperate', 'eye', 'drowned']) for (const { w } of D.worldsOf(L, kind, 12)) {
      if (w.reefs === undefined) continue;
      for (let n = 0; n < N; n += 41) { const p = place(n), h = REEFS.seaWarmth(w, w.reefs, ...p, false); T.climateAt(w, ...p, -0.1); asked += 1; most = Math.max(most, Math.abs(h - T.CLIMATE[0])); }
    }
    claim(asked > 10000 && most < 0.001, `${asked} places: the two warmths are ${most.toExponential(1)} degrees apart at most`);
  }

  if (only === 'ROADS') {
    let [off, asked] = [0, 0];
    for (const w of [...D.worldsOf(L, 'ocean', 2, 3), ...D.worldsOf(L, 'temperate', 2)].map((e) => e.w)) {
      if (w.reefs === undefined) continue;
      const copy = structuredClone(w), first = [];
      T.meansOf(w); T.meansOf(copy);
      const put = (v, n) => { const p = place(n), fp = [0.006, 0.0008, 0.0001][n % 3]; return `${D.kindAt(L, v, p, fp).join()},${T.OUT[1]},${T.OUT[2]},${T.OUT[3]}`; };
      for (let n = 0; n < N; n += 1) first.push(put(w, n));
      for (let n = N - 1; n >= 0; n -= 1) { asked += 1; if (put(copy, (n * 7919) % N) !== first[(n * 7919) % N]) off += 1; }
    }
    claim(off === 0 && asked >= 60000, `${off} of ${asked} places differ by the road there`);
  }
}
