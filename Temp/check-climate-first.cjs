/**
 * CLIMATE FIRST (docs/lanes/climate-first): the claims, each by what the code does. A part a process, side by side.
 *   node Temp/check-climate-first.cjs                 all claims
 *   node Temp/check-climate-first.cjs --only WET,OFF  some
 *   node Temp/check-climate-first.cjs --plants        each claim's fault planted in memory, and it must be seen red
 */
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const assert = require('node:assert/strict'); const { execFileSync, spawn } = require('node:child_process');
const { makeLoader, ROOT, TERRAIN } = require('./terrain-bake2/loader.cjs'); const SF = path.join(TERRAIN, '..'); const REL = 'app/lib/backdrops/starfieldplus';
/** The code as it was before this lane (the land's line). */
const BEFORE = 'a2079d1fc553e78a7545af5465d2ad6c3f80ebf1'; const TOUCHED = ['climate.ts'];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'climate-first-')); process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
let made = 0;
/** The code, with `plants` [[file, from, to]] put in in memory; `old`: the files this lane touched as they were. */
function code({ plants = [], old = false } = {}) {
  const over = {}; made += 1;
  const put = (f, text) => { const at = path.join(tmp, `${made}-${path.basename(f)}`); fs.writeFileSync(at, text); over[path.join(SF, f)] = at; };
  if (old) for (const f of TOUCHED) put(f, execFileSync('git', ['show', `${BEFORE}:${REL}/${f}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }));
  else for (const f of new Set(plants.map(([file]) => file))) { let t = fs.readFileSync(path.join(SF, f), 'utf8'); for (const [file, from, to] of plants) if (file === f) { assert.ok(t.includes(from), `plant not found in ${f}: ${from}`); t = t.split(from).join(to); } put(f, t); }
  const get = makeLoader(over); const of = (f) => get(path.join(SF, f)); const systems = of('universe.ts').makeUniverse();
  return { of, systems, all: of('layers.ts').bodiesOf(systems), C: of('climate.ts'), P: of('terrain/planet.ts'), G: of('terrain/globe.ts'), F: old ? null : of('terrain/climate-first.ts').CLIMATE_FIRST, K: old ? null : of('terrain/kept.ts') };
}
const airy = (L) => L.all.flatMap((s) => s.bodies).filter((b) => b.moon === -1 && b.kind === 'rocky' && b.air > 0); const some = (l, n) => Array.from({ length: Math.min(n, l.length) }, (_, k) => l[Math.floor(((k + 0.5) * l.length) / Math.min(n, l.length))]); const kept = (L, b) => L.K.isKept(`1998:${b.id}`);
const run = (L, c, from, steps) => { const g = L.C.startClimate(c, from, 0); for (let n = 0; n < steps; n += 1) L.C.stepClimate(g, c, 0); return g; };
const sameGrid = (a, b, what) => { for (const k of ['heat', 'east', 'north', 'wet', 'cloud', 'storm']) assert.deepEqual(a[k], b[k], `${what}: ${k}`); };
const FLAT = new Float32Array(512 * 256).fill(0.5); // (The clouds' own map with nothing in it: `cloudAt` then says what the grid says there.)

const CLAIMS = {
  /** Off: the weather of 200 worlds is as it was, to the last bit. */
  OFF(plants) { const L = code({ plants }), O = code({ old: true }); for (const b of some(airy(L), 200)) sameGrid(run(L, L.C.ownSeas(L.C.conditionsOf(L.systems, b.system, b.planet), { left: 1e9 }), 7000, 60), run(O, O.C.conditionsOf(O.systems, b.system, b.planet), 7000, 60), `OFF ${b.id}`); return '200 worlds to the last bit'; },
  /** On: the kept worlds too. */
  KEPT(plants) { const L = code({ plants }), O = code({ old: true }); L.F.seas = true; const names = [...code().K.KEPT_WORLDS, 's3p0', 's3p1', 's14p2']; let n = 0; for (const id of names) { const b = airy(L).find((one) => one.id === id); if (b === undefined) continue; n += 1; sameGrid(run(L, L.C.ownSeas(L.C.conditionsOf(L.systems, b.system, b.planet), { left: 1e9 }), 7000, 40), run(O, O.C.conditionsOf(O.systems, b.system, b.planet), 7000, 40), `KEPT ${id}`); } assert.ok(n > 40, 'KEPT: too few to say'); return `${n} kept worlds with air, to the last bit`; },
  /** On: the weather is wet where the ball shows sea, asked through the one door the clouds are drawn by. */
  WET(plants) { const L = code({ plants }); L.F.seas = true; let right = 0, all = 0, least = 1; const pts = L.P.fibonacci(600); for (const b of some(airy(L).filter((one) => !kept(L, one)), 40)) { const c = L.C.ownSeas(L.C.conditionsOf(L.systems, b.system, b.planet), { left: 1e9 }); const w = L.P.makeWorld(b, L.all[b.system].suns[0]); const g = { cloud: c.ground, storm: new Float32Array(512), rows: L.C.LAT, cols: L.C.LON, sunAt: 1.7 }; let r = 0, n = 0;
    for (let k = 0; k < 600; k += 1) { const [x, y, z] = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]]; // (The middle of the cell this lies in.)
      const lat = (Math.floor(((Math.asin(y) + Math.PI / 2) / Math.PI) * 16) + 0.5) * (Math.PI / 16) - Math.PI / 2, lon = (Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * 32) + 0.5) * (Math.PI / 16) - Math.PI; const q = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
      const sea = w.hasSea && L.P.sample(w, ...q, 0.05, false) < 0; n += 1; if (L.G.cloudAt(g, FLAT, ...q, 1.7, 0) > 0 === sea) r += 1; } right += r; all += n; least = Math.min(least, r / n); }
    assert.ok(right / all >= 0.95 && least >= 0.9, `WET: right in ${((100 * right) / all).toFixed(1)} of 100, the worst world ${(100 * least).toFixed(0)}`); return `right in ${((100 * right) / all).toFixed(1)} of 100 places, the worst world ${(100 * least).toFixed(0)}`; },
  /** On: so clouds stand over the seas more than over the land, a whole day through. */
  OVER_SEA(plants) { const L = code({ plants }); L.F.seas = true; let [sea, land, n] = [0, 0, 0]; for (const b of some(airy(L).filter((one) => !kept(L, one) && one.locked !== true), 14)) { const c = L.C.ownSeas(L.C.conditionsOf(L.systems, b.system, b.planet), { left: 1e9 }); const wet = [...c.ground].filter((v) => v === 1).length; if (wet < 60 || wet > 450) continue; const g = run(L, c, 40000, 600); let [a, d, m] = [0, 0, 0]; for (let t = 0; t < 700; t += 1) { L.C.stepClimate(g, c, 0); if (t % 7) continue; m += 1; for (let k = 0; k < 512; k += 1) if (c.ground[k] === 1) a += g.cloud[k]; else d += g.cloud[k]; } sea += a / m / wet; land += d / m / (512 - wet); n += 1; } assert.ok(n > 6, 'OVER_SEA: too few'); assert.ok(sea > 1.6 * land, `OVER_SEA: over the sea ${(sea / n).toFixed(3)}, over the land ${(land / n).toFixed(3)}`); return `mean cover over the sea ${(sea / n).toFixed(3)}, over the land ${(land / n).toFixed(3)} (${n} worlds)`; },
  /** On: summer is where the ball has it: the sun of the weather stands over the row that lies under it on the ball. */
  SUMMER(plants) { const L = code({ plants }); L.F.seas = true; let n = 0; const T = L.of('turns.ts'), U = L.of('universe.ts'); const M = new Float64Array(9), at = { x: 0, y: 0, z: 0 }; for (const b of some(airy(L).filter((one) => !kept(L, one) && Math.abs(one.axis) > 0.3), 25)) { const c = L.C.ownSeas(L.C.conditionsOf(L.systems, b.system, b.planet), { left: 1e9 }); const g = run(L, c, 9000, 1); const time = g.tick * L.C.CLIMATE_DT; U.placeOnOrbit(L.systems[b.system].planets[b.planet], time, at); const far = Math.hypot(at.x, at.y, at.z); T.planetFrame(M, 0, L.systems, b.system, b.planet, time, time, { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 }); const y = (M[3] * -at.x + M[4] * at.y + M[5] * -at.z) / far; const row = (Math.PI / 2 - Math.asin(y)) * (16 / Math.PI) - 0.5; const its = ((g.sunNorth + Math.PI / 2) * 16) / Math.PI - 0.5; assert.ok(Math.abs(row - its) < 0.01, `SUMMER ${b.id}: the ball's row ${row.toFixed(2)}, the weather's ${its.toFixed(2)}`); n += 1; } return `${n} leaning worlds`; },
  /** The same world twice and in another order, and a little at a time as the page does it: the same seas; and no weather before they are known. */
  TWICE(plants) { const A = code({ plants }), B = code({ plants }); A.F.seas = B.F.seas = true; const list = some(airy(A).filter((one) => !kept(A, one)), 12); const by = new Map(); for (const b of list) by.set(b.id, A.C.ownSeas(A.C.conditionsOf(A.systems, b.system, b.planet), { left: 1e9 }).ground); let waited = 0; for (const b of [...list].reverse()) { let c = null, n = 0; while ((c = B.C.ownSeas(B.C.conditionsOf(B.systems, b.system, b.planet), { left: 2 })) === null) { n += 1; assert.ok(n < 500, 'TWICE: never known'); } waited = Math.max(waited, n); assert.deepEqual(c.ground, by.get(b.id), `TWICE ${b.id}`); }
    const W = A.C.makeWeather(); const b = list[3]; const D = code({ plants }); D.F.seas = true; D.C.stepSharedWeather(W, D.systems, b.system, b.planet, 500, 8, false); assert.equal(W.grids.size, 0, 'TWICE: weather before the seas are known'); for (let n = 0; n < 900 && !W.grids.has(b.system * 16 + b.planet); n += 1) D.C.stepSharedWeather(W, D.systems, b.system, b.planet, 500, 8, false); assert.ok(W.grids.has(b.system * 16 + b.planet), 'TWICE: the weather never came'); assert.ok(waited > 3, 'TWICE: all in one step'); return `${list.length} worlds; known after at most ${waited} steps of the sky`; },
};
const PLANTS = {
  OFF: [['climate.ts', 'if (!CLIMATE_FIRST.seas || c.gas) return c;', 'if (c.gas) return c;']],
  KEPT: [['terrain/kept.ts', 'return KEPT_WORLDS.has(body) || KEPT_SYSTEMS', 'return KEPT_SYSTEMS']],
  WET: [['climate.ts', '-ROW_SIN[j], ROW_COS[j] * Math.sin(lon), SEA_FOOTPRINT', 'ROW_SIN[j], ROW_COS[j] * Math.sin(lon), SEA_FOOTPRINT']],
  OVER_SEA: [['climate.ts', 'if (c.own === true && wetness < 1) q +=', 'if (false) q +=']],
  SUMMER: [['climate.ts', '* (c.own === true ? -1 : 1)', '']],
  TWICE: [['climate.ts', 'const LAND_WET = 0.3;', 'let LAND_WET = 0.3;'], ['climate.ts', '  const ground = new Float32Array(CELLS);\n  for (let j = 0; j < LAT; j += 1) {\n    for (let i = 0; i < LON; i += 1) {\n      const lon', '  LAND_WET += 0.001;\n  const ground = new Float32Array(CELLS);\n  for (let j = 0; j < LAT; j += 1) {\n    for (let i = 0; i < LON; i += 1) {\n      const lon']],
};
const args = process.argv.slice(2); const value = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined); const planted = args.includes('--plants'); const one = value('--one');
if (one !== undefined) { try { const said = CLAIMS[one](planted ? PLANTS[one] : []); console.log(`${planted ? 'NOT SEEN' : 'ok'} ${one}: ${said}`); process.exitCode = planted ? 1 : 0; } catch (e) { const said = String(e.message ?? e).split('\n')[0].slice(0, 220); console.log(`${planted ? 'red as it should be' : 'RED'} ${one}: ${said}`); process.exitCode = planted && e.code === 'ERR_ASSERTION' && !/plant not found/.test(said) ? 0 : 1; } } else {
  const names = (value('--only')?.split(',') ?? Object.keys(CLAIMS)).filter((n) => !planted || PLANTS[n] !== undefined); let bad = 0; let at = 0; const from = Date.now();
  const next = () => { const n = names[at++]; if (n === undefined) return Promise.resolve(); return new Promise((done) => { const p = spawn(process.execPath, [__filename, '--one', n, ...(planted ? ['--plants'] : [])], { stdio: ['ignore', 'inherit', 'inherit'] }); p.on('close', (c) => { bad += c === 0 ? 0 : 1; done(next()); }); }); };
  Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, next)).then(() => { console.log(`${names.length - bad} of ${names.length} ${planted ? 'faults seen' : 'claims hold'}, ${((Date.now() - from) / 1000).toFixed(0)} s`); process.exitCode = bad === 0 ? 0 : 1; });
}
