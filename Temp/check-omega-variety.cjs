/**
 * SCALE STRETCH V1, THE DEAL'S VARIETY (app/lib/backdrops/cyclical/variety.ts; the thinker's SCALE-STRETCH.md sections 19 and 20).
 * Pure, so the module is transpiled in memory, on the layout's own placed copies (layout.ts, no field). Held:
 *   1. the rates per spiral of 224, the mean over 50 seeded spirals within TOLERANCE of the design's: about 9 close pairs, 19 wide,
 *      4 triples, 3 worlds with ten moons or more (was 8: re-pinned below), 45 tight cold systems, 18 of them with a warm world;
 *   2. the floors in every galaxy with a core (50 spirals, 20 dwarfs, 20 giants): 2 close pairs, 1 world of ten moons, 3 warm worlds;
 *   3. CYCLICAL's terms: the same count, order, names and x/y/z; the odd places (and the systems past `count`) the input's own
 *      objects; a galaxy with no core gets nothing; the input never written to; the same seed the same deal, another seed another;
 *   4. a close pair's worlds keep clear of it: every nearest pass at least twice the pair's widest apart, none between the suns;
 *   5. no orbit inside a sun: every world clear of the sun it goes round (both, round a close pair; a wide one's own), every moon
 *      clear of its world;
 *   6. a wide pair: each sun's worlds within S_TYPE of the pair's nearest apart; every system, companions and their worlds with
 *      it, inside its room (half the way to its nearest neighbour, less the margin) or no further than it was; a wide pair's
 *      second sun has its own worlds round it, a triple's third none (V4 throws it out);
 *   7. every world the deal moved has its year for what it goes round (KEPLER x sqrt(mass / a^3); both suns round a close pair);
 *   8. a tight system: round a cold sun, no moons, its first world close in (within 1.2 of the band's cold edge, or at the sun's
 *      floor) and its year under one of ours (the universe's cold suns are heavy: about 85 to 360 days; GALAXY-MEANING M3's red
 *      dwarfs, sorted before the layout, make them shorter); a warm world in the warm band, `locked`; a tight system without one
 *      has no world in the band;
 *   9. moons by size: a small world at most 1, a small giant at most 3, a big giant at most 12; each moon the deal lays at
 *      least MOON_GAP past its sister and no more than MOON_SIZE_OF_GAP of that gap across;
 *  10. under 15 ms a galaxy of 320 (best of three medians; a galaxy is dealt once a visit, as it is made).
 * Plants (`--plant=<name>`, a command-line flag so a run on the gaming PC plants too): floor (the close-pair floor removed), between
 * (a pair with a world between the suns), years (moved worlds keep their old year), warm (a warm world not locked), room (no room
 * kept), odd (the odd places dealt), input (the input's planets written to), many (the ten-moon floor removed), packed (packed
 * moons as wide as their gap), hill (no Hill cap on the moons' room).
 * Run: node Temp/check-omega-variety.cjs [--plant=<name>]
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'app', 'lib', 'backdrops');
const VARIETY = path.join(DIR, 'cyclical', 'variety.ts');
const PLANT = (process.argv.find((a) => a.startsWith('--plant=')) ?? '').slice('--plant='.length);
const PLANTS = {
  floor: ['if (closeCount() >= FLOOR.close) break;', 'if (closeCount() >= 0) break;'],
  between: ['const need = CLEAR_PAIR * apart * (1 + e);', 'const need = 0.5 * apart;'],
  years: ['({ ...p, a, e, n: yearOf(mass, a) })', '({ ...p, a, e })'],
  warm: ['Object.assign(next, { locked: true as const, warm: true as const });', 'Object.assign(next, { warm: true as const });'],
  room: ['const made = build(input[place], place, d, rooms[place], opts.seed);', 'const made = build(input[place], place, d, Infinity, opts.seed);'],
  odd: ['const fixed = new Set(opts.fixed ?? ODD_PLACES);', 'const fixed = new Set(opts.fixed ?? []);'],
  input: ['let planets: VariedPlanet[] = sys.planets.slice();', 'let planets: VariedPlanet[] = sys.planets as VariedPlanet[];'],
  many: ['if (dealt.filter((d) => d.many >= 0).length < FLOOR.many) {', 'if (false) {'],
  packed: ['const radius = Math.min(0.04 + random() * 0.06, step * MOON_SIZE_OF_GAP);', 'const radius = 0.04 + random() * 0.06;'],
  hill: [', HILL_SHARE * hillOf(p, sunMass));', ', Infinity);'],
};
if (PLANT !== '' && PLANTS[PLANT] === undefined) throw new Error(`no plant ${PLANT}`);

const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (PLANT !== '' && file === VARIETY) {
    const [from, to] = PLANTS[PLANT];
    assert.ok(source.includes(from), `the plant ${PLANT} finds its place`);
    source = source.replace(from, to);
  }
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (name) => (name.startsWith('.') ? load(`${path.resolve(path.dirname(file), name)}.ts`) : require(name)));
  return mod.exports;
}
const U = load(path.join(DIR, 'starfieldplus', 'universe.ts'));
const L = load(path.join(DIR, 'cyclical', 'layout.ts'));
const V = load(VARIETY);

let held = 0;
let fails = 0;
const failed = [];
const ok = (condition, message) => {
  if (condition) held += 1;
  else {
    fails += 1;
    if (failed.length < 40) failed.push(message);
  }
};
const lines = [];
const firstYears = [];

// The design's rates per spiral of 224 (SCALE-STRETCH 19.2), and how far the mean over 50 may sit from them.
// many: 8 to 3 (the coordinator, 2026-12-13: moons stay inside half their world's Hill radius, so only the giants with wide
// Hill spheres hold ten; Luke's ask was 'a planet with 10 moons' as brief, emergent variety, not eight a spiral).
const DESIGN = { close: 9, wide: 19, triple: 4, many: 3, tight: 45, warm: 18 };
const TOLERANCE = 0.35;
const YEARS_PER_SECOND = (0.25 ** 1.5 * U.KEPLER) / (2 * Math.PI);
const daysOf = (n) => ((2 * Math.PI) / n) * YEARS_PER_SECOND * 365.25;
const near = (o) => o.a * (1 - o.e);
const far = (o) => o.a * (1 + o.e);
const yearOf = (mass, a) => U.KEPLER * Math.sqrt(mass / (a * a * a));
const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));

function roomsOf(systems) {
  return systems.map((s, i) => {
    let nearest = Infinity;
    systems.forEach((o, j) => {
      if (j !== i) nearest = Math.min(nearest, Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z));
    });
    return nearest * V.ROOM_SHARE - V.ROOM_MARGIN;
  });
}

/** Every claim on one galaxy's deal; returns its counts. */
function judge(kind, seed) {
  const lay = L.layoutGalaxy(kind, seed, U.makeUniverse(seed));
  const input = lay.systems;
  const before = JSON.stringify(input);
  const deal = V.dealVariety(input, { seed, count: lay.core });
  const tag = `${kind} ${seed}`;
  ok(JSON.stringify(input) === before, `3. ${tag}: the input untouched`);
  ok(deal.systems.length === input.length && deal.dealt.length === input.length, `3. ${tag}: the same count`);
  const rooms = roomsOf(input);
  const c = { close: 0, wide: 0, triple: 0, many: 0, tight: 0, warm: 0 };
  deal.systems.forEach((s, i) => {
    const was = input[i];
    const d = deal.dealt[i];
    const where = `${tag} system ${i}`;
    ok(s.name === was.name && s.x === was.x && s.y === was.y && s.z === was.z, `3. ${where}: its name and place kept`);
    if (i >= lay.core || V.ODD_PLACES.includes(i)) {
      ok(s === was && d.pairing === 'single' && !d.tight, `3. ${where}: not dealt (odd place or past the core), the input's own`);
      return;
    }
    if (d.pairing !== 'single') c[d.pairing] += 1;
    if (d.tight) c.tight += 1;
    if (d.warm >= 0) c.warm += 1;
    if (s.planets.some((p) => p.moons.length >= V.MANY)) c.many += 1;
    const pair = (s.companions ?? []).find((x) => x.role === 'close');
    const wide = (s.companions ?? []).find((x) => x.role === 'wide');
    ok((pair !== undefined) === (d.pairing === 'close' || d.pairing === 'triple') && (wide !== undefined) === (d.pairing === 'wide' || d.pairing === 'triple'), `${where}: its companions as dealt (${d.pairing})`);
    const goesRound = s.mass + (pair?.mass ?? 0);
    for (const [k, p] of s.planets.entries()) {
      // 4. Round a close pair: clear of it; 5. clear of its sun.
      if (pair !== undefined) {
        const widest = pair.apart * (1 + pair.orbit.e);
        ok(near(p) >= 2 * widest, `4. ${where} p${k}: nearest pass ${near(p).toFixed(2)} at least twice the pair's widest apart ${widest.toFixed(2)}`);
        ok(near(p) - p.radius > widest + pair.radius, `4. ${where} p${k}: not between the suns`);
      }
      ok(near(p) - p.radius > s.radius, `5. ${where} p${k}: clear of its sun (${(near(p) - p.radius).toFixed(2)} against ${s.radius.toFixed(2)})`);
      for (const [m, moon] of p.moons.entries()) ok(near(moon) - moon.radius > p.radius, `5. ${where} p${k}m${m}: clear of its world`);
      // 7. A moved world's year.
      if (!was.planets.includes(p)) ok(close(p.n, yearOf(goesRound, p.a)) || (p.a === was.planets[k]?.a && p.n === was.planets[k]?.n && pair === undefined), `7. ${where} p${k}: its year for ${goesRound.toFixed(2)} suns at ${p.a.toFixed(2)} (${p.n.toFixed(4)} against ${yearOf(goesRound, p.a).toFixed(4)})`);
      // 9. Moons by size.
      const most = p.radius <= V.ROCKY ? V.MOONS.small[1] : p.radius <= V.BIG ? V.MOONS.giant[1] : V.MOONS.big[1];
      // 9b. Sister moons the deal laid keep apart: each new moon's round at least MOON_GAP past the one inside it, and it no more
      // than MOON_SIZE_OF_GAP of that gap across (packed moons met in the live sky when gaps of 0.1 held moons 0.1 across).
      const theirs = new Set(was.planets.flatMap((o) => o.moons));
      const kept = p.moons.filter((m) => theirs.has(m)).length;
      // (A world of ten or more packs them down to PACKED_GAP.)
      const least = p.moons.length >= V.MANY ? V.PACKED_GAP : V.MOON_GAP;
      for (let m = Math.max(1, kept); m < p.moons.length; m += 1) {
        const gap = p.moons[m].a - p.moons[m - 1].a;
        ok(gap >= least - 1e-9 && p.moons[m].radius <= gap * V.MOON_SIZE_OF_GAP + 1e-9, `9b. ${where} p${k}m${m}: ${gap.toFixed(3)} past its sister, ${p.moons[m].radius.toFixed(3)} across`);
      }
      // 9c. And inside HILL_SHARE of the world's Hill radius (moons past it fell to the sun in the live sky, 2026-12-13).
      for (let m = kept; m < p.moons.length; m += 1) {
        const hill = V.hillOf(p, goesRound);
        ok(p.moons[m].a * (1 + p.moons[m].e) <= V.HILL_SHARE * hill + 1e-9, `9c. ${where} p${k}m${m}: ${p.moons[m].a.toFixed(2)} out, inside ${V.HILL_SHARE} of its Hill radius ${hill.toFixed(2)}`);
      }
      ok(p.moons.length <= most || p.moons.length >= V.MANY,`9. ${where} p${k}: ${p.moons.length} moons for a world of ${p.radius.toFixed(2)} (at most ${most})`);
    }
    if (wide !== undefined) {
      const nearest = wide.apart * (1 - wide.orbit.e);
      ok(s.planets.every((p) => far(p) <= V.S_TYPE * nearest + 1e-9), `6. ${where}: the first sun's worlds within ${V.S_TYPE} of the wide pair's nearest apart`);
      ok((d.pairing === 'triple' ? wide.planets.length === 0 : wide.planets.length > 0) && wide.planets.every((p) => far(p) <= V.S_TYPE * nearest + 1e-9 && near(p) - p.radius > wide.radius && close(p.n, yearOf(wide.mass, p.a))), `6. ${where}: the second sun's own worlds round it, clear of it, within ${V.S_TYPE}, their years its own`);
    }
    let extent = s.planets.reduce((f, p) => Math.max(f, far(p)), 0);
    for (const x of s.companions ?? []) extent = Math.max(extent, x.apart * (1 + x.orbit.e) + x.planets.reduce((f, p) => Math.max(f, far(p)), x.radius));
    ok(extent <= Math.max(rooms[i], was.reach) + 1e-9, `6. ${where}: inside its room (${extent.toFixed(1)} against ${rooms[i].toFixed(1)})`);
    ok(s.reach >= extent - 1e-9, `6. ${where}: its reach (${s.reach.toFixed(1)}) takes in all it holds (${extent.toFixed(1)})`);
    if (d.tight) {
      ok(s.planets.length > 0 && s.planets.every((p) => p.moons.length === 0), `8. ${where}: a tight system, no moons`);
      const coldEdge = V.distanceFor(s.heat, s.radius, V.WARM.lo);
      ok(s.planets[0].a <= Math.max(1.2 * coldEdge, s.radius * V.SUN_CLEAR * 1.05 + 1e-9) && daysOf(s.planets[0].n) < 365, `8. ${where}: its first world close in (${s.planets[0].a.toFixed(2)} against the band's cold edge ${coldEdge.toFixed(2)}), its year ${daysOf(s.planets[0].n).toFixed(0)} days`);
      firstYears.push(daysOf(s.planets[0].n));
      ok(s.heat <= V.COLD, `8. ${where}: round a cold sun`);
      s.planets.forEach((p, k) => {
        const t = V.warmthAt(s.heat, s.radius, p.a);
        const inBand = t >= V.WARM.lo - 1e-6 && t <= V.WARM.hi + 1e-6;
        if (k === d.warm) ok(inBand && p.locked === true && p.warm === true, `8. ${where} p${k}: the warm world ${t.toFixed(0)} K, locked`);
        else ok(d.warm >= 0 || !inBand, `8. ${where} p${k}: no warm world in a tight system dealt none (${t.toFixed(0)} K)`);
      });
    }
  });
  return c;
}

// 1, 2 and the rest over 50 spirals; 2 over 20 dwarfs and 20 giants.
const sum = { close: 0, wide: 0, triple: 0, many: 0, tight: 0, warm: 0 };
const fewest = { close: Infinity, many: Infinity, warm: Infinity };
const floors = (c, tag) => {
  ok(c.close + c.triple >= V.FLOOR.close, `2. ${tag}: ${c.close + c.triple} close pairs (floor ${V.FLOOR.close})`);
  ok(c.many >= V.FLOOR.many, `2. ${tag}: ${c.many} worlds with ten moons (floor ${V.FLOOR.many})`);
  ok(c.warm >= V.FLOOR.warm, `2. ${tag}: ${c.warm} warm worlds (floor ${V.FLOOR.warm})`);
  fewest.close = Math.min(fewest.close, c.close + c.triple);
  fewest.many = Math.min(fewest.many, c.many);
  fewest.warm = Math.min(fewest.warm, c.warm);
};
const SPIRALS = 50;
for (let g = 0; g < SPIRALS; g += 1) {
  const seed = 5000 + g * 7919;
  const c = judge('spiral', seed);
  for (const k of Object.keys(sum)) sum[k] += c[k];
  floors(c, `spiral ${seed}`);
}
const mean = Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, v / SPIRALS]));
for (const [k, want] of Object.entries(DESIGN)) ok(Math.abs(mean[k] - want) <= TOLERANCE * want, `1. ${k}: ${mean[k].toFixed(1)} a spiral against the design's ${want}`);
lines.push(`a spiral: ${Object.entries(mean).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`);
firstYears.sort((x, y) => x - y);
lines.push(`a tight system's first year: ${firstYears[0].toFixed(0)} to ${firstYears[firstYears.length - 1].toFixed(0)} days, middle ${firstYears[firstYears.length >> 1].toFixed(0)}`);
for (const kind of ['dwarf', 'giant']) {
  for (let g = 0; g < 20; g += 1) floors(judge(kind, 9000 + g * 104729), `${kind} ${9000 + g * 104729}`);
}
lines.push(`fewest in any galaxy: close ${fewest.close}, ten moons ${fewest.many}, warm ${fewest.warm}`);

// 3. The same seed the same deal, another another; a galaxy with no core gets nothing.
{
  const lay = L.layoutGalaxy('spiral', 4242, U.makeUniverse(4242));
  const a = JSON.stringify(V.dealVariety(lay.systems, { seed: 4242, count: lay.core }));
  ok(a === JSON.stringify(V.dealVariety(lay.systems, { seed: 4242, count: lay.core })), '3. the same seed, the same deal');
  ok(a !== JSON.stringify(V.dealVariety(lay.systems, { seed: 4243, count: lay.core })), '3. another seed, another deal');
  const none = V.dealVariety(lay.systems, { seed: 4242, count: 0 });
  ok(none.systems.every((s, i) => s === lay.systems[i]) && none.dealt.every((d) => d.pairing === 'single' && !d.tight && d.warm < 0 && d.many < 0), '3. no core: nothing dealt');
}

// 10. Speed: a galaxy of 320.
{
  const lay = L.layoutGalaxy('giant', 77, U.makeUniverse(77));
  const medians = [];
  for (let r = 0; r < 3; r += 1) {
    const times = [];
    for (let i = 0; i < 9; i += 1) {
      const t = process.hrtime.bigint();
      V.dealVariety(lay.systems, { seed: 77 + i, count: lay.core });
      times.push(Number(process.hrtime.bigint() - t) / 1e6);
    }
    times.sort((x, y) => x - y);
    medians.push(times[4]);
  }
  const best = Math.min(...medians);
  ok(inTime(best < 15), `10. ${best.toFixed(2)} ms a galaxy of ${lay.core}`);
  lines.push(`${best.toFixed(2)} ms a galaxy of ${lay.core}`);
}

if (fails > 0) throw new assert.AssertionError({ message: `${fails} failed${PLANT ? ` (plant ${PLANT})` : ''}, ${held} held:\n${failed.slice(0, 12).join('\n')}\n${lines.join('\n')}` });
console.log(`check-omega-variety: ok (${held} held; ${lines.join('; ')})`);
