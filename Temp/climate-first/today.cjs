/** HOW MUCH THE NAMES HOLD THE CLIMATE TODAY: over a thousand worlds with ground (every one of the plain universe, the rest of a second), how many are held by a limit, which kinds, by how many degrees. node Temp/climate-first/today.cjs */
const path = require('node:path'); const { makeLoader, TERRAIN } = require('../terrain-bake2/loader.cjs'); const SF = path.join(TERRAIN, '..');
const get = makeLoader(); const P = get(path.join(TERRAIN, 'planet.ts')), U = get(path.join(SF, 'universe.ts')), Bo = get(path.join(SF, 'bodies.ts'));
const LIMIT = { temperate: [8, 20], ocean: [10, 22], desert: [22, 40], ice: [-40, -14], volcanic: [30, 80] }; // (As biome.ts KIND_HEAT has them.)
const text = require('node:fs').readFileSync(path.join(TERRAIN, 'biome.ts'), 'utf8'); for (const [k, [a, b]] of Object.entries(LIMIT)) if (!text.includes(`  ${k}: [${a}, ${b}],`)) throw new Error(`the limits have changed: ${k}`);
const worlds = []; for (const [seed, bodySeed] of [[undefined, undefined], [2718, 2729]]) for (const s of Bo.makeBodies(U.makeUniverse(seed), bodySeed)) for (const b of s.bodies) if (b.moon === -1 && b.kind !== 'gas' && b.kind !== 'anomaly' && worlds.length < 1000) worlds.push({ ...P.worldBasics(b, s.suns[0], seed), radius: b.radius, plain: seed === undefined });
const kinds = {}; const rows = {}; const all = [];
for (const w of worlds) {
  kinds[w.kind] = (kinds[w.kind] ?? 0) + 1; const lim = LIMIT[w.kind]; if (lim === undefined) continue;
  const t = 14 + 38 * Math.log2(w.light) + 10 * (w.thick - 0.5); const off = t < lim[0] ? lim[0] - t : t > lim[1] ? lim[1] - t : 0;
  (rows[w.kind] ??= []).push({ t, off }); all.push(off);
}
const mid = (l) => { const s = [...l].sort((a, b) => a - b); return s.length === 0 ? 0 : s[Math.floor(s.length / 2)]; }; const say = (name, offs, extra = '') => { const held = offs.filter((o) => o !== 0), warmed = held.filter((o) => o > 0), cooled = held.filter((o) => o < 0); console.log(`| ${name} | ${offs.length} | ${held.length} (${Math.round((100 * held.length) / offs.length)} in 100) | ${warmed.length}, middle ${mid(warmed).toFixed(0)}, most ${Math.max(0, ...warmed).toFixed(0)} | ${cooled.length}, middle ${(-mid(cooled)).toFixed(0)}, most ${(-Math.min(0, ...cooled)).toFixed(0)} | ${held.filter((o) => Math.abs(o) > 10).length} |${extra}`); };
console.log(`${worlds.length} worlds (${worlds.filter((w) => w.plain).length} of the plain universe): ${JSON.stringify(kinds)}`);
console.log('| kind | worlds with air | held by its limit | warmed by it, degrees | cooled by it, degrees | by more than 10 |\n|---|---|---|---|---|---|');
for (const k of Object.keys(LIMIT)) if (rows[k]) say(k, rows[k].map((r) => r.off)); say('all', all);
const ts = Object.values(rows).flat().map((r) => r.t).sort((a, b) => a - b); console.log('by light and air alone, degrees:', [0.05, 0.25, 0.5, 0.75, 0.95].map((q) => ts[Math.floor(q * ts.length)].toFixed(0)).join(' '));
const lights = worlds.map((w) => w.light).sort((a, b) => a - b); console.log('light, tenths:', [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.999].map((q) => lights[Math.floor(q * lights.length)].toFixed(2)).join(' '), '· at the floor 0.08:', lights.filter((l) => l <= 0.08).length, '· at the top 3:', lights.filter((l) => l >= 3).length);
const thick = {}; for (const w of worlds) thick[w.thick.toFixed(2)] = (thick[w.thick.toFixed(2)] ?? 0) + 1; console.log('air:', JSON.stringify(thick)); const r = worlds.map((w) => w.radius).sort((a, b) => a - b); console.log('radius:', [0, 0.25, 0.5, 0.75, 0.999].map((q) => r[Math.floor(q * r.length)].toFixed(3)).join(' '));
