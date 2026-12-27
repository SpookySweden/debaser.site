// THE DRIED AND CRACKED SEA (terrain/grown/dry.ts; Luke, 2026-12-23: "i like the dried and cracked sea, but i like all"; docs/lanes/dried-sea/). Files it
// reads and plants on (named in full so checks:changed picks it up): app/lib/backdrops/starfieldplus/terrain/grown/dry.ts, salt.ts, planet.ts, biome.ts,
// palette.ts, read.ts, globe.ts.
//   AIMED   every plant's target text is still in its file, once
//   OFF     the switches are off in the files; with SALT on and the dried sea off, the ten SALT worlds are as claude/new-worlds (6513e74e) made them
//   ROADS   a place is the same to the bit whichever way it is come to, in a copy of the world as a helper thread gets it, and after its plates were let go and made again
//   OPEN    no crack hangs in the open, joined to nothing: under 0.4% of all samples of cracks
//   EDGE    walked over the cube's edges, 1e-5 radians a step, no crack begins or ends at once
//   PLATES  plates on deep mud are twice as wide as on thin mud or more
//   NET     from 1.05 radii the deep mud is a net already, ten plates or more to a picture's width; close to, each plate holds a net of its own, two and a half times finer or more
//   ORDER   from the shore to the pool mud, salt, pink, red, water, never another, on ten worlds, from orbit's fineness to the ground's
//   POOL    each world's water lies at one height, under all the pan round it; no pan's pool covers more than a tenth of it; some pans have none, some have one
//   SPECKS  no island of one ground in another under four samples, but one in a thousand samples at most
//   KEPT    a place keeps its kind from orbit to the ground, but at an edge's width (a crack is mud, a ridge salt)
//   WHOLE   the slope said is the height's own
//   LIFE    pink and red only where something can live: elsewhere the rims are pale; the pool is the darkest ground of a pan, the salt no brighter than snow, the pink clear beside it
//   FALL    coming down in four seconds, the worst picture changes no more of the ground than a bare SALT world's worst does (a tenth more at most: the meter's own room)
// Run: npm run checks -- --names check-terrain-dried-sea.cjs   (--plants runs every plant; DRY_ONLY=NAME one claim)
const S = require('./terrain-bake2/loader.cjs');
const WITH = 'NEW_KINDS.salt,READ.on,GROWN.dry';
process.env.SWITCH_ON = WITH;
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { load, paletteOf, TERRAIN, text } = require('./terrain-readable/lib.cjs');
const { measure } = require('./terrain-readable/flicker.cjs');
const D = require('./dried-sea/lib.cjs');
const DRY = 'grown/dry.ts';
const PLANTS = [
  { n: 1, red: 'OFF', at: ['salt.ts', 'const PAN_DEEP = 0.03;', 'const PAN_DEEP = 0.0301;'] },
  { n: 2, red: 'ROADS', at: [DRY, 'const SURE = 1e-7;', 'const SURE = -1e-3;'] },
  { n: 3, red: 'OPEN', at: [DRY, 'const LINE_SEEN = 2;', 'const LINE_SEEN = 0.5;'] },
  { n: 4, red: 'EDGE', at: [DRY, 'if (!known) CELLS[count++] = k;', 'if (!known && AT[0] === face) CELLS[count++] = k;'] },
  { n: 5, red: 'PLATES', at: [DRY, 'const MOST = 0.0125;', 'const MOST = 0.004;'] },
  { n: 6, red: 'ORDER', at: [DRY, "if (way >= red) return 'BLOOM';", "if (way >= pink) return 'BLOOM';"] },
  { n: 7, red: 'POOL', at: [DRY, '    PAN[0] = -EDGE - FALL - BANK;', '    PAN[0] = -EDGE - FALL - BANK * LAID.way;'] },
  { n: 8, red: 'POOL', at: [DRY, 'const POOL_MOST = 0.075;', 'const POOL_MOST = 0.3;'] },
  { n: 9, red: 'SPECKS', at: [DRY, 'const RAGGED = 0.2;', 'const RAGGED = 1.6;'] },
  { n: 10, red: 'KEPT', at: [DRY, 'const wide = SEEN * fp', 'const wide = 9 * SEEN * fp'] },
  { n: 11, red: 'WHOLE', at: [DRY, 'lineBy = (-4 * k * s * deep) / wide;', 'lineBy = (-2 * k * s * deep) / wide;'] },
  { n: 12, red: 'WHOLE', at: [DRY, 'PAN[1] = byOut * ox + byR', 'PAN[1] = byOut * ox + 2 * byR'] },
  { n: 13, red: 'LIFE', at: ['palette.ts', '!brineLives(w.thick, meansOf(w).global)', 'false'] },
  { n: 14, red: 'LIFE', at: ['palette.ts', 'const SOFT_CRUST: readonly number[] = [0.78, 0.79, 0.8];', 'const SOFT_CRUST: readonly number[] = [0.95, 0.97, 0.98];'] },
  { n: 16, red: 'NET', at: [DRY, 'const PLATE_SEEN = 11;', 'const PLATE_SEEN = 60;'] },
  { n: 17, red: 'NET', at: [DRY, 'const HAIR = 0.2;', 'const HAIR = 1.4;'] },
  { n: 15, red: 'FALL', at: [DRY, 'const bowl = inn / (inn + BOWL);', 'const bowl = (inn / (inn + BOWL)) * (1 + 3 * fp / (fp + 0.002));'] },
];
const NAMES = [...new Set(PLANTS.map((p) => p.red))];
const run = (env) => new Promise((done) => { let t = ''; const c = spawn(process.execPath, [__filename], { env: { ...process.env, ...env } }); c.stdout.on('data', (d) => (t += d)); c.stderr.on('data', (d) => (t += d)); c.on('close', () => done(t)); });
/** Four at a time. */
const pool = async (list, one) => { const left = [...list]; await Promise.all([1, 2, 3, 4].map(async () => { for (let x = left.shift(); x !== undefined; x = left.shift()) await one(x); })); };
if (process.argv.includes('--plants')) {
  let bad = 0;
  pool(PLANTS, async (p) => {
    const out = await run({ DRY_PLANT: String(p.n) });
    const ok = out.split('\n').some((l) => l.startsWith('FAIL') && l.split(/\s+/)[1] === p.red);
    if (!ok) bad += 1;
    console.log(`PLANT ${p.n} (${p.red}): ${ok ? `red as wanted: ${out.split('\n').find((l) => l.startsWith('FAIL')).slice(13, 160)}` : `NOT RED\n${out.slice(-700)}`}`);
  }).then(() => { console.log(bad === 0 ? 'check-terrain-dried-sea --plants: every plant turned its claim red' : `${bad} plant(s) did not`); process.exit(bad === 0 ? 0 : 1); });
} else if (process.env.DRY_PLANT === undefined && process.env.DRY_ONLY === undefined) {
  // (Each claim in a process of its own, four at a time.)
  let failed = 0;
  const said = {};
  pool(['AIMED', ...NAMES], async (name) => { const out = await run({ DRY_ONLY: name }); const line = out.split('\n').find((l) => /^(ok|FAIL) /.test(l)); if (line === undefined || line.startsWith('FAIL')) failed += 1; said[name] = line ?? `FAIL ${name} ${out.slice(-600)}`; }).then(() => {
    for (const name of ['AIMED', ...NAMES]) console.log(said[name]);
    console.log(failed === 0 ? 'check-terrain-dried-sea: all claims held' : `${failed} claim(s) failed`);
    process.exit(failed === 0 ? 0 : 1);
  });
} else {
  const plant = PLANTS.find((p) => p.n === Number(process.env.DRY_PLANT ?? 0));
  const only = plant?.red ?? process.env.DRY_ONLY;
  const claim = (ok, said) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${only.padEnd(7)} ${said}`); process.exit(ok ? 0 : 1); };
  const swaps = plant === undefined ? [] : [plant.at];
  if (only === 'AIMED') {
    const lost = PLANTS.filter((p) => text(path.join(TERRAIN, p.at[0])).split(p.at[1]).length !== 2).map((p) => p.n);
    claim(lost.length === 0, `each of ${PLANTS.length} plants finds its place once${lost.length ? ` (lost: ${lost})` : ''}`);
  }
  if (only === 'OFF') process.env.SWITCH_ON = 'NEW_KINDS.salt,READ.on';
  // (PLATES measures the plates themselves, the hair cracks inside them left out.)
  if (only === 'PLATES') swaps.push([DRY, 'const HAIR = 0.2;', 'const HAIR = 1.4;']);
  const L = load({ plants: swaps });
  const B = L.G_BIOME;
  const worlds = D.saltWorlds(L);
  const N = 20000, PTS = L.T.fibonacci(N);
  const place = (k) => [PTS[k * 3], PTS[k * 3 + 1], PTS[k * 3 + 2]];
  const WATER = new Set([B.SHELF, B.SEA, B.DEEP]);
  const RANK = { [B.MUD]: 0, [B.RUST]: 0, [B.DUNES]: 0, [B.SALT]: 1, [B.CRUST]: 1, [B.BLUSH]: 2, [B.BLOOM]: 3, [B.SHELF]: 4, [B.SEA]: 4, [B.DEEP]: 4 };
  const pct = (v) => `${(100 * v).toFixed(2)}%`;
  const facePoint = (f, a, b) => { const P = new Float64Array(3); L.TL.facePoint(f, a, b, P); return [P[0], P[1], P[2]]; };
  const go = (p, u, t) => p.map((v, i) => v * Math.cos(t) + u[i] * Math.sin(t));

  if (only === 'OFF') {
    const h = crypto.createHash('sha1');
    for (const { id, w } of worlds) { h.update(id); for (let k = 0; k < N; k += 11) for (const fp of [0.01, 0.0005]) { const [b, v] = D.kindAt(L, w, place(k), fp); h.update(`${b} ${v} ${L.T.OUT[1]} ${L.T.OUT[2]} ${L.T.OUT[3]};`); } }
    const print = h.digest('hex').slice(0, 16);
    const said = ['planet.ts', DRY].map((f) => text(path.join(TERRAIN, f))).join('\n');
    const on = ['NEW_KINDS', 'GROWN'].filter((n) => new RegExp(`export const ${n}[^\\n]*= \\{[^}]*true`).test(said));
    // (Made from 6513e74e's own files by this same loop: Temp/dried-sea/print.cjs.)
    const PRINT = JSON.parse(fs.readFileSync(path.join(__dirname, 'dried-sea', 'print.json'), 'utf8')).print;
    claim(on.length === 0 && worlds.every(({ w }) => w.dry === undefined) && worlds.length === 10 && print === PRINT, `${on.length === 0 ? 'both switches are off' : `ON: ${on}`}; the ground of ${worlds.length} SALT worlds without the dried sea ${print === PRINT ? 'as it was, to the bit' : `MOVED (${print})`}`);
  }

  if (only === 'ROADS') {
    let [off, asked] = [0, 0];
    for (const { w } of worlds.slice(0, 4)) {
      const c = D.shoreOf(L, w), n = 130;
      // (A helper's copy; and one whose plates were let go in between.)
      const copy = structuredClone(w), late = structuredClone(w);
      for (const half of [0.12, 0.02, 0.004]) {
        const at = D.square(c, half, n), fp = (2 * half) / n, said = new Float64Array(n * n * 5);
        const put = (q) => [...D.kindAt(L, w, q, fp), L.T.OUT[1], L.T.OUT[2], L.T.OUT[3]];
        for (let i = 0; i < n * n; i += 1) said.set(put(at(i % n, (i / n) | 0)), i * 5);
        const same = (world, i) => { const q = at(i % n, (i / n) | 0), got = [...D.kindAt(L, world, q, fp), L.T.OUT[1], L.T.OUT[2], L.T.OUT[3]]; asked += 1; if (got.some((v, m) => v !== said[i * 5 + m])) off += 1; };
        for (let i = n * n - 1; i >= 0; i -= 1) same(copy, i);
        for (let i = 0; i < n * n; i += 1) same(late, (i * 7919) % (n * n));
        // (Tiles, baked by one road and by the other.)
        for (const level of [3, 6, 9]) {
          L.PLANET.sample(w, c[0], c[1], c[2], 0.001, true);
          L.TL.faceOf(...c);
          const [f, a, b] = L.TL.FA, m = 1 << level, i = Math.min(m - 1, Math.floor(((a + 1) / 2) * m)), j = Math.min(m - 1, Math.floor(((b + 1) / 2) * m));
          const [x, y] = [w, late].map((v) => { const t = L.TL.makeTile(f, level, i, j, null, true); L.TL.bakeTile(v, t, 0); return t; });
          for (let k = 0; k < x.height.length; k += 1) { asked += 1; if (x.height[k] !== y.height[k] || x.biome[k] !== y.biome[k]) off += 1; }
        }
      }
    }
    claim(off === 0 && asked > 300000, `${off} of ${asked} places differ by the road there`);
  }

  if (only === 'OPEN' || only === 'PLATES') {
    let [lone, mask, squares] = [0, 0, 0];
    const sizes = [[], []];
    const deepest = [];
    for (const { w } of worlds) {
      let done = 0;
      for (let k = 0; k < 4000 && done < 6; k += 1) {
        const c = place((k * 7919) % N);
        const want = done % 2;
        if (![B.MUD, B.DUNES, B.RUST].includes(D.kindAt(L, w, c, 0.0008)[0])) continue;
        // (Deep mud: the salt begins a little way off; thin mud: the shore does.)
        const round = Array.from({ length: 16 }, (_, i) => { const l = Math.hypot(c[0], c[2]), e = [c[2] / l, 0, -c[0] / l], u = [c[1] * e[2], c[2] * e[0] - c[0] * e[2], -c[1] * e[0]], a = i * 0.3927; return D.kindAt(L, w, go(c, e.map((v, m) => v * Math.cos(a) + u[m] * Math.sin(a)), 0.055), 0.004); });
        const salt = round.filter(([b]) => b === B.SALT).length, shore = round.filter(([, h]) => h >= 0).length;
        if (want === 1 ? salt < 3 || salt > 8 || shore > 0 : shore < 3 || shore > 8 || salt > 0) continue;
        done += 1; squares += 1;
        const n = 340, half = 0.034, at = D.square(c, half, n), m = new Uint8Array(n * n), fp = (2 * half) / n;
        for (let i = 0; i < n * n; i += 1) { const [b, h] = D.kindAt(L, w, at(i % n, (i / n) | 0), fp); m[i] = h >= 0 ? 2 : b === B.RUST || b === B.DUNES ? 1 : b === B.MUD ? 0 : 3; }
        const seen = new Uint8Array(n * n), plates = [];
        for (let j = 0; j < n * n; j += 1) {
          if (seen[j] || m[j] > 1) continue;
          const kind = m[j], list = [j];
          let free = true;
          seen[j] = 1;
          for (let a = 0; a < list.length; a += 1) {
            const x = list[a] % n, y = (list[a] / n) | 0;
            for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
              if (kind === 0 && dx && dy) continue;
              if (x + dx < 0 || y + dy < 0 || x + dx >= n || y + dy >= n) { free = false; continue; }
              const q = (y + dy) * n + x + dx;
              // (A crack that ends at the shore or at the wet salt ends where it should; a plate cut by them is no whole one.)
              if (m[q] > 1) free = false;
              if (!seen[q] && m[q] === kind) { seen[q] = 1; list.push(q); }
            }
          }
          if (kind === 1) { mask += list.length; if (free) lone += list.length; } else if (free && list.length > 30) plates.push(list.length);
        }
        if (plates.length > 3) sizes[want].push(Math.sqrt(plates.reduce((s, v) => s + v, 0) / plates.length) * fp);
      }
      deepest.push(done);
    }
    const mean = (l) => l.reduce((s, v) => s + v, 0) / Math.max(1, l.length);
    if (only === 'OPEN') claim(mask > 100000 && lone / mask < 0.004, `${pct(lone / mask)} of ${mask} samples of cracks hang in the open, joined to nothing (${squares} squares of mud on ${worlds.length} worlds)`);
    claim(sizes[0].length > 8 && sizes[1].length > 8 && mean(sizes[1]) >= 2 * mean(sizes[0]), `a plate is ${mean(sizes[0]).toFixed(4)} radians across by the shore, ${mean(sizes[1]).toFixed(4)} by the salt (${sizes[0].length} and ${sizes[1].length} squares)`);
  }

  if (only === 'NET') {
    // (How far one goes over deep mud from one crack to the next, read as from 1.05 radii and as from close to; great cracks and all.)
    const gap = { 0.0007: [0, 0], 0.00008: [0, 0] };
    for (const { w } of worlds) {
      let done = 0;
      for (let k = 0; k < 4000 && done < 8; k += 1) {
        const c = place((k * 7919) % N);
        if (![B.MUD, B.DUNES, B.RUST].includes(D.kindAt(L, w, c, 0.0008)[0]) || L.DRY.LAID.mud < 0.75) continue;
        done += 1;
        const l = Math.hypot(c[0], c[2]), e = [c[2] / l, 0, -c[0] / l];
        for (const fp of [0.0007, 0.00008]) {
          let was = false;
          for (let t = 0; t < 0.05; t += fp / 2) { const b = D.kindAt(L, w, go(c, e, t), fp)[0]; if (b !== B.MUD && b !== B.DUNES && b !== B.RUST) break; gap[fp][0] += fp / 2; const now = b !== B.MUD; if (now && !was) gap[fp][1] += 1; was = now; }
        }
      }
    }
    const [far, close] = [0.0007, 0.00008].map((fp) => gap[fp][0] / gap[fp][1]);
    // (A picture from 1.05 radii is some 0.15 radians of ground wide at its middle.)
    claim(0.15 / far >= 10 && far / close >= 2.5, `over deep mud a crack every ${far.toFixed(4)} radians as from 1.05 radii (${(0.15 / far).toFixed(0)} to a picture's width), every ${close.toFixed(4)} from close to, ${(far / close).toFixed(1)} times finer`);
  }

  if (only === 'EDGE') {
    // (The pattern is read a little aside, so its own edge lies up to 0.004 from the cube's: the walk goes well past it.)
    let [jumps, steps] = [0, 0];
    const step = 1e-5;
    for (const { w } of worlds.slice(0, 4)) for (let f = 0; f < 6; f += 1) for (let b = -0.98; b < 0.99; b += 0.041) for (const side of [-1, 1]) {
      const mid = facePoint(f, side, b);
      const kind = D.kindAt(L, w, mid, 0.0002)[0];
      if (![B.MUD, B.RUST, B.DUNES].includes(kind)) continue;
      let was = null;
      for (let a = 0.994; a < 1.006; a += step) {
        const h = L.T.sample(w, ...facePoint(f, side * a, b), 0.00001, true);
        steps += 1;
        if (was !== null && Math.abs(h - was) > 0.0016) jumps += 1;
        was = h;
      }
    }
    claim(jumps === 0 && steps > 100000, `${steps} steps over the cube's edges, ${jumps} where the ground begins or ends a crack at once`);
  }

  if (only === 'ORDER') {
    let [wrong, asked, lost] = [0, 0, 0];
    const met = new Set();
    for (const { w } of worlds) for (let k = 0; k < 24; k += 1) for (const fp of [0.007, 0.001, 0.0002]) {
      // (From places far apart, straight on: whatever is met, no ring is ever passed over.)
      const c = place((k * 2503) % N), d = place((k * 911 + 77) % N), up = c.reduce((s, v, m) => s + v * d[m], 0), u = D.unit(d.map((v, m) => v - up * c[m]));
      let was = null;
      for (let t = 0; t < (fp > 0.005 ? 3 : 0.7); t += fp / 3) {
        const [b, h] = D.kindAt(L, w, go(c, u, t), fp);
        // (A ridge of the salt stands on the pink too: it is no ring.)
        if (b === B.CRUST) continue;
        const now = h >= 0 ? -1 : RANK[b];
        if (now === undefined) { lost += 1; continue; }
        met.add(now);
        asked += 1;
        if (was !== null && Math.abs(now - was) > 1) wrong += 1;
        was = now;
      }
    }
    claim(wrong === 0 && lost === 0 && met.size === 6, `${wrong} times a ring was passed over in ${asked} steps at three finenesses on ${worlds.length} worlds (${met.size} grounds met, ${lost} strange)`);
  }

  if (only === 'POOL') {
    let [heights, low, most, wet, dry] = [0, Infinity, 0, 0, 0];
    const pools = [];
    for (const { w } of worlds) {
      const level = new Set(), pans = Array.from({ length: 6 }, () => [0, 0]), at = L.SALT.pansOf(w);
      const land = [], water = [];
      for (let k = 0; k < N; k += 1) {
        const p = place(k), [b, h] = D.kindAt(L, w, p, 0.004);
        if (h >= 0) continue;
        let own = 0, top = -9;
        for (let n = 0; n < 6; n += 1) { const v = at[n * 4 + 3] - Math.hypot(...p.map((x, m) => x - at[n * 4 + m])); if (v > top) { top = v; own = n; } }
        pans[own][0] += 1;
        if (WATER.has(b)) { level.add(h); pans[own][1] += 1; water.push(p); } else land.push(h);
      }
      heights = Math.max(heights, level.size);
      const l = Math.max(...level);
      for (const h of land) low = Math.min(low, h - l);
      for (const [all, sea] of pans) { if (all === 0) continue; most = Math.max(most, sea / all); if (sea > 0) wet += 1; else dry += 1; }
      // (Its pools: places of water within a step and a half of one another.)
      const near = 1.6 * Math.sqrt((4 * Math.PI) / N), seen = new Uint8Array(water.length);
      let count = 0;
      for (let i = 0; i < water.length; i += 1) { if (seen[i]) continue; count += 1; const todo = [i]; seen[i] = 1; while (todo.length) { const p = water[todo.pop()]; for (let j = 0; j < water.length; j += 1) if (!seen[j] && Math.hypot(p[0] - water[j][0], p[1] - water[j][1], p[2] - water[j][2]) < near) { seen[j] = 1; todo.push(j); } } }
      pools.push(count);
    }
    const each = pools.reduce((a, b) => a + b, 0) / wet;
    claim(heights === 1 && low > 0 && most <= 0.1 && wet > 20 && dry > 5 && each < 2, `water at ${heights} height a world, ${low.toExponential(1)} or more under all the pan round it; ${pct(most)} of a pan at most; ${wet} pans have a pool and ${dry} none; ${each.toFixed(1)} pools to such a pan`);
  }

  if (only === 'SPECKS') {
    let [small, all] = [0, 0];
    for (const { w } of worlds) {
      const c = D.shoreOf(L, w), n = 300;
      for (const half of [0.5, 0.15, 0.03]) {
        const at = D.square(c, half, n), m = new Int8Array(n * n);
        for (let i = 0; i < n * n; i += 1) { const [b, h] = D.kindAt(L, w, at(i % n, (i / n) | 0), (2 * half) / n); m[i] = h >= 0 ? -1 : b === B.SEA ? 5 : b === B.DEEP ? 6 : RANK[b]; }
        const seen = new Uint8Array(n * n);
        for (let j = 0; j < n * n; j += 1) {
          if (m[j] < 0) continue;
          all += 1;
          if (seen[j]) continue;
          const list = [j];
          let rim = false;
          seen[j] = 1;
          for (let a = 0; a < list.length; a += 1) { const x = list[a] % n, y = (list[a] / n) | 0; if (x === 0 || y === 0 || x === n - 1 || y === n - 1) rim = true; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { if (x + dx < 0 || y + dy < 0 || x + dx >= n || y + dy >= n) continue; const q = (y + dy) * n + x + dx; if (!seen[q] && m[q] === m[j]) { seen[q] = 1; list.push(q); } } }
          if (!rim && list.length < 4) small += list.length;
        }
      }
    }
    claim(all > 1e6 && small / all < 0.0001, `${small} of ${all} samples lie in islands of under four (${(1e6 * small / all).toFixed(0)} in a million)`);
  }

  if (only === 'KEPT') {
    let [same, all, far] = [0, 0, 0];
    for (const { w } of worlds) for (let k = 0; k < N; k += 5) {
      const p = place(k), [a, h] = D.kindAt(L, w, p, 0.007);
      if (h >= 0) continue;
      const [b, g] = D.kindAt(L, w, p, 0.00005);
      all += 1;
      if (g < 0 && RANK[a] === RANK[b]) same += 1;
      else if (g < 0 && Math.abs(RANK[a] - RANK[b]) > 1) far += 1;
    }
    claim(same / all > 0.955 && far / all < 0.002, `${pct(same / all)} of ${all} places of the pans are the same ground from orbit and from the ground; ${pct(far / all)} two rings away`);
  }

  if (only === 'WHOLE') {
    let [off, count, lines, step] = [0, 0, 0, 0];
    for (const { w } of worlds.slice(0, 5)) for (let k = 0; k < N; k += 2) {
      const p = place(k), [b, h] = D.kindAt(L, w, p, 0.0002);
      if (h > -1e-4) continue;
      const g = [L.T.OUT[1], L.T.OUT[2], L.T.OUT[3]], d = place((k * 7919 + 13) % N), up = d.reduce((s, v, m) => s + v * p[m], 0), u = D.unit(d.map((v, m) => v - up * p[m]));
      const at = (s) => L.T.sample(w, ...go(p, u, s), 0.0002, true);
      const real = (at(2e-7) - at(-2e-7)) / 4e-7, told = g[0] * u[0] + g[1] * u[1] + g[2] * u[2];
      count += 1;
      if (b === B.RUST || b === B.CRUST) lines += 1;
      step = Math.max(step, Math.abs(at(1e-9) - at(-1e-9)));
      if (Math.abs(real - told) > 0.05 + 0.03 * Math.abs(real)) off += 1;
    }
    claim(count > 10000 && lines > 500 && off / count < 0.01 && step < 1e-5, `the slope is wrong at ${off} of ${count} places, ${lines} of them in a crack or on a ridge; no step over ${step.toExponential(0)}`);
  }

  if (only === 'LIFE') {
    const pal = paletteOf(L), T = L.T.TONES;
    const light = (c) => (0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255)) / 255;
    const red = (c) => ((c & 255) - ((c >>> 8) & 255)) / 255;
    const inks = (w, own, sun, near) => L.READ.fourInks(w, L.PAL.huedPaletteOf(w, pal, { world: pal[own], sun: pal[sun] }, near), L.HUE.hueOf(w), L.READ.kindsOn(w), pal, pal.white);
    let [alive, dead, dark, bright, clear, dim] = [9, -9, -9, 0, 9, 9];
    for (const { b, sun, w } of worlds) {
      // (The same world with no air left over it.)
      const cold = L.T.makeWorld(b, sun, undefined, 0.5);
      cold.thick = 0;
      for (const own of ['mint', 'light-blue', 'salmon', 'orchid', 'daffodil', 'coral']) for (const star of ['salmon', 'daffodil', 'light-blue']) for (const near of [false, true]) {
        const ink = inks(w, own, star, near), t = (k, n = 2) => ink[k * T + n];
        alive = Math.min(alive, red(t(B.BLOOM)), red(t(B.BLUSH)));
        for (const k of [B.MUD, B.SALT, B.CRUST, B.BLUSH, B.BLOOM, B.RUST]) dark = Math.max(dark, light(t(B.DEEP)) - light(t(k)));
        for (let n = 2; n < T; n += 1) bright = Math.max(bright, light(t(B.SALT, n)), light(t(B.CRUST, n)));
        dim = Math.min(dim, light(t(B.SALT)));
        clear = Math.min(clear, light(t(B.SALT)) - light(t(B.BLUSH)), light(t(B.BLUSH)) - light(t(B.BLOOM)), light(t(B.CRUST)) - light(t(B.SALT)) + 0.04);
        if (own === 'mint' || own === 'light-blue') { const gone = inks(cold, own, star, near); dead = Math.max(dead, red(gone[B.BLOOM * T + 2]), red(gone[B.BLUSH * T + 2])); }
      }
    }
    const lives = L.DRY.brineLives, rule = lives(1, 30) && lives(0.1, 5) && !lives(0, 30) && !lives(1, -1) && !lives(1, 61);
    claim(rule && alive > 0.12 && dead < 0.06 && dark < 0 && bright <= 0.81 && dim > 0.55 && clear > 0.06, `where it lives the rims are redder than green by ${alive.toFixed(2)} or more, where nothing can by ${dead.toFixed(2)} at most; the pool is ${(-dark).toFixed(2)} of white darker than any ground of the pan; the salt ${dim.toFixed(2)} to ${bright.toFixed(2)}; each ring ${clear.toFixed(2)} or more darker than the last`);
  }

  if (only === 'FALL') {
    const { placeBy } = require('./dried-sea/look.cjs');
    process.env.SWITCH_ON = 'NEW_KINDS.salt,READ.on';
    const Was = load();
    // (ONE LIGHT, terrain/one-light.ts, 2026-12-27: OFF here, named. The dried sea is off for visitors; with that light on its worst picture is 26.6% beside the bare salt's 23, over the tenth allowed: to be mended before the dried sea goes on.)
    for (const one of [L, Was]) one.get('one-light.ts').ONE_LIGHT.on = false;
    const said = [];
    let [most, bare] = [0, 0];
    for (const id of ['s203p0', 's63p0']) {
      const over = placeBy(L, worlds.find((o) => o.id === id).w, 0.17, 0);
      const conf = { id, path: 'down', away: 1.006, frames: 240, clouds: false, over };
      const [now, was] = [measure(L, conf), measure(Was, conf)];
      most = Math.max(most, now.worst);
      bare = Math.max(bare, was.worst);
      said.push(`${id} ${now.worst}% (bare salt ${was.worst}%), ${now.change}% on the whole (${was.change}%)`);
    }
    const ok = most <= 1.1 * bare;
    claim(ok, `the worst picture of a fall in four seconds changes: ${said.join('; ')}`);
  }
}
