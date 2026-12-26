// WHO LIVES WHERE (Luke, 2026-12-23: "i want a way of terrain gen that accounts for natural structures and biology and ecosytems"; docs/lanes/who-lives-where/).
// Files it reads and plants on (named in full so checks:changed picks it up): app/lib/backdrops/starfieldplus/terrain/grown/life.ts, grown/water.ts, biome.ts,
// tiles.ts, rivers.ts, planet.ts, bake-thread.ts. All of it with the switch on, but for OFF.
//   AIMED   every plant's target text is still in its file
//   LOADS   whichever of the terrain's files a page asks for first, none reads another's name before it is made (a browser stops dead there: the whole page went)
//   OFF     the switch is off as it ships, and a world made so holds nothing of this
//   SAME    the same place is the same kind from orbit (tiles 3 deep) to the ground (8 deep), but for a border's width (the one kind is there within a sample of orbit's, or the other is): 95% of the land at least, 85% in the very sample
//   RIVER   along a river from wet hills through dry warm land 75% of the banks at least are green; ten widths away (with no other stream near enough) 6% at most
//   WIDTH   the green along a great river is at least 2.2 times as wide as along a brook, and a fifth of it at least, at its edge, is grass
//   HIGH    ground beside such a river but high over it lives by its rain alone: 15% green at most (such places are few: this land has no deep valleys yet)
//   FED     a river that only ever drained dry land waters nothing
//   RANGE   a range with a wet and a dry side has woods on the one and few on the other
//   TREES   where it rains woods hold the warm ground and end at one warmth: none under 5 degrees of frost
//   REED    reed lies low by its water, on flat ground, and there is some
//   CRUMBS  patches of life under 4 samples (which can nowhere be two samples wide both ways): 1% of the land at most from orbit, 0.4% nearer
//   STAYS   seas on every world, and airless, volcanic and metal worlds, are what they were with the switch off
//   WET     a hillside where it rains is not bare: over 5 degrees and short of rock's own steepness 3% at most (ocean worlds, whose hills are the steepest)
//   SEAM    two tiles side by side, over the edge of a face too, agree on every sample they share
//   THREAD  a tile baked by a helper thread, its net come by message, is the page's to the bit
//   THAW    no lake or river is ice where the ground is over 2 degrees
// Run: node Temp/check-who-lives-where.cjs [--plants: every plant, four at a time]
const path = require('node:path');
const { spawn } = require('node:child_process');
const { load, worldOf, text, TERRAIN } = require('./terrain-readable/lib.cjs');
const { grower, crumbs } = require('./who-lives-where/measure.cjs');
const { places } = require('./who-lives-where/places.cjs');

const [LIFE, WATER] = ['grown/life.ts', 'grown/water.ts'];
const PLANTS = [
  { n: 1, red: 'SAME', what: 'the ragged edges go by how near one looks', at: [[LIFE, 'x * f + 17.3 * k', 'x * f + 400 * fp + 17.3 * k'], [LIFE, 'let much = RAG.much;', 'let much = 0.9;']] },
  { n: 2, red: 'RIVER', what: 'streams water nothing', at: [[WATER, 'if (near > HERE.stream) HERE.stream = near;', '']] },
  { n: 3, red: 'RIVER', what: 'streams water the plain they cross', at: [[WATER, 'const REACH_MOST = 0.0115;', 'const REACH_MOST = 0.06;'], [WATER, 'const REACH = 0.0008;', 'const REACH = 0.06;']] },
  { n: 4, red: 'HIGH', what: 'the height over water set flat', at: [[WATER, 'HERE.up = Math.max(0, h - level);', 'HERE.up = 0;']] },
  { n: 5, red: 'FED', what: 'every river as well fed', at: [[WATER, 'smooth(FED_NONE, FED_FULL, flow[c] / land[c])', '1']] },
  { n: 6, red: 'RANGE', what: 'the same rain everywhere', at: [['biome.ts', 'CLIMATE[0], CLIMATE[1], slope, water', 'CLIMATE[0], 0.4, slope, water']] },
  { n: 7, red: 'TREES', what: 'warmth taken at the height of the sea', at: [['biome.ts', 'CLIMATE[0], CLIMATE[1], slope, water', 'CLIMATE[0] + LAPSE * h, CLIMATE[1], slope, water']] },
  { n: 8, red: 'REED', what: 'reed stands on any slope, by any water', at: [[LIFE, 'steep: FLAT,', 'steep: 0.3,'], [LIFE, 'const BANK_WET = 0.7;', 'const BANK_WET = 2;']] },
  { n: 9, red: 'CRUMBS', what: 'crumbs left lying', at: [['tiles.ts', 'if (w.grown) tidy(t.biome,', 'if (w.seed === -1.5) tidy(t.biome,']] },
  { n: 10, red: 'STAYS', what: 'life asked before the volcanoes', at: [['biome.ts', "  } else if (w.kind === 'volcanic') {", "  } else if (w.grown) return BIOME[lives(w, x, y, z, CLIMATE[0], CLIMATE[1], slope, water)];\n  else if (w.kind === 'volcanic') {"]] },
  { n: 11, red: 'SEAM', what: "crumbs on a tile's edge swept too", at: [[LIFE, 'outside = past;', 'outside = null;'], [LIFE, 'if (kind === FACE_END) blind = true;', 'if (kind === FACE_END) blind = false;']] },
  { n: 12, red: 'THREAD', what: "a helper's net comes without its rain", at: [['bake-thread.ts', 'delete data.noise;\n      const transfer', 'delete data.noise;\n      delete data.fed;\n      const transfer']] },
  { n: 13, red: 'THAW', what: 'water on moss always ice', at: [['biome.ts', "if (!FROZEN.has(b) || !w.grown || b !== BIOME.TUNDRA)", 'if (b >= 0)']] },
  { n: 14, red: 'OFF', what: 'a world grown whatever the switch says', at: [['planet.ts', 'grown: GROWN.on,', 'grown: true,']] },
  { n: 16, red: 'WET', what: 'a wet shore drowns the woods on its slopes', at: [[LIFE, 'const kept = shore <= 1 ?', 'const kept = shore <= 9 ?']] },
  { n: 17, red: 'LOADS', what: 'a number of rivers.ts read as the files load', at: [[WATER, 'const FED_NONE = 0.02;', 'const FED_NONE = 0.02 + 0 * RIVER_SHOW;']] },
  { n: 18, red: 'WIDTH', what: 'a brook as wide as a river', at: [[WATER, 'const REACH = 0.0008;', 'const REACH = 0.0105;']] },
  { n: 19, red: 'WIDTH', what: 'no step of grass between the wood and the bare ground', at: [[WATER, 'const GRASS = 0.28;', 'const GRASS = 0;']] },
  { n: 15, red: 'WET', what: 'slopes taken three times as steep', at: [[LIFE, '/ (w.eight ? 3 : 1);', ';']] },
];
const PLANT = Number(process.env.WHERE_PLANT ?? 0);

if (process.argv.includes('--plants')) {
  (async () => {
    let bad = 0;
    let next = 0;
    const one = (p) => new Promise((done) => {
      const c = spawn(process.execPath, [__filename], { env: { ...process.env, WHERE_PLANT: String(p.n), WHERE_ONLY: p.red } });
      let out = '';
      c.stdout.on('data', (d) => (out += d));
      c.stderr.on('data', (d) => (out += d));
      c.on('close', () => {
        const red = out.split('\n').filter((l) => l.startsWith(`FAIL ${p.red}`));
        if (red.length === 0) bad += 1;
        console.log(`PLANT ${p.n} (${p.what}): ${red.length > 0 ? 'red as wanted' : 'NOT RED'}\n    ${(red[0] ?? out.trim().split('\n').pop() ?? '').slice(0, 260)}`);
        done();
      });
    });
    await Promise.all(Array.from({ length: 4 }, async () => { while (next < PLANTS.length) await one(PLANTS[next++]); }));
    console.log(bad === 0 ? 'check-who-lives-where --plants: every plant turned its claim red' : `${bad} plant(s) did not`);
    process.exit(bad === 0 ? 0 : 1);
  })();
} else {
  const only = process.env.WHERE_ONLY;
  let failed = 0;
  const claim = (name, ok, said) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${said}`); if (!ok) failed += 1; };
  const wants = (name) => only === undefined || only === name;
  for (const p of PLANTS) for (const [file, from] of p.at) if (!text(path.join(TERRAIN, file)).includes(from)) claim('AIMED', false, `plant ${p.n}: its text is gone from ${file}: ${from.slice(0, 60)}`);
  if (failed === 0) claim('AIMED', true, `${PLANTS.length} plants, each text in its file`);
  if (wants('LOADS')) {
    const plants = PLANTS.find((p) => p.n === PLANT)?.at ?? [];
    const ts = require('typescript');
    const fs = require('node:fs');
    const js = new Map();
    const early = new Set();
    /** The files as a browser runs them: a name asked of a file still loading, not made yet, is a stop. */
    const enter = (first) => {
      const cache = new Map();
      const run = (file) => {
        const had = cache.get(file);
        if (had !== undefined) return had.seen;
        if (!js.has(file)) {
          let source = text(file);
          for (const [f, from, to] of plants) if (file === path.join(TERRAIN, f)) source = source.split(from).join(to);
          js.set(file, ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText);
        }
        const mod = { exports: {} };
        const one = { loading: true, seen: null };
        one.seen = new Proxy(mod.exports, { get: (o, k) => { if (one.loading && typeof k === 'string' && k !== '__esModule' && o[k] === undefined) early.add(`${path.basename(file)} ${k}, coming in by ${path.basename(first)}`); return o[k]; } });
        cache.set(file, one);
        new Function('module', 'exports', 'require', js.get(file))(mod, mod.exports, (spec) => {
          const base = path.resolve(path.dirname(file), spec);
          return run([`${base}.ts`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f)));
        });
        one.loading = false;
        return one.seen;
      };
      run(first);
    };
    const all = ['', 'grown'].flatMap((d) => fs.readdirSync(path.join(TERRAIN, d)).filter((f) => f.endsWith('.ts') && !/boot|worker/.test(f)).map((f) => path.join(TERRAIN, d, f)));
    for (const file of all) { try { enter(file); } catch (e) { early.add(`${path.basename(file)}: ${e.message}`); } }
    claim('LOADS', all.length > 20 && early.size === 0, early.size === 0 ? `each of ${all.length} files first, nothing read too early` : [...early].slice(0, 3).join('; '));
  }
  const L = load({ plants: PLANTS.find((p) => p.n === PLANT)?.at ?? [] });
  const B = L.T.BIOME;
  // (THIRST=1: seen from afar grass and bare ground by turns are one in-between kind, thirst.ts: it is either of the two.)
  const alike = (a, b) => a === b || L.G_BELTS.some(([k, green, bare]) => (k === a && (b === green || b === bare)) || (k === b && (a === green || a === bare)) || (L.G_BELTS.some(([o, g]) => o === b && g === green) && k === a));
  const GREEN = new Set([B.GRASS, B.SAVANNA, B.FOREST, B.BOREAL, B.JUNGLE, B.WETLAND]);
  const WOODS = new Set([B.FOREST, B.BOREAL, B.JUNGLE]);
  const pct = (a, b) => `${((100 * a) / Math.max(1, b)).toFixed(1)}%`;

  if (wants('OFF')) {
    const shipped = L.LIFE.GROWN.on;
    const { w } = worldOf(L, 'temperate', 0);
    const net = L.T.makeRivers(w);
    claim('OFF', shipped === false && w.grown === false && net.over.length + net.away.length + net.fed.length === 0, `the switch ships ${shipped ? 'ON' : 'off'}; a world made then is ${w.grown ? 'grown' : 'as it was'}, its river net carries ${net.over.length + net.away.length + net.fed.length} numbers more`);
  }
  L.LIFE.GROWN.on = true;
  // (THIRST=1: every claim again with thirst.ts's switch on too.)
  if (process.env.THIRST === '1') L.LIFE.GROWN.thirst.on = true;
  const made = new Map();
  const grown = (kind, nth) => {
    const key = `${kind}:${nth}`;
    if (!made.has(key)) {
      const { w } = worldOf(L, kind, nth);
      const got = places(L, w);
      made.set(key, { w, ...got, g: grower(L, w, got.net) });
    }
    return made.get(key);
  };
  const kindOf = (w, net, p, fp = 0.002) => {
    const h = L.T.sample(w, ...p, L.T.BIOME_FOOTPRINT, true);
    const slope = L.T.slopeOfOut() * 3;
    const fine = L.T.sample(w, ...p, fp, false);
    const water = L.WATER.waterAt(w, net, ...p, fine, fp);
    return { h: fine, slope, up: water === null ? 1 : water.up, stream: water === null ? 0 : water.stream, still: water === null ? 0 : Math.max(water.sea, water.lake), kind: L.T.biomeAt(w, ...p, fine, slope, 0.5, water), calm: h };
  };
  const pts = L.T.fibonacci(20000);
  const at = (n) => [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
  const climate = (w, p, h = 0) => { L.T.climateAt(w, ...p, h); return [L.T.CLIMATE[0], L.T.CLIMATE[1]]; };

  if (wants('SAME')) {
    let ok = true;
    const said = [];
    for (const [kind, nth] of [['temperate', 0], ['temperate', 14], ['temperate', 1], ['eye', 0]]) {
      const { w, net, g } = grown(kind, nth);
      let n = 0; let same = 0; let near = 0;
      const P = new Float64Array(3);
      for (let k = 0; k < 20000 && n < 260; k += 41) {
        L.TL.faceOf(...at(k));
        const [f, a, b] = L.TL.FA;
        const [ra, rb] = [Math.round(a * 64) / 64, Math.round(b * 64) / 64];
        if (Math.abs(ra) > 0.98 || Math.abs(rb) > 0.98) continue;
        L.TL.facePoint(f, ra, rb, P);
        const p = [...P];
        const close = g.at(...p, 8);
        // (Water and the shore's sand are the rivers' and the sea's to place.)
        if (L.T.isSea(close) || close === B.SAND) continue;
        const orbit = g.at(...p, 3);
        if (L.T.isSea(orbit) || orbit === B.SAND) continue;
        n += 1;
        if (alike(orbit, close)) { same += 1; near += 1; continue; }
        let found = false;
        for (let dy = -1; dy <= 1 && !found; dy += 1) for (let dx = -1; dx <= 1 && !found; dx += 1) { L.TL.facePoint(f, ra + dx / 64, rb + dy / 64, P); found = alike(g.at(...P, 3), close) || alike(g.at(...P, 8), orbit); }
        if (found) near += 1;
      }
      void net; void w;
      if (near / n < 0.95 || same / n < 0.85) ok = false;
      said.push(`${kind} ${nth} ${pct(near, n)} (the very sample ${pct(same, n)})`);
    }
    claim('SAME', ok, `the ground's kind there from orbit within a border: ${said.join(', ')}`);
  }
  if (wants('RIVER') || wants('HIGH') || wants('FED') || wants('WIDTH')) {
    const wide = { brook: [], river: [], wood: 0, grass: 0 };
    const bank = [0, 0]; const far = [0, 0]; const high = [0, 0]; const poor = [0, 0];
    for (const [kind, nth] of (wants('RIVER') || wants('HIGH') || wants('WIDTH') ? [2, 4, 9, 10, 12, 13, 14, 17, 36, 43, 48, 51, 0, 5, 7, 24, 26, 28, 42, 45, 53] : [2, 4, 7, 9, 12, 13, 17, 24, 25, 36, 42, 45, 51, 53]).map((nth) => ['temperate', nth])) {
      const { w, net } = grown(kind, nth);
      const P = net.P;
      // (How much rain fed each cell's water, counted here and not taken from the net's own answer.)
      const land = new Float64Array(net.area);
      for (let n = net.orderN - 1; n >= 0; n -= 1) if (net.down[net.order[n]] >= 0) land[net.down[net.order[n]]] += land[net.order[n]];
      const poorly = (c) => net.flow[c] / land[c] < 0.045;
      for (let c = 0; c < net.cells; c += 1) {
        const d = net.down[c];
        if (d < 0 || net.height[c] < 0 || net.height[d] < 0 || net.lake[c] || net.lake[d] || net.flow[c] < (poorly(c) ? 4 : 6)) continue;
        const mid = [0, 1, 2].map((i) => (P[c * 3 + i] + P[d * 3 + i]) / 2);
        const [t, rain] = climate(w, mid);
        if (rain > (poorly(c) ? 0.13 : 0.1) || t < 7 || t > 38) continue;
        const width = L.T.RIVER_WIDTH * Math.sqrt(net.flow[c]);
        // Where its bent line runs: the place that the bends move onto it.
        const L2 = Math.hypot(...mid);
        const on = mid.map((v) => v / L2);
        const p = [...on];
        for (let k = 0; k < 12; k += 1) { L.R.meander(net, ...p, 0.004); for (let i = 0; i < 3; i += 1) p[i] = p[i] * 0.4 + 0.6 * (on[i] - L.R.DISP[i]); const m = Math.hypot(...p); for (let i = 0; i < 3; i += 1) p[i] /= m; }
        const e = [P[d * 3] - P[c * 3], P[d * 3 + 1] - P[c * 3 + 1], P[d * 3 + 2] - P[c * 3 + 2]];
        const el = Math.hypot(...e);
        const n = [p[1] * e[2] - p[2] * e[1], p[2] * e[0] - p[0] * e[2], p[0] * e[1] - p[1] * e[0]].map((v) => v / el);
        for (const s of [-1, 1]) {
          const q = (o) => { const v = p.map((x, i) => x + n[i] * s * o); const m = Math.hypot(...v); return v.map((x) => x / m); };
          const b = kindOf(w, net, q(width));
          if (b.h < 0.004) continue;
          if (poorly(c)) { poor[0] += 1; if (GREEN.has(b.kind)) poor[1] += 1; continue; }
          if (net.fed[c] < 0.7) continue;
          if (b.up < 0.03 && b.slope < 0.03) { bank[0] += 1; if (GREEN.has(b.kind)) bank[1] += 1; }
          // Ten widths away, by land as dry, with no other stream near enough to water it and no shore.
          if (wants('WIDTH') && (net.flow[c] < 12 || net.flow[c] > 70)) {
            // How far the green goes from the river's middle, a step at a time.
            let g = 0; let grass = 0; let wood = 0;
            for (; g < 60; g += 1) { const v = kindOf(w, net, q(0.0002 * (g + 1))); if (!GREEN.has(v.kind) || v.h < 0.004) break; if (v.kind === B.GRASS || v.kind === B.SAVANNA) grass += 1; else wood += 1; }
            if (g < 59) { wide[net.flow[c] < 12 ? 'brook' : 'river'].push(0.0002 * g); wide.wood += wood; wide.grass += grass; }
          }
          if (!wants('RIVER')) continue;
          const o = 10 * width;
          const z = q(o);
          L.R.meander(net, ...z, 0.004);
          const x = z.map((v, i) => v + L.R.DISP[i]);
          let other = Infinity;
          for (let k = 0; k < net.cells; k += 1) {
            if (net.down[k] < 0 || net.flow[net.down[k]] < 3) continue;
            const dd = (P[k * 3] - x[0]) ** 2 + (P[k * 3 + 1] - x[1]) ** 2 + (P[k * 3 + 2] - x[2]) ** 2;
            if (dd > 0.0025) continue;
            const g = net.down[k];
            const u = [0, 1, 2].map((i) => P[g * 3 + i] - P[k * 3 + i]);
            const tt = Math.min(1, Math.max(0, ((x[0] - P[k * 3]) * u[0] + (x[1] - P[k * 3 + 1]) * u[1] + (x[2] - P[k * 3 + 2]) * u[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2)));
            other = Math.min(other, Math.hypot(...x.map((v, i) => v - P[k * 3 + i] - tt * u[i])) - Math.min(0.0115, 0.0012 + 4 * L.T.RIVER_WIDTH * Math.sqrt(net.flow[g])));
          }
          const y = kindOf(w, net, z);
          if (y.h > 0.004 && y.still === 0 && other > 0 && climate(w, z)[1] < 0.12) { far[0] += 1; if (GREEN.has(y.kind)) far[1] += 1; }
        }
      }
      // High ground close by a stream: forty-eight places round each cell of a well fed one, in three rings.
      if (wants('HIGH')) for (let m = 0; m < net.cells * 48; m += 1) {
        const c = (m / 48) | 0;
        if (net.away[c] > 0 || net.height[c] < 0 || net.lake[c] || net.fed[c] < 0.7) { m += 47; continue; }
        const o = [P[c * 3], P[c * 3 + 1], P[c * 3 + 2]];
        const [t, rain] = climate(w, o);
        if (rain > 0.1 || t < 10 || t > 38) continue;
        const l = Math.hypot(o[0], o[2]);
        const [ca, sa] = [Math.cos, Math.sin].map((of) => (0.0015 + 0.0015 * (((m % 48) / 16) | 0)) * of((m & 15) * 0.3927));
        const e = [o[2] / l, 0, -o[0] / l];
        const p0 = o.map((v, i) => v + e[i] * ca + [-o[1] * o[0] / l, l, -o[1] * o[2] / l][i] * sa);
        const q = Math.hypot(...p0);
        for (let i = 0; i < 3; i += 1) p0[i] /= q;
        const level = net.height[c] - net.over[c];
        const y = kindOf(w, net, p0);
        if (y.h - level < 0.05 || y.slope > 0.14 || climate(w, p0, y.h)[0] < 5) continue;
        // (Beside a stream: were it as low as its water, it would be watered.)
        if (L.WATER.waterAt(w, net, ...p0, Math.max(0, level), 0.002).stream < 0.25) continue;
        high[0] += 1;
        if (GREEN.has(y.kind)) high[1] += 1;
      }
    }
    if (wants('RIVER')) claim('RIVER', bank[0] > 60 && far[0] > 40 && bank[1] / bank[0] >= 0.75 && far[1] / far[0] <= 0.06, `through dry warm land on 21 worlds: of ${bank[0]} places on the banks ${pct(bank[1], bank[0])} green, of ${far[0]} ten widths away ${pct(far[1], far[0])}`);
    if (wants('WIDTH')) {
      const mid = (v) => v.sort((a, b) => a - b)[v.length >> 1] ?? 0;
      const [brook, river] = [mid(wide.brook), mid(wide.river)];
      const step = wide.grass / Math.max(1, wide.wood + wide.grass);
      claim('WIDTH', wide.brook.length > 60 && wide.river.length > 20 && river >= 2.2 * brook && step >= 0.2, `to one side of ${wide.brook.length} brooks ${brook.toFixed(4)} radians of green, of ${wide.river.length} great rivers ${river.toFixed(4)}; ${pct(wide.grass, wide.wood + wide.grass)} of it grass`);
    }
    if (wants('HIGH')) claim('HIGH', high[0] > 15 && high[1] / high[0] <= 0.15, `of ${high[0]} places by a stream in dry land but high over it ${pct(high[1], high[0])} green`);
    if (wants('FED')) claim('FED', poor[0] > 25 && poor[1] / poor[0] <= 0.05, `of ${poor[0]} places on the banks of rivers that drained only dry land ${pct(poor[1], poor[0])} green`);
  }
  if (wants('RANGE')) {
    const n = [0, 0, 0, 0];
    for (const [kind, nth] of [['temperate', 0], ['temperate', 9], ['temperate', 14], ['temperate', 48]]) {
      const { w, net, ranges } = grown(kind, nth);
      for (const r of ranges.filter((v) => v.gap > 0.5 && v.t > 10 && v.t < 34)) {
        const other = r.p.map((v, i) => 2 * v - r.dry[i]);
        const m = Math.hypot(...other);
        const [dry, wet] = [kindOf(w, net, r.dry), kindOf(w, net, other.map((v) => v / m))];
        if (dry.h < 0.004 || wet.h < 0.004) continue;
        n[0] += 1; if (WOODS.has(wet.kind) || wet.kind === B.WETLAND) n[1] += 1;
        n[2] += 1; if (WOODS.has(dry.kind)) n[3] += 1;
      }
    }
    claim('RANGE', n[0] > 100 && n[1] / n[0] >= 0.6 && n[3] / n[2] <= 0.2, `across ${n[0]} places on ranges of 4 worlds: woods on the wet side ${pct(n[1], n[0])}, on the dry ${pct(n[3], n[2])}`);
  }
  if (wants('TREES') || wants('REED')) {
    const warm = [0, 0]; const cold = [0, 0]; const reed = [0, 0];
    for (const [kind, nth] of [['temperate', 0], ['temperate', 1], ['temperate', 14], ['ocean', 0]]) {
      const { w, net } = grown(kind, nth);
      for (let k = 0; k < 20000; k += 2) {
        const p = at(k);
        if (L.T.sample(w, ...p, 0.02, false) < 0) continue;
        const y = kindOf(w, net, p);
        if (y.h < 0.004) continue;
        const [t, rain] = climate(w, p, y.h);
        if (y.kind === B.WETLAND) { reed[0] += 1; if (y.up < 0.05 && y.slope < 0.021 && y.still > 0) reed[1] += 1; }
        if (rain < 0.5 || y.slope > 0.05) continue;
        if (t > 2 && t < 40) { warm[0] += 1; if (WOODS.has(y.kind) || y.kind === B.WETLAND) warm[1] += 1; }
        if (t < -5) { cold[0] += 1; if (WOODS.has(y.kind)) cold[1] += 1; }
      }
    }
    if (wants('TREES')) claim('TREES', warm[0] > 500 && cold[0] > 100 && warm[1] / warm[0] >= 0.9 && cold[1] / cold[0] <= 0.02, `where it rains, of ${warm[0]} places over 2 degrees ${pct(warm[1], warm[0])} are woods or reed, of ${cold[0]} under 5 of frost ${pct(cold[1], cold[0])} woods`);
    if (wants('REED')) claim('REED', reed[0] > 40 && reed[1] / reed[0] >= 0.9, `of ${reed[0]} places of reed ${pct(reed[1], reed[0])} lie low and flat by still water`);
  }
  if (wants('WET')) {
    const n = [0, 0];
    for (const [kind, nth] of [['ocean', 0], ['ocean', 1], ['temperate', 1]]) {
      const { w, net } = grown(kind, nth);
      for (let k = 0; k < 20000; k += 1) {
        const p = at(k);
        if (L.T.sample(w, ...p, 0.02, false) < 0) continue;
        const y = kindOf(w, net, p);
        const [t, rain] = climate(w, p, y.h);
        if (y.h < 0.004 || rain < 0.5 || t < 5 || t > 40 || y.slope < 0.06 || y.slope > 0.24) continue;
        n[0] += 1;
        if (y.kind === B.COLD_DESERT || y.kind === B.HOT_DESERT) n[1] += 1;
      }
    }
    claim('WET', n[0] > 100 && n[1] / n[0] <= 0.03, `of ${n[0]} rainy hillsides ${pct(n[1], n[0])} bare`);
  }
  if (wants('CRUMBS')) {
    let ok = true;
    const said = [];
    for (const [level, most] of [[3, 0.01], [5, 0.004], [7, 0.004]]) {
      let [land, bad] = [0, 0];
      for (const [kind, nth] of [['temperate', 0], ['temperate', 1], ['ocean', 0]]) {
        const { g } = grown(kind, nth);
        const n = 1 << level;
        for (let f = 0; f < 6; f += 1) { const r = level === 3 ? crumbs(L, g, f, 3, 0, 0, 8, L.LIFE.CRUMB) : crumbs(L, g, f, level, (n >> 1) - 2, n >> 2, 4, L.LIFE.CRUMB); land += r.land; bad += r.bad; }
      }
      if (land < 2000 || bad / land > most) ok = false;
      said.push(`tiles ${level} deep ${((100 * bad) / land).toFixed(2)}% of ${land} (${(100 * most).toFixed(1)} at most)`);
    }
    claim('CRUMBS', ok, `land in patches under ${L.LIFE.CRUMB} samples: ${said.join(', ')}`);
  }
  if (wants('STAYS')) {
    const said = [];
    let ok = true;
    for (const [kind, nth] of [['airless', 0], ['volcanic', 0], ['metal', 0], ['temperate', 0], ['ocean', 0], ['ice', 0]]) {
      const pair = [false, true].map((on) => { L.LIFE.GROWN.on = on; const { w } = worldOf(L, kind, nth); const net = L.T.makeRivers(w); L.T.bakeRiversSome(net, Infinity); return grower(L, w, net); });
      const P = new Float64Array(3);
      const { w } = worldOf(L, kind, nth);
      const under = (t, s) => { const [u, v] = [t.a0 + ((s % 17) / 16) * t.side, t.b0 + (((s / 17) | 0) / 16) * t.side]; L.TL.facePoint(t.face, u, v, P); return L.T.sample(w, ...P, L.TL.footprintAt(5, u, v), false) < 0; };
      let n = 0; let moved = 0; let hills = 0;
      for (let k = 0; k < 20000; k += 131) {
        L.TL.faceOf(...at(k));
        const [f, a, b] = L.TL.FA;
        const [x, y] = [a, b].map((v) => Math.min(31, Math.floor(((v + 1) / 2) * 32)));
        const [one, two] = pair.map((g) => g.tile(f, 5, x, y));
        for (let s = 0; s < 289; s += 1) {
          // (The sea by the ground's own height: a river's bed cut under it may be ice or water by the life round it.)
          if (['airless', 'volcanic', 'metal'].includes(kind) || (one.height[s] < 0 && under(one, s))) { n += 1; if (one.biome[s] !== two.biome[s]) moved += 1; }
          if (Math.abs(one.height[s] - two.height[s]) > 0) hills += 1;
        }
      }
      if (moved > 0 || hills > 0 || n < 2000) ok = false;
      said.push(`${kind} ${moved} of ${n}${hills > 0 ? `, ${hills} HEIGHTS` : ''}`);
    }
    L.LIFE.GROWN.on = true;
    claim('STAYS', ok, `samples moved, and no height anywhere: ${said.join(', ')}`);
  }
  if (wants('SEAM')) {
    let [n, off] = [0, 0];
    for (const [kind, nth, level] of [['temperate', 0, 3], ['temperate', 1, 3], ['temperate', 1, 5]]) {
      const { g } = grown(kind, nth);
      const m = 1 << level;
      const P = new Float64Array(3);
      const seen = new Map();
      for (let f = 0; f < 6; f += 1) for (let j = level === 3 ? 0 : 12; j < (level === 3 ? m : 18); j += 1) for (let i = level === 3 ? 0 : 0; i < (level === 3 ? m : 5); i += 1) {
        const t = g.tile(f, level, i, j);
        for (let s = 0; s < 289; s += 1) {
          const [x, y] = [s % 17, (s / 17) | 0];
          if (x !== 0 && y !== 0 && x !== 16 && y !== 16) continue;
          L.TL.facePoint(f, t.a0 + (x / 16) * t.side, t.b0 + (y / 16) * t.side, P);
          const key = [...P].map((v) => Math.round(v * 1e7)).join();
          const was = seen.get(key);
          if (was === undefined) seen.set(key, t.biome[s]);
          else { n += 1; if (was !== t.biome[s]) off += 1; }
        }
      }
    }
    claim('SEAM', n > 5000 && off <= n * 0.0005, `of ${n} samples shared by two tiles ${off} differ`);
  }
  if (wants('THREAD')) {
    const { w } = worldOf(L, 'temperate', 14);
    const page = L.T.makeRivers(w);
    const [first, second] = [L.BAKE.makeBakeHelper(), L.BAKE.makeBakeHelper()];
    for (const h of [first, second]) h(structuredClone({ type: 'init', epoch: 1, world: w, net: page }));
    const { reply } = first({ type: 'rivers', epoch: 1 });
    Object.assign(page, structuredClone(reply).net);
    second(structuredClone({ type: 'netin', epoch: 1, net: reply.net }));
    const own = L.T.makeRivers(w);
    L.T.bakeRiversSome(own, Infinity);
    const alone = grower(L, w, own);
    let [tiles, differ, green] = [0, 0, 0];
    const { rivers } = places(L, w);
    for (const r of rivers.slice(0, 12)) for (const level of [4, 7]) {
      L.TL.faceOf(...r.p);
      const [f, a, b] = L.TL.FA;
      const [i, j] = [a, b].map((v) => Math.floor(((v + 1) / 2) * (1 << level)));
      const t = alone.tile(f, level, i, j);
      for (const h of [first, second]) {
        let got;
        try { got = h({ type: 'job', id: 1, face: f, level, i, j, clock: 0, parentSlope: t.parent.biomeSlope.slice() }).reply; } catch { got = { biome: [], height: [] }; }
        tiles += 1;
        if (!t.biome.every((v, k) => v === got.biome[k]) || !t.height.every((v, k) => v === got.height[k])) differ += 1;
      }
      for (const v of t.biome) if (GREEN.has(v)) green += 1;
    }
    claim('THREAD', tiles >= 20 && green > 100 && differ === 0, `${tiles} tiles along rivers in dry land, ${green} samples of them green: ${differ} differ between a helper and the page`);
  }
  if (wants('THAW')) {
    let [water, ice] = [0, 0];
    for (const [kind, nth] of [['temperate', 0], ['temperate', 1], ['temperate', 14]]) {
      const { w, net } = grown(kind, nth);
      const g = grower(L, w, net);
      const P = new Float64Array(3);
      for (let c = 0; c < net.cells; c += 3) {
        if (net.height[c] < 0 || (!net.lake[c] && net.flow[c] < 30)) continue;
        const p = [net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2]];
        const t0 = climate(w, p, net.filled[c])[0];
        if (t0 < 1 || t0 > 10) continue;
        L.TL.faceOf(...p);
        const [f, a, b] = L.TL.FA;
        const t = g.tile(f, 6, Math.floor((a + 1) * 32), Math.floor((b + 1) * 32));
        for (let s = 0; s < 289; s += 1) {
          if (!L.T.isSea(t.biome[s]) || t.height[s] < 0) continue;
          L.TL.facePoint(f, t.a0 + ((s % 17) / 16) * t.side, t.b0 + (((s / 17) | 0) / 16) * t.side, P);
          if (climate(w, P, t.height[s])[0] < 2) continue;
          water += 1;
          if (t.biome[s] === B.SEA_ICE) ice += 1;
        }
      }
    }
    claim('THAW', water > 300 && ice === 0, `of ${water} samples of lakes and rivers over 2 degrees ${ice} are ice`);
  }
  console.log(failed === 0 ? 'check-who-lives-where: all claims held' : `${failed} claim(s) failed`);
  process.exit(failed === 0 ? 0 : 1);
}
