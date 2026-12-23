// WHICH KINDS OF GROUND LIE BESIDE WHICH, and how large each lies, on the site's own worlds with WHO LIVES WHERE on: what the inks have to tell apart, and from where.
//   node Temp/living-ground/kinds.cjs <a checkout of claude/who-lives-where> [--out folder]
const path = require('node:path'), fs = require('node:fs'); const ROOT = path.resolve(process.argv[2]); const at = process.argv.indexOf('--out'); const OUT = path.resolve(at < 0 ? 'Temp/living-ground/out/pan' : process.argv[at + 1]); fs.mkdirSync(OUT, { recursive: true });
const get = require(path.join(ROOT, 'Temp/terrain-bake2/loader.cjs')).makeLoader(); const SF = path.join(ROOT, 'app/lib/backdrops/starfieldplus'), TR = path.join(SF, 'terrain'); const of = (f) => get(path.join(TR, `${f}.ts`));
const P = of('planet'), Ti = of('tiles'), B = of('biome'), R = of('rivers'), Life = of('grown/life'), Wa = of('grown/water'); Life.GROWN.on = true;
const V = new Float64Array(3), RO = R.makeRiverOut(); const lines = []; const say = (t) => { console.log(t); lines.push(t); };
const NAME = { GRASS: 'grass', SAVANNA: 'hot grass', FOREST: 'broadleaf', JUNGLE: 'rainforest', BOREAL: 'needle', WETLAND: 'reed', TUNDRA: 'moss', SAND: 'sand', DUNES: 'sand', HOT_DESERT: 'bare', COLD_DESERT: 'bare', ROCK: 'rock', SNOW: 'snow', ICE: 'ice', SALT: 'salt', DEEP: 'sea', SEA: 'sea', SHELF: 'shallows', SEA_ICE: 'sea ice' };
const nameAt = (w, net, x, y, z, fp) => {
  P.sample(w, x, y, z, B.BIOME_FOOTPRINT, true); const slope = B.slopeOfOut() * (w.eight ? 3 : 1); const h = P.sample(w, x, y, z, fp, true); const water = Wa.waterAt(w, net, x, y, z, h, fp);
  const b = B.BIOME_NAMES[B.biomeAt(w, x, y, z, h, slope, 0.5, water)]; const rain = B.CLIMATE[1];
  if (h >= 0 && net.active) { R.riverAt(net, x, y, z, fp, RO); if (RO.river > 0.5 || RO.lake > 0.5) return b === 'SNOW' || b === 'ICE' ? 'ice' : 'fresh water'; }
  if (b === 'HOT_DESERT' || b === 'COLD_DESERT') { const g = Life.groundOf(rain * 1.25, (slope * (2.35e-4 / 0.0012)) / (w.eight ? 3 : 1), water ?? { stream: 0, lake: 0, sea: 0, up: 1, fp: 1 }); return g.wet > 0.14 ? 'crust' : 'bare'; }
  return NAME[b] ?? b;
};
const worlds = { temperate: [], ocean: [], desert: [] }, want = { temperate: 14, ocean: 4, desert: 6 }; const all = {};
for (const s of get(path.join(SF, 'bodies.ts')).makeBodies(get(path.join(SF, 'universe.ts')).makeUniverse())) for (const b of s.bodies) { if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue; const k = P.worldBasics(b, s.suns[0]).kind; const t = (all[k] ??= { n: 0, heat: [0, 0, 0, 0, 0] }); t.n += 1; const h = s.suns[0].heat; t.heat[h < 0.1 ? 0 : h < 0.2 ? 1 : h < 0.5 ? 2 : h < 0.75 ? 3 : 4] += 1; if (worlds[k] && worlds[k].length < want[k]) worlds[k].push(P.makeWorld(b, s.suns[0])); }
say('WORLDS by kind, and by their sun\'s heat (under 0.1 | to 0.2 | to 0.5 | to 0.75 | over): ' + Object.entries(all).map(([k, v]) => `${k} ${v.n} (${v.heat.join(' ')})`).join('; '));
const LOOKS = [['GLOBE, 0.012 radians a cell', 0.012, 0], ['COUNTRY, 0.001', 0.001, 26], ['VALLEY, 0.0002', 0.0002, 26]]; const N = 56;
for (const kind of Object.keys(worlds)) {
  const got = LOOKS.map(() => ({ n: {}, pair: {}, run: {}, land: 0, edges: 0, inks: [] }));
  for (const w of worlds[kind]) {
    const net = R.makeRivers(w); while (!R.bakeRiversSome(net, 1000));
    const pts = P.fibonacci(4000); let turn = 0;
    for (const [l, [, fp, many]] of LOOKS.entries()) {
      const g = got[l]; const wins = many === 0 ? [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.71, 0], [0.7, -0.71, 0]] : []; for (let tries = 0; many > 0 && wins.length < many && tries < 4000; tries += 1) { const k = (turn = (turn + 1597) % 4000); const q = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]]; if (Math.abs(q[1]) < 0.93 && P.sample(w, ...q, 0.01, false) > 0.004) wins.push(q); }
      for (const c of wins) {
        const L = Math.hypot(c[0], c[2]) || 1, e = [c[2] / L, 0, -c[0] / L], n = [c[1] * e[2], c[2] * e[0] - c[0] * e[2], -c[1] * e[0]]; const map = []; const here = {};
        for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) { const u = (x - N / 2) * fp, v = (y - N / 2) * fp; let q = c.map((o, m) => o + e[m] * u + n[m] * v); const k = Math.hypot(...q); q = q.map((o) => o / k); const a = nameAt(w, net, q[0], q[1], q[2], fp); map.push(a); if (a !== 'sea' && a !== 'shallows' && a !== 'sea ice') { g.n[a] = (g.n[a] ?? 0) + 1; g.land += 1; here[a] = (here[a] ?? 0) + 1; } }
        g.inks.push(Object.values(here).filter((v) => v > 0.02 * N * N).length);
        for (let y = 0; y < N; y += 1) { let start = 0; for (let x = 1; x <= N; x += 1) if (x === N || map[y * N + x] !== map[y * N + x - 1]) { if (start > 0 && x < N) (g.run[map[y * N + x - 1]] ??= []).push(x - start); start = x; } }
        for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) for (const j of [x + 1 < N ? y * N + x + 1 : -1, y + 1 < N ? (y + 1) * N + x : -1]) if (j >= 0 && map[j] !== map[y * N + x]) { const p = [map[j], map[y * N + x]].sort().join(' | '); if (p === 'sea | shallows') continue; g.pair[p] = (g.pair[p] ?? 0) + 1; g.edges += 1; }
      }
    }
  }
  for (const [l, [name]] of LOOKS.entries()) { const g = got[l]; const mid = (a) => { const s = [...(a ?? [])].sort((p, q) => p - q); return s[s.length >> 1] ?? 0; };
    say(`\n${kind.toUpperCase()}, ${worlds[kind].length} worlds, ${name}: kinds over 2% in a view ${mid(g.inks)}`);
    say('  share of land (and the middle width of a piece, cells): ' + Object.entries(g.n).sort((a, b) => b[1] - a[1]).filter((v) => v[1] > 0.004 * g.land).map(([k, v]) => `${k} ${(100 * v / g.land).toFixed(0)}% (${mid(g.run[k])})`).join(', '));
    say('  borders: ' + Object.entries(g.pair).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${(100 * v / g.edges).toFixed(0)}%`).join(', ')); }
  fs.writeFileSync(path.join(OUT, 'kinds.txt'), lines.join('\n'));
}
