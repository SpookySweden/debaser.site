/*
 * R1206-09 STARFIELD TERRAIN (SPEC-starfield-terrain.md). T1, THE WORLD AS DATA: every planet gets one seeded world on the
 * sphere (terrain/planet.ts: continents, plates with ranges along their meeting edges, eroded hills, craters), biomes from
 * its own climate (terrain/biome.ts: heat by latitude and height, rain carried by its winds, rain shadows), and colours
 * (terrain/palette.ts). Nothing on screen reads it yet (TERRAIN.on is off and sim.ts does not import it).
 *
 * What is held here is what the world COMPUTES, at points on the sphere, not strings:
 *   SAME     the same seed gives the same world, to a pinned fingerprint (the same on every machine), and two makes agree
 *   GALAXY   another galaxy seed makes another world from the same body
 *   DISTINCT 20 worlds are all distinct (sea, land and biome at 600 points differ by over 15% for every pair)
 *   WATER    each world's sea covers its own share of the surface
 *   BELTS    deserts in the dry belts: on three-belt worlds, more desert at 20-38 degrees than within 10 of the equator
 *   POLES    ice at the poles: frozen biomes over 60% beyond 72 degrees, under 5% within 20 of the equator
 *   SHADOW   rain shadows: across a range, the downwind side is much drier than the upwind, more than across flat land
 *   LAPSE    height is colder: high tropical land is mostly snow or rock, low tropical land almost never
 *   CRATERS  airless worlds are cratered (their craters change much of the ground; air worlds have none)
 *   LOD      octaves fade in over a doubling of the footprint: no step as the footprint shrinks a hair
 *   ORBIT    the world from orbit is the world on the ground: sea and land agree at 97%, biomes at 90%
 *   SLOPE    the slope `sample` gives is the height's real slope (against finite differences)
 *   SEAMLESS no seam at the date line or the poles
 *   PALETTE  every biome's tones go dark to light; under a warm sun the shadow end is cooler than the lit end; under any
 *            sun the lit tone is nearer the sun's colour than the middle one; worlds' palettes differ
 *
 *   npx tsc app/lib/backdrops/starfieldplus/terrain/index.ts app/lib/backdrops/starfieldplus/bodies.ts app/lib/ui/themes.ts --outDir Temp/starfield-terrain-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *
 * Alone: `node Temp/check-starfield-terrain.cjs [out] [--mutants]`. `--mutants` is the red-first proof in one call: each
 * planted fault (a seed ignored, the biome table flipped, no lapse rate, no rain shadow, no octave fade, no craters, the
 * slope's chain rule broken) is patched into a copy of the compiled code and must turn its claim red.
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const argv = process.argv.slice(2);
const MUTANTS = argv.includes('--mutants');
const given = path.resolve(argv.find((a) => !a.startsWith('--')) ?? path.join(__dirname, 'starfield-terrain-out'));
const ROOT_OUT = fs.existsSync(path.join(given, 'backdrops')) ? given : path.dirname(given);

/** The fingerprint of three worlds' heights and biomes (SAME): pinned, so another machine must make the same worlds. */
const PINNED = '0545e5d205cad6fb';

const DEG = Math.PI / 180;
/** Two points this far apart (radians) are the same place, as far as a seam is concerned. */
const HAIR = 1e-8;
/** SLOPE: the share of points whose slope size is within 10% of the real one (measured 2026-12-06, see the check's print). */
const SLOPE_CLOSE = 0.8;
/** The same on land (where the land bend acts; ridge creases are thicker there): 75.5% measured, 49% with the bend's chain rule broken. */
const SLOPE_LAND = 0.65;

function load(root) {
  const dir = path.join(root, 'backdrops', 'starfieldplus');
  return {
    T: require(path.join(dir, 'terrain', 'index.js')),
    B: require(path.join(dir, 'bodies.js')),
    U: require(path.join(dir, 'universe.js')),
    E: require(path.join(root, 'backdrops', 'engine.js')),
    themes: require(path.join(root, 'ui', 'themes.js')),
  };
}

/** Every claim, run against one compiled copy; returns { name: detail } of the ones that failed, and the count passed. */
function claims(L) {
  const { T, B, U, E, themes } = L;
  const failed = {};
  let passed = 0;
  const claim = (name, condition, detail) => {
    if (condition) passed += 1;
    else failed[name] = failed[name] ?? detail;
  };

  const systems = U.makeUniverse();
  const all = B.makeBodies(systems);
  /** Bodies with their suns, in the universe's order. */
  const bodies = [];
  for (const entry of all) for (const body of entry.bodies) bodies.push({ body, sun: entry.suns[0] });
  const worldsOf = (kinds, count, test = () => true) => {
    const out = [];
    for (const { body, sun } of bodies) {
      if (body.kind === 'gas' || body.kind === 'anomaly') continue;
      const w = T.makeWorld(body, sun);
      if (kinds.includes(w.kind) && test(w)) out.push(w);
      if (out.length >= count) break;
    }
    return out;
  };
  const points = T.fibonacci(3000);
  const P = (n) => [points[n * 3], points[n * 3 + 1], points[n * 3 + 2]];
  const latOf = (y) => Math.asin(Math.max(-1, Math.min(1, y))) / DEG;
  /** Height at the drawn footprint and the biome (its slope measured at BIOME_FOOTPRINT, as the stages will). */
  const read = (w, x, y, z, fp = 0.01, jitter = 0.5) => {
    T.sample(w, x, y, z, T.BIOME_FOOTPRINT, true);
    const slope = T.slopeOfOut();
    const h = T.sample(w, x, y, z, fp, true);
    return { h, biome: T.biomeAt(w, x, y, z, h, slope, jitter) };
  };

  // SAME and GALAXY.
  const firstAir = bodies.find(({ body }) => body.kind === 'rocky' && body.air > 0);
  const firstMoon = bodies.find(({ body }) => body.kind === 'moon');
  const firstMetal = bodies.find(({ body }) => body.kind === 'metal');
  const hash = crypto.createHash('sha256');
  for (const { body, sun } of [firstAir, firstMoon, firstMetal]) {
    const w = T.makeWorld(body, sun);
    const again = T.makeWorld(body, sun);
    let same = true;
    for (let n = 0; n < 500; n += 1) {
      const [x, y, z] = P(n * 6);
      const a = read(w, x, y, z, 0.003);
      const b = read(again, x, y, z, 0.003);
      if (a.h !== b.h || a.biome !== b.biome) same = false;
      hash.update(`${a.h.toFixed(9)}:${a.biome};`);
    }
    claim('SAME', same, `${body.id}: two makes of the same world differ`);
  }
  const print = hash.digest('hex').slice(0, 16);
  claim('SAME', PINNED === 'PIN-ME' || print === PINNED, `fingerprint ${print}, pinned ${PINNED} (a different world on this machine)`);
  if (PINNED === 'PIN-ME') console.log(`  (fingerprint to pin: ${print})`);
  {
    const { body, sun } = firstAir;
    const here = T.makeWorld(body, sun);
    const there = T.makeWorld(body, sun, 4242);
    let differ = 0;
    for (let n = 0; n < 400; n += 1) {
      const [x, y, z] = P(n * 7);
      if (Math.abs(read(here, x, y, z).h - read(there, x, y, z).h) > 0.05) differ += 1;
    }
    claim('GALAXY', differ > 200 && here.key !== there.key, `another galaxy's ${body.id}: only ${differ}/400 points differ`);
  }

  // DISTINCT: 20 worlds of every kind.
  const twenty = [
    ...worldsOf(['temperate', 'ocean'], 8),
    ...worldsOf(['desert'], 3),
    ...worldsOf(['ice'], 3),
    ...worldsOf(['volcanic'], 2),
    ...worldsOf(['metal'], 2),
    ...worldsOf(['airless'], 2),
  ];
  claim('DISTINCT', twenty.length === 20, `only ${twenty.length} worlds found`);
  const signatures = twenty.map((w) =>
    Array.from({ length: 600 }, (_, n) => {
      const [x, y, z] = P(n * 5);
      const { h, biome } = read(w, x, y, z);
      return `${h > 0 ? 1 : 0}${biome}`;
    }),
  );
  let closest = 1;
  for (let a = 0; a < signatures.length; a += 1) {
    for (let b = a + 1; b < signatures.length; b += 1) {
      const differ = signatures[a].filter((s, n) => s !== signatures[b][n]).length / 600;
      closest = Math.min(closest, differ);
    }
  }
  claim('DISTINCT', closest > 0.15, `two worlds differ at only ${(closest * 100).toFixed(1)}% of points`);

  // WATER.
  for (const w of twenty.filter((one) => one.hasSea)) {
    let sea = 0;
    for (let n = 0; n < 3000; n += 1) if (T.sample(w, ...P(n), 0.01, false) < 0) sea += 1;
    claim('WATER', Math.abs(sea / 3000 - w.water) < 0.05, `${w.key}: sea ${(sea / 30).toFixed(1)}%, wanted ${(w.water * 100).toFixed(1)}%`);
  }

  // BELTS, POLES, LAPSE over temperate and ocean worlds (BELTS on the three-belt spins: 3 sqrt(spin / 0.08) rounds to 3).
  const wet = worldsOf(['temperate', 'ocean'], 24);
  const DESERT = new Set([T.BIOME.HOT_DESERT, T.BIOME.COLD_DESERT, T.BIOME.DUNES, T.BIOME.SALT]);
  const FROZEN = new Set([T.BIOME.ICE, T.BIOME.SNOW, T.BIOME.SEA_ICE, T.BIOME.TUNDRA, T.BIOME.COLD_DESERT]);
  const band = { equator: [0, 0], belt: [0, 0], polar: [0, 0], tropic: [0, 0] };
  const tropicHigh = [0, 0];
  const tropicLow = [0, 0];
  for (const w of wet) {
    const threeBelts = Math.round(3 * Math.sqrt(Math.max(0.01, w.spin) / 0.08)) === 3;
    for (let n = 0; n < 3000; n += 1) {
      const [x, y, z] = P(n);
      const lat = Math.abs(latOf(y));
      const { h, biome } = read(w, x, y, z);
      if (lat > 72) {
        band.polar[1] += 1;
        if (FROZEN.has(biome)) band.polar[0] += 1;
      }
      if (lat < 20) {
        band.tropic[1] += 1;
        if (biome === T.BIOME.ICE || biome === T.BIOME.SEA_ICE) band.tropic[0] += 1;
      }
      if (h <= 0) continue;
      if (threeBelts && lat < 10) {
        band.equator[1] += 1;
        if (DESERT.has(biome)) band.equator[0] += 1;
      }
      if (threeBelts && lat > 20 && lat < 38) {
        band.belt[1] += 1;
        if (DESERT.has(biome)) band.belt[0] += 1;
      }
      if (lat < 25) {
        const high = h > 0.55 ? tropicHigh : h < 0.08 ? tropicLow : null;
        if (high !== null) {
          high[1] += 1;
          if (biome === T.BIOME.SNOW || biome === T.BIOME.ROCK || biome === T.BIOME.ICE) high[0] += 1;
        }
      }
    }
  }
  const share = ([hit, of]) => (of === 0 ? 0 : hit / of);
  claim('BELTS', band.equator[1] > 100 && band.belt[1] > 100, `too little land measured (equator ${band.equator[1]}, belt ${band.belt[1]})`);
  claim('BELTS', share(band.belt) > 1.6 * share(band.equator) && share(band.belt) > 0.08, `desert at 20-38: ${(share(band.belt) * 100).toFixed(1)}%, at the equator ${(share(band.equator) * 100).toFixed(1)}%`);
  claim('POLES', share(band.polar) > 0.6, `frozen beyond 72 degrees: ${(share(band.polar) * 100).toFixed(1)}%`);
  claim('POLES', share(band.tropic) < 0.05, `ice within 20 degrees of the equator: ${(share(band.tropic) * 100).toFixed(1)}%`);
  claim('LAPSE', tropicHigh[1] > 30 && share(tropicHigh) > 0.5, `high tropical land snow or rock: ${(share(tropicHigh) * 100).toFixed(1)}% of ${tropicHigh[1]}`);
  claim('LAPSE', share(tropicLow) < 0.05, `low tropical land snow or rock: ${(share(tropicLow) * 100).toFixed(1)}%`);

  // SHADOW: along the wind, across mountain cells against across flat ones (each two cells either side), from the climate.
  {
    let mountains = [0, 0];
    let flats = [0, 0];
    for (const w of wet.slice(0, 16)) {
      const m = T.meansOf(w);
      const { MEAN_LAT: R, MEAN_LON: C } = T;
      for (let j = 4; j < R - 4; j += 1) {
        for (let i = 0; i < C; i += 1) {
          const at = (k) => j * C + ((i + k + C * 4) % C);
          const step = m.wind[j];
          const up = [at(-2 * step), at(-step)];
          const down = [at(step), at(2 * step)];
          const cells = [...up, at(0), ...down];
          if (cells.some((k) => m.height[k] <= 0)) continue;
          const drop = (m.wet[up[0]] + m.wet[up[1]]) / 2 - (m.wet[down[0]] + m.wet[down[1]]) / 2;
          const peak = m.height[at(0)];
          if (peak > 0.3 && peak > m.height[up[0]] + 0.12) mountains = [mountains[0] + drop, mountains[1] + 1];
          else if (Math.max(...cells.map((k) => m.height[k])) - Math.min(...cells.map((k) => m.height[k])) < 0.04) flats = [flats[0] + drop, flats[1] + 1];
        }
      }
    }
    const mDrop = mountains[0] / Math.max(1, mountains[1]);
    const fDrop = flats[0] / Math.max(1, flats[1]);
    claim('SHADOW', mountains[1] > 20 && flats[1] > 20, `too few ranges (${mountains[1]}) or flats (${flats[1]}) measured`);
    claim('SHADOW', mDrop > fDrop + 0.08, `wetness lost across a range ${mDrop.toFixed(3)}, across flat land ${fDrop.toFixed(3)}`);
  }

  // CRATERS: an airless world against itself with no craters; a thick-air world has none to take away (thin air keeps a few).
  for (const w of [...worldsOf(['airless'], 3), ...worldsOf(['temperate'], 1, (v) => v.thick >= 0.6)]) {
    const bare = { ...w, craterDensity: 0 };
    let changed = 0;
    for (let n = 0; n < 1500; n += 1) {
      const [x, y, z] = P(n * 2);
      if (Math.abs(T.sample(w, x, y, z, 0.002, false) - T.sample(bare, x, y, z, 0.002, false)) > 0.03) changed += 1;
    }
    const airless = w.kind === 'airless';
    claim('CRATERS', airless ? changed / 1500 > 0.2 : changed === 0, `${w.key} (${w.kind}): craters change ${((changed / 1500) * 100).toFixed(1)}% of the ground`);
  }

  // LOD: the footprint shrunk by a hair moves no height by more than a hair (octaves fade, never step in).
  {
    const w = wet[0];
    const moon = worldsOf(['airless'], 1)[0];
    let worst = 0;
    for (const one of [w, moon]) {
      for (let n = 0; n < 6; n += 1) {
        const [x, y, z] = P(n * 401);
        // Every footprint from the globe down to a few metres, each 0.05% finer than the last: an octave that steps in
        // instead of fading is crossed somewhere on the way.
        let last = T.sample(one, x, y, z, 0.3, false);
        for (let fp = 0.3 * 0.9995; fp > 1e-4; fp *= 0.9995) {
          const h = T.sample(one, x, y, z, fp, false);
          worst = Math.max(worst, Math.abs(h - last));
          last = h;
        }
      }
    }
    claim('LOD', worst < 0.002, `a 0.05% finer footprint moved a height by ${worst.toFixed(4)}`);
  }

  // ORBIT: from orbit (a full globe's footprint) and on the ground (a metre or so), the same sea, land and biome.
  {
    let [seaAgree, biomeAgree, total] = [0, 0, 0];
    for (const w of wet.slice(0, 6)) {
      for (let n = 0; n < 800; n += 1) {
        const [x, y, z] = P(n * 3);
        const far = read(w, x, y, z, 0.008);
        const near = read(w, x, y, z, 2e-7);
        total += 1;
        if ((far.h > 0) === (near.h > 0)) seaAgree += 1;
        if (far.biome === near.biome) biomeAgree += 1;
      }
    }
    claim('ORBIT', seaAgree / total > 0.97, `sea and land agree at ${((seaAgree / total) * 100).toFixed(1)}%`);
    claim('ORBIT', biomeAgree / total > 0.9, `biomes agree at ${((biomeAgree / total) * 100).toFixed(1)}%`);
  }

  // SLOPE: against the height's own change a small step along the ground.
  {
    const cosines = [];
    const ratios = [];
    /** The same, with the hills off: every layer left has an exact slope (the hills hold their erosion damping still). */
    const exact = [];
    /** Of those, the land of worlds with a sea (where the land bend acts). */
    const exactLand = [];
    const withHills = [wet[0], wet[1], worldsOf(['airless'], 1)[0]];
    for (const w of [...withHills, ...withHills.map((one) => ({ ...one, hillAmp: 0 }))]) {
      const out = w.hillAmp === 0 ? exact : ratios;
      for (let n = 0; n < 300; n += 1) {
        const [x, y, z] = P(n * 9 + 1);
        const fp = 0.004;
        const h = T.sample(w, x, y, z, fp, true);
        const g = [T.OUT[1], T.OUT[2], T.OUT[3]];
        // Two directions along the ground at the point.
        const e1 = Math.abs(y) < 0.9 ? [-z, 0, x] : [0, z, -y];
        const l1 = Math.hypot(...e1);
        const u = e1.map((c) => c / l1);
        const v = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]];
        const step = 2e-5;
        const along = (d) => {
          const p = [x + d[0] * step, y + d[1] * step, z + d[2] * step];
          const m = [x - d[0] * step, y - d[1] * step, z - d[2] * step];
          const lp = Math.hypot(...p);
          const lm = Math.hypot(...m);
          return (T.sample(w, p[0] / lp, p[1] / lp, p[2] / lp, fp, false) - T.sample(w, m[0] / lm, m[1] / lm, m[2] / lm, fp, false)) / (2 * step);
        };
        const fd = [along(u), along(v)];
        const an = [g[0] * u[0] + g[1] * u[1] + g[2] * u[2], g[0] * v[0] + g[1] * v[1] + g[2] * v[2]];
        const fl = Math.hypot(...fd);
        const al = Math.hypot(...an);
        if (fl < 1e-3) continue;
        if (out === ratios) cosines.push((fd[0] * an[0] + fd[1] * an[1]) / (fl * al + 1e-12));
        out.push(al / fl);
        if (out === exact && w.hasSea && h > 0.02) exactLand.push(al / fl);
      }
    }
    const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
    claim('SLOPE', cosines.length > 300 && median(cosines) > 0.95, `the slope's direction: median cosine ${median(cosines)?.toFixed(3)} over ${cosines.length}`);
    claim('SLOPE', median(ratios) > 0.8 && median(ratios) < 1.25, `the slope's size: median ${median(ratios)?.toFixed(3)} of the real`);
    // Point by point too, where the slope is exact (hills off): a factor wrong by height (the land bend's chain rule)
    // cancels out in a median.
    const close = exact.filter((r) => r > 0.9 && r < 1.1).length / Math.max(1, exact.length);
    console.log(`  (SLOPE: hills off, ${(close * 100).toFixed(1)}% of ${exact.length} points within 10% of the real size)`);
    claim('SLOPE', exact.length > 300 && close > SLOPE_CLOSE, `the exact slope's size: only ${(close * 100).toFixed(1)}% of points within 10% of the real`);
    const closeLand = exactLand.filter((r) => r > 0.9 && r < 1.1).length / Math.max(1, exactLand.length);
    console.log(`  (SLOPE: hills off, on land, ${(closeLand * 100).toFixed(1)}% of ${exactLand.length} points within 10%)`);
    claim('SLOPE', exactLand.length > 60 && closeLand > SLOPE_LAND, `the exact slope's size on land: only ${(closeLand * 100).toFixed(1)}% within 10% of the real`);
  }

  // SEAMLESS: either side of the date line (x < 0, z = 0) and round the poles, heights a hair apart are a hair apart (a
  // hair: 1e-8 radians, so even a cliff moves less than 1e-4 across it, and a step shows).
  {
    const w = wet[0];
    let worst = 0;
    for (let n = 0; n < 200; n += 1) {
      const lat = -80 + n * 0.8;
      const c = Math.cos(lat * DEG);
      const s = Math.sin(lat * DEG);
      const a = T.sample(w, -c * Math.cos(HAIR), s, c * Math.sin(HAIR), 0.001, false);
      const b = T.sample(w, -c * Math.cos(-HAIR), s, c * Math.sin(-HAIR), 0.001, false);
      worst = Math.max(worst, Math.abs(a - b));
    }
    for (let n = 0; n < 64; n += 1) {
      const turn = (n / 64) * Math.PI * 2;
      const q = Math.sin(HAIR);
      const a = T.sample(w, 0, 1, 0, 0.001, false);
      const b = T.sample(w, q * Math.cos(turn), Math.cos(HAIR), q * Math.sin(turn), 0.001, false);
      worst = Math.max(worst, Math.abs(a - b));
    }
    claim('SEAMLESS', worst < 1e-4, `a seam: heights 1e-8 radians apart differ by ${worst}`);
  }

  // PALETTE.
  {
    const palette = {};
    for (const [name, hex] of Object.entries(themes.DYES)) palette[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = E.pixelFromHex(hex);
    const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
    const cool = (c) => ((c >>> 16) & 255) - (c & 255);
    /** How far apart two colours' hues are (their shares of red, green and blue), lightness aside. */
    const hueGap = (c, d) => {
      const [r1, g1, b1] = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
      const [r2, g2, b2] = [d & 255, (d >>> 8) & 255, (d >>> 16) & 255];
      const s1 = Math.max(1, r1 + g1 + b1);
      const s2 = Math.max(1, r2 + g2 + b2);
      return Math.hypot(r1 / s1 - r2 / s2, g1 / s1 - g2 / s2, b1 / s1 - b2 / s2);
    };
    const inks = { world: palette.orchid, sun: palette.daffodil };
    const inksOf = (n) => (n % 2 ? inks : { world: palette.mint, sun: palette['light-blue'] });
    const lists = twenty.slice(0, 6).map((w, n) => T.paletteOf(w, palette, inksOf(n)));
    for (const [n, colours] of lists.entries()) {
      const sun = inksOf(n).sun;
      const warm = cool(sun) < 0;
      for (let b = 0; b < T.BIOMES; b += 1) {
        const tones = Array.from({ length: T.TONES }, (_, t) => colours[b * T.TONES + t]);
        const ordered = tones.every((c, t) => t === 0 || lum(c) >= lum(tones[t - 1]));
        claim('PALETTE', ordered, `${T.BIOME_NAMES[b]}: tones not dark to light`);
        if (T.GLOWS.has(b)) continue;
        if (warm) claim('PALETTE', cool(tones[0]) > cool(tones[4]), `${T.BIOME_NAMES[b]}: its shadow is not cooler than its light under a warm sun`);
        claim('PALETTE', hueGap(tones[3], sun) < hueGap(tones[2], sun), `${T.BIOME_NAMES[b]}: its lit tone does not lean to the sun`);
      }
    }
    claim('PALETTE', lists[0].some((c, n) => c !== lists[1][n]), 'two worlds with different colours have the same palette');
  }
  return { failed, passed };
}

/* ------------------------------------------------------------------ the planted faults (red first) */
const MUTATIONS = [
  { name: 'a seed ignored', file: 'planet.js', from: /const seed = \(0, noise_1\.hash32\)\(galaxySeed, idHash, 0x7e44a1\);/, to: 'const seed = 12345;', red: ['DISTINCT', 'GALAXY'] },
  {
    name: 'the biome table flipped (desert where it is wet, jungle where it is dry)',
    file: 'biome.js',
    from: /if \(wet < 0\.16\)\s*return exports\.BIOME\.HOT_DESERT;\s*if \(wet < 0\.42\)\s*return exports\.BIOME\.SAVANNA;/,
    to: 'if (wet > 0.42) return exports.BIOME.HOT_DESERT; if (wet > 0.16) return exports.BIOME.SAVANNA;',
    red: ['BELTS'],
  },
  { name: 'no lapse rate', file: 'biome.js', from: /- exports\.LAPSE \* Math\.max\(0, h\)/, to: '- 0 * Math.max(0, h)', red: ['LAPSE'] },
  { name: 'no rain shadow (no rain from rising ground)', file: 'biome.js', from: /const LIFT = 2\.4;/, to: 'const LIFT = 0;', red: ['SHADOW'] },
  { name: 'octaves step in (no fade)', file: 'planet.js', from: /return k <= 1 \? 1 : k >= 2 \? 0 : 2 - k;/, to: 'return k < 1.5 ? 1 : 0;', red: ['LOD'] },
  { name: 'no craters', file: 'planet.js', from: /craterDensity: kind === 'airless' \? 0\.85 :/, to: "craterDensity: kind === 'airless' ? 0 :", red: ['CRATERS'] },
  { name: "the slope's chain rule broken", file: 'planet.js', from: /const gx = S\[0\] \* bend;/, to: 'const gx = S[0] * scale;', red: ['SLOPE'] },
  { name: "the noise's 0.6 kernel (steps across simplex faces)", file: 'noise.js', from: /const KERNEL = 0\.5;/, to: 'const KERNEL = 0.6;', red: ['SEAMLESS'] },
  { name: 'the warp left out of the slope', file: 'planet.js', from: /const k = w\.warpAmp \* WARP_FREQ;/, to: 'const k = 0;', red: ['SLOPE'] },
];

function copyDir(from, to) {
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, { recursive: true });
}

const green = claims(load(ROOT_OUT));
for (const [name, detail] of Object.entries(green.failed)) console.log(`  RED ${name}: ${detail}`);
assert.equal(Object.keys(green.failed).length, 0, `check-starfield-terrain: ${Object.keys(green.failed).join(', ')} failed`);
console.log(`check-starfield-terrain: ${green.passed} claims passed (SAME GALAXY DISTINCT WATER BELTS POLES SHADOW LAPSE CRATERS LOD ORBIT SLOPE SEAMLESS PALETTE)`);

if (MUTANTS) {
  let survived = 0;
  MUTATIONS.forEach((m, n) => {
    const copy = path.join(__dirname, 'starfield-terrain-mutants', String(n));
    copyDir(ROOT_OUT, copy);
    const file = path.join(copy, 'backdrops', 'starfieldplus', 'terrain', m.file);
    const text = fs.readFileSync(file, 'utf8');
    const hits = text.match(new RegExp(m.from.source, 'g'))?.length ?? 0;
    if (hits !== 1) throw new Error(`mutant "${m.name}": its line was found ${hits} times in ${m.file} (want once)`);
    fs.writeFileSync(file, text.replace(m.from, m.to));
    const { failed } = claims(load(copy));
    const caught = m.red.every((name) => name in failed);
    console.log(`  mutant ${n + 1} "${m.name}": ${caught ? 'CAUGHT' : 'SURVIVED'} (red: ${Object.keys(failed).join(', ') || 'none'}; wanted ${m.red.join(', ')})`);
    if (!caught) survived += 1;
  });
  fs.rmSync(path.join(__dirname, 'starfield-terrain-mutants'), { recursive: true, force: true });
  assert.equal(survived, 0, `${survived} planted fault(s) survived`);
  console.log(`check-starfield-terrain: all ${MUTATIONS.length} planted faults caught`);
}
