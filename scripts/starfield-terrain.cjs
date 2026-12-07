/**
 * Print a STARFIELD TERRAIN world as a picture (SPEC-starfield-terrain.md, T1; R1206-09;
 * `app/lib/backdrops/starfieldplus/terrain/`). Nothing on screen reads the terrain yet (T2 draws it), so this is how to see
 * it: a PNG with the world as a lit globe (its biomes in its own palette, relief shaded by a low sun, dithered as the sky
 * dithers), the whole map flat (longitude across, latitude down), its heights, its climate (temperature and wetness), and
 * its palette (each biome's five tones). For the coordinator to judge, and for building T2 on.
 *
 *     node scripts/starfield-terrain.cjs 0 2            system 0's third planet (0-319, planets from 0)
 *     node scripts/starfield-terrain.cjs 3 2 --moon 0   that planet's first moon
 *     node scripts/starfield-terrain.cjs --sheet        20 rocky worlds side by side (globes), one picture
 *     node scripts/starfield-terrain.cjs --census       how many worlds of each kind the universe has
 *     ... --out <file.png>                              where to write (default Temp/starfield-terrain/<name>.png)
 *     ... --mode world|wild                             Q2's other answers (LAND_COLOURS), to compare
 *
 * Compiles the terrain (and what it imports) to Temp/starfield-terrain-print-out on its own; needs no build and no server.
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'Temp', 'starfield-terrain-print-out');
const SOURCES = ['app/lib/backdrops/starfieldplus/terrain/index.ts', 'app/lib/backdrops/starfieldplus/bodies.ts', 'app/lib/backdrops/starfieldplus/climate.ts', 'app/lib/ui/themes.ts'];

function load() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  const tsc = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
  if (!fs.existsSync(tsc)) throw new Error(`typescript is not installed (wanted ${tsc}) - run npm install`);
  execFileSync(
    process.execPath,
    [tsc, ...SOURCES, '--outDir', OUT_DIR, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'],
    { cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const dir = path.join(OUT_DIR, 'backdrops', 'starfieldplus');
  return {
    T: require(path.join(dir, 'terrain', 'index.js')),
    B: require(path.join(dir, 'bodies.js')),
    U: require(path.join(dir, 'universe.js')),
    C: require(path.join(dir, 'climate.js')),
    K: require(path.join(dir, 'closeup.js')),
    E: require(path.join(OUT_DIR, 'backdrops', 'engine.js')),
    themes: require(path.join(OUT_DIR, 'ui', 'themes.js')),
  };
}

/* ------------------------------------------------------------------ PNG, by hand (no package) */
const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC[(c ^ byte) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function png(width, height, pixels) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 3 + 1)] = 0;
    for (let x = 0; x < width; x += 1) {
      const p = pixels[y * width + x];
      const o = y * (width * 3 + 1) + 1 + x * 3;
      raw[o] = p & 255;
      raw[o + 1] = (p >>> 8) & 255;
      raw[o + 2] = (p >>> 16) & 255;
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/* ------------------------------------------------------------------ the sky's colours (copies of sim.ts's tables, `sky` set) */
const PLANET_DYES = ['mint', 'light-blue', 'salmon', 'tangerine', 'ash', 'orchid', 'daffodil', 'coral'];
const SUN_HEAT = ['salmon', 'tangerine', 'daffodil', 'vellum', 'white', 'light-blue'];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);

function paletteFrom(E, themes) {
  const palette = {};
  for (const [name, hex] of Object.entries(themes.DYES)) palette[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = E.pixelFromHex(hex);
  return palette;
}

/** One world of the universe, with the inks the sky would draw it in. */
function worldOf(L, all, systems, system, planet, moon) {
  const entry = all[system];
  if (entry === undefined) throw new Error(`no system ${system} (0-${all.length - 1})`);
  const body = entry.bodies.find((b) => b.planet === planet && b.moon === moon);
  if (body === undefined) throw new Error(`system ${system} has no ${moon < 0 ? `planet ${planet}` : `moon ${moon} of planet ${planet}`}`);
  const orbit = systems[system].planets[planet];
  const tone = moon < 0 ? orbit.tone : orbit.moons[moon] ? orbit.moons[moon].tone * 0.3 + 0.55 : orbit.tone;
  const palette = paletteFrom(L.E, L.themes);
  const sun = entry.suns[0];
  const inks = {
    world: palette[PLANET_DYES[Math.floor(tone * PLANET_DYES.length) % PLANET_DYES.length]],
    sun: palette[SUN_HEAT[Math.min(SUN_HEAT.length - 1, Math.floor(sun.heat * SUN_HEAT.length))]],
  };
  const world = L.T.makeWorld(body, sun);
  return { body, world, palette, inks, colours: L.T.paletteOf(world, palette, inks), name: `${body.id} ${world.kind}` };
}

/** Light at a point: the sun from up and to the left, relief exaggerated so ranges read from this far. */
const SUN = (() => {
  const v = [-0.62, 0.48, 0.62];
  const l = Math.hypot(...v);
  return v.map((c) => c / l);
})();
const EXAGGERATE = 30;

/** The colour of one point of a world: biome tone by its light, dithered like the sky; plus its height and climate. */
function shadePoint(T, w, colours, x, y, z, fp, dither, lightOn = true) {
  T.sample(w, x, y, z, T.BIOME_FOOTPRINT, true);
  const slope = T.slopeOfOut();
  const h = T.sample(w, x, y, z, fp, true);
  const biome = T.biomeAt(w, x, y, z, h, slope, dither);
  const sea = T.isSea(biome);
  // The normal: the sphere's, tipped by the slope (none on the sea: it is flat).
  const k = sea ? 0 : EXAGGERATE * T.RELIEF;
  let [nx, ny, nz] = [x - k * T.OUT[1], y - k * T.OUT[2], z - k * T.OUT[3]];
  const nl = Math.hypot(nx, ny, nz);
  [nx, ny, nz] = [nx / nl, ny / nl, nz / nl];
  const lit = lightOn ? Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) : 0.62;
  const tone = Math.max(0, Math.min(T.TONES - 1, Math.floor(lit * 4.2 + dither * 0.999)));
  return { colour: colours[biome * T.TONES + tone], biome, h };
}

function heightColour(E, h) {
  if (h < 0) return E.mix(E.pixel(8, 14, 40), E.pixel(40, 90, 170), 1 + h);
  return E.mix(E.pixel(40, 40, 40), E.pixel(250, 250, 250), h);
}

function climateColour(T, E, w, x, y, z, h) {
  T.climateAt(w, x, y, z, h);
  const t = Math.max(0, Math.min(1, (T.CLIMATE[0] + 30) / 65));
  const wet = T.CLIMATE[1];
  return E.mix(E.mix(E.pixel(30, 60, 200), E.pixel(240, 60, 30), t), E.pixel(20, 200, 90), wet * 0.6);
}

/** Draws a globe of `size` into `pixels` (row width `W`) at (ox, oy). */
function globe(T, w, colours, pixels, W, ox, oy, size, turn = 0) {
  const r = size / 2;
  const fp = 2 / size;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  for (let j = 0; j < size; j += 1) {
    for (let i = 0; i < size; i += 1) {
      const sx = (i + 0.5 - r) / r;
      const sy = (r - j - 0.5) / r;
      const q = sx * sx + sy * sy;
      if (q >= 1) continue;
      const sz = Math.sqrt(1 - q);
      // Turned round the spin axis (y).
      const [x, y, z] = [sx * c + sz * s, sy, -sx * s + sz * c];
      const { colour } = shadePoint(T, w, colours, x, y, z, fp, BAYER[(j & 3) * 4 + (i & 3)]);
      pixels[(oy + j) * W + ox + i] = colour;
    }
  }
}

function printOne(L, args) {
  const systems = L.U.makeUniverse();
  const all = L.B.makeBodies(systems);
  const [system, planet] = args.positional.map(Number);
  const one = worldOf(L, all, systems, system, planet, args.moon);
  const { world: w, colours } = one;
  const { T, E } = L;
  const MAP_W = 720;
  const MAP_H = 360;
  const G = 360;
  const W = G + MAP_W;
  const H = MAP_H * 2 + 40;
  const pixels = new Uint32Array(W * H).fill(E.pixel(12, 10, 18));
  globe(T, w, colours, pixels, W, 0, 0, G, 0.3);
  const counts = new Map();
  for (let j = 0; j < MAP_H; j += 1) {
    const lat = Math.PI / 2 - ((j + 0.5) / MAP_H) * Math.PI;
    for (let i = 0; i < MAP_W; i += 1) {
      const lon = ((i + 0.5) / MAP_W) * Math.PI * 2;
      const [x, y, z] = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
      const fp = (Math.PI * 2) / MAP_W;
      const { colour, biome, h } = shadePoint(T, w, colours, x, y, z, fp, BAYER[(j & 3) * 4 + (i & 3)]);
      pixels[j * W + G + i] = colour;
      counts.set(biome, (counts.get(biome) ?? 0) + Math.cos(lat));
      // Lower row: heights (left half) and climate (right half) at half size.
      if ((i & 1) === 0 && (j & 1) === 0) {
        pixels[(MAP_H + 40 + j / 2) * W + G + i / 2] = heightColour(E, h);
        pixels[(MAP_H + 40 + j / 2) * W + G + MAP_W / 2 + i / 2] = climateColour(T, E, w, x, y, z, h);
      }
    }
  }
  // The palette: each biome's five tones, a column of five 12-cell squares, under the globe.
  for (let b = 0; b < T.BIOMES; b += 1) {
    for (let t = 0; t < T.TONES; t += 1) {
      for (let dy = 0; dy < 12; dy += 1) {
        for (let dx = 0; dx < 12; dx += 1) {
          const x = (b % 13) * 27 + dx + (t % 2) * 13;
          const y = MAP_H + 40 + Math.floor(b / 13) * 80 + Math.floor(t / 2) * 13 + dy;
          if (x < G && y < H) pixels[y * W + x] = colours[b * T.TONES + t];
        }
      }
    }
  }
  const out = args.out ?? path.join(ROOT, 'Temp', 'starfield-terrain', `${one.body.id}-${w.kind}${args.mode ? `-${args.mode}` : ''}.png`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, png(W, H, pixels));
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  console.log(`${one.body.id}: ${w.kind}, light ${w.light.toFixed(2)}, air ${w.thick.toFixed(2)}, sea ${(w.water * 100).toFixed(0)}%, ${w.plateCount} plates, axis ${w.axis.toFixed(2)}, spin ${w.spin.toFixed(3)}`);
  console.log(
    '  biomes (share of the surface): ' +
      [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([b, n]) => `${T.BIOME_NAMES[b].toLowerCase()} ${((n / total) * 100).toFixed(1)}%`)
        .join(', '),
  );
  console.log(`  picture: ${path.relative(ROOT, out)} (globe; the map; under it heights and climate; the palette under the globe)`);
}

/** The worlds the sheet shows: rocky worlds with and without air, a few of each kind, in a fixed order. */
function sheetWorlds(L, all) {
  const want = { temperate: 6, ocean: 2, desert: 3, ice: 2, volcanic: 2, metal: 2, airless: 3 };
  const picked = [];
  for (const entry of all) {
    for (const body of entry.bodies) {
      if (body.kind !== 'rocky' && body.kind !== 'metal' && body.kind !== 'moon') continue;
      if (body.kind === 'moon' && body.radius < 0.05) continue;
      const kind = L.T.makeWorld(body, entry.suns[0]).kind;
      if ((want[kind] ?? 0) <= 0) continue;
      want[kind] -= 1;
      picked.push({ system: entry.system, planet: body.planet, moon: body.moon });
    }
    if (picked.length >= 20) break;
  }
  return picked;
}

function printSheet(L, args) {
  const systems = L.U.makeUniverse();
  const all = L.B.makeBodies(systems);
  const G = 200;
  const COLS = 5;
  const picks = sheetWorlds(L, all);
  const rows = Math.ceil(picks.length / COLS);
  const W = G * COLS;
  const H = G * rows;
  const pixels = new Uint32Array(W * H).fill(L.E.pixel(12, 10, 18));
  picks.forEach((pick, n) => {
    const one = worldOf(L, all, systems, pick.system, pick.planet, pick.moon);
    globe(L.T, one.world, one.colours, pixels, W, (n % COLS) * G, Math.floor(n / COLS) * G, G - 8, 0.3);
    console.log(`${String(n + 1).padStart(2)}  ${one.name}  (row ${Math.floor(n / COLS) + 1}, column ${(n % COLS) + 1})`);
  });
  const out = args.out ?? path.join(ROOT, 'Temp', 'starfield-terrain', `sheet${args.mode ? `-${args.mode}` : ''}.png`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, png(W, H, pixels));
  console.log(`picture: ${path.relative(ROOT, out)}`);
}

/* ------------------------------------------------------------------ T2: the globe as STARFIELDPLUS draws it */

/** The stages shown: the camera's distance in radii, and where the disc sits (the curve low on the screen in ATMOSPHERE). */
const STAGES = [
  { name: 'ORBIT', away: 6 },
  { name: 'ORBIT LOW', away: 2.6 },
  { name: 'ATMOSPHERE', away: 1.6 },
  { name: 'ATMOSPHERE LOW', away: 1.15 },
];
/** Toward the sun, in the frame facing the planet (x right, y down, z away from the camera). */
const LIGHTS = [
  { name: 'DAY', l: [-0.5, -0.45, -0.75] },
  { name: 'SUNSET', l: [0.97, -0.22, 0.12] },
  // (T3) A low sun from the camera's side: the line into night seen at a slant, where it curves with the globe. SUNSET
  // sees it edge-on, and a circle seen edge-on is a straight line whatever its width.
  { name: 'DUSK', l: [0.8, -0.25, -0.55] },
  { name: 'NIGHT', l: [0.42, -0.2, 0.88] },
  // (T4b) The sun about 15 degrees up over the middle of the view (DUSK's is about 33): valley fog's hour.
  { name: 'MORNING', l: [0.88, -0.38, -0.27] },
];
/** The --stages sheets keep T3's four columns (so they stay comparable with the earlier prints). */
const STAGE_LIGHTS = LIGHTS.slice(0, 4);
const SIZES = [
  { name: '1366', w: 456, h: 256 },
  { name: '1920', w: 640, h: 360 },
];

/** One frame: the sky's ground, a few stars, the globe (and its air) as terrainDraw draws it. Returns the cells. */
function frame(L, ts, one, weather, size, stage, light, opts = {}) {
  const { w, h } = size;
  const pixels = new Uint32Array(w * h);
  const focal = w * 0.95;
  // (T3d) A stage with a camera is drawn through it: the screen's middle, half its height a radius of the view.
  const camMode = stage.camera !== undefined;
  const r = camMode ? h / 2 : focal / Math.sqrt(stage.away * stage.away - 1);
  const cy = camMode ? h / 2 : stage.away > 2 ? h / 2 : h * 0.42 + r;
  const ll = Math.hypot(...light.l);
  // Drawn until no tile is still wanted (the look once it has settled), unless `opts.once` (the first frame of an arrival).
  let stats;
  let clock = opts.clock ?? 100;
  for (let pass = 0; pass < 42; pass += 1) {
    pixels.fill(0);
    // A few stars (seeded), dim, as the far sky.
    let s = 12345;
    const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
    for (let n = 0; n < (w * h) / 300; n += 1) {
      const i = Math.floor(rnd() * w * h);
      pixels[i] = L.E.mix(L.E.pixel(0, 0, 0), one.palette.white, 0.25 + rnd() * 0.5);
    }
    stats = drawOnce();
    if (opts.once || (stats.wanted === 0 && stats.baked === 0)) break;
    clock += 1;
  }
  // What a settled frame costs to draw (the median of 20; nothing left to bake, the pixels drawn over each time).
  if (opts.time) {
    const kept = Uint32Array.from(pixels);
    const took = [];
    for (let n = 0; n < 20; n += 1) {
      pixels.set(kept);
      const t0 = performance.now();
      drawOnce();
      took.push(performance.now() - t0);
    }
    pixels.set(kept);
    took.sort((a, b) => a - b);
    stats.ms = took[10];
  }
  function drawOnce() {
    return L.T.terrainDraw(ts, one.world, pixels, w, h, {
    cx: w / 2,
    cy,
    r,
    away: stage.away,
    lx: light.l[0] / ll,
    ly: light.l[1] / ll,
    lz: light.l[2] / ll,
    spin: opts.spin ?? 0.9,
    tilt: (one.body.axis ?? 0) * 0.5,
    colour: one.inks.world,
    sun: one.inks.sun,
    airHeight: one.body.air,
    palette: one.palette,
    clock,
    manmade: true,
    // (T4b) TERRAIN_NO_FOG=1: the same frame without the valley fog, to compare.
    fog: process.env.TERRAIN_NO_FOG !== '1',
    weather,
    bakeMs: opts.bakeMs ?? 1e9,
    ...(camMode ? { camera: stage.camera, fovHalf: stage.fovHalf } : {}),
    });
  }
  const ground = L.E.pixel(10, 9, 16);
  for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = ground;
  return { pixels, stats };
}

/** Copy a frame into a sheet at (ox, oy), each cell `scale` pixels square (as the screen draws a cell). */
function blit(sheet, SW, cells, w, h, ox, oy, scale) {
  for (let y = 0; y < h * scale; y += 1) for (let x = 0; x < w * scale; x += 1) sheet[(oy + y) * SW + ox + x] = cells[Math.floor(y / scale) * w + Math.floor(x / scale)];
}

function printStages(L, args) {
  const systems = L.U.makeUniverse();
  const all = L.B.makeBodies(systems);
  const pairs = [];
  for (let n = 0; n + 1 < args.positional.length; n += 2) pairs.push([Number(args.positional[n]), Number(args.positional[n + 1])]);
  const dir = path.join(ROOT, 'Temp', 'starfield-terrain');
  fs.mkdirSync(dir, { recursive: true });
  for (const [system, planet] of pairs) {
    const one = worldOf(L, all, systems, system, planet, -1);
    const c = L.C.conditionsOf(systems, system, planet);
    const grid = c === null ? null : L.C.ruleGrid(c, 100);
    // TERRAIN_NO_WEATHER=1: the same frames without clouds (to see what the weather costs).
    const weather = grid === null || process.env.TERRAIN_NO_WEATHER === '1' ? null : { cloud: grid.cloud, storm: grid.storm, rows: L.C.LAT, cols: L.C.LON, sunAt: grid.sunAt };
    for (const size of SIZES) {
      // A sheet: rows the stages, columns day, sunset (edge-on), dusk (at a slant) and night; each cell one pixel (the real look is three: see the hero).
      const SW = size.w * STAGE_LIGHTS.length;
      const SH = size.h * STAGES.length;
      const sheet = new Uint32Array(SW * SH);
      const ts = Object.assign(L.T.makeTerrainState(), { riversAtOnce: true });
      const t0 = Date.now();
      STAGES.forEach((stage, row) =>
        STAGE_LIGHTS.forEach((light, col) => {
          const { pixels, stats } = frame(L, ts, one, weather, size, stage, light, { time: true });
          blit(sheet, SW, pixels, size.w, size.h, col * size.w, row * size.h, 1);
          console.log(`  ${size.name} ${one.name} ${stage.name.padEnd(14)} ${light.name.padEnd(6)} cells ${String(stats.cells).padStart(6)} tiles ${stats.tiles} deepest level ${stats.deepest}  draw ${stats.ms.toFixed(2)} ms`);
        }),
      );
      const out = path.join(dir, `stages-${one.body.id}-${size.name}.png`);
      fs.writeFileSync(out, png(SW, SH, sheet));
      console.log(`picture: ${path.relative(ROOT, out)} (${Date.now() - t0} ms, rows ${STAGES.map((s) => s.name).join(' / ')}; columns ${STAGE_LIGHTS.map((l) => l.name).join(' / ')})`);
    }
    // The hero frames at the real size (three pixels a cell, 1366 x 768).
    const ts = Object.assign(L.T.makeTerrainState(), { riversAtOnce: true });
    for (const [si, li] of [[2, 0], [0, 1], [3, 1], [1, 2]]) {
      const { pixels } = frame(L, ts, one, weather, SIZES[0], STAGES[si], LIGHTS[li]);
      const big = new Uint32Array(SIZES[0].w * 3 * SIZES[0].h * 3);
      blit(big, SIZES[0].w * 3, pixels, SIZES[0].w, SIZES[0].h, 0, 0, 3);
      const out = path.join(dir, `hero-${one.body.id}-${STAGES[si].name.replace(' ', '-').toLowerCase()}-${LIGHTS[li].name.toLowerCase()}.png`);
      fs.writeFileSync(out, png(SIZES[0].w * 3, SIZES[0].h * 3, big));
      console.log(`picture: ${path.relative(ROOT, out)}`);
    }
  }
}

/* ------------------------------------------------------------------ T3d: low, through the terrain camera */

/** The heights shown low (distance from the middle in radii): ATMOSPHERE's floor, SKY, TERRAIN, and lower. */
const LOW = [
  { name: 'ATMOSPHERE 1.4', away: 1.4 },
  { name: 'SKY 1.1', away: 1.1 },
  { name: 'TERRAIN 1.03', away: 1.03 },
  { name: 'TERRAIN 1.01', away: 1.01 },
  // (T5 RAYCAST) lower, where the ground stands up against the sky: toward the 1.0015 floor.
  { name: 'TERRAIN 1.005', away: 1.005 },
  { name: 'TERRAIN 1.002', away: 1.002 },
];

/** A facing-frame vector in the planet's frame (as globe.ts turns it: F, then the lean, then the spin). */
function toPlanet(spin, tilt, hx, hy, hz) {
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const rx = ct * hx + st * hy;
  const ry = st * hx - ct * hy;
  const cs = Math.cos(spin);
  const ss = Math.sin(spin);
  return [cs * rx - ss * hz, ry, -ss * rx - cs * hz];
}

/**
 * --low: a sheet per world, rows the heights in LOW, columns the lights, each frame drawn through the terrain camera
 * (camera.ts) standing over the point the orbit view has in its middle, looking north, its tilt settled (cameraStep); and
 * two hero frames at the real size.
 */
function printLow(L, args) {
  const systems = L.U.makeUniverse();
  const all = L.B.makeBodies(systems);
  const dir = path.join(ROOT, 'Temp', 'starfield-terrain');
  fs.mkdirSync(dir, { recursive: true });
  const FOV = 0.5;
  for (let n = 0; n + 1 < args.positional.length; n += 2) {
    const one = worldOf(L, all, systems, Number(args.positional[n]), Number(args.positional[n + 1]), -1);
    const c = L.C.conditionsOf(systems, Number(args.positional[n]), Number(args.positional[n + 1]));
    const grid = c === null ? null : L.C.ruleGrid(c, 100);
    const weather = grid === null || process.env.TERRAIN_NO_WEATHER === '1' ? null : { cloud: grid.cloud, storm: grid.storm, rows: L.C.LAT, cols: L.C.LON, sunAt: grid.sunAt };
    // (T4b) TERRAIN_SPIN turns another stretch of the world under the camera.
    const spin = process.env.TERRAIN_SPIN === undefined ? 0.9 : Number(process.env.TERRAIN_SPIN);
    const tilt = (one.body.axis ?? 0) * 0.5;
    // (T5) TERRAIN_AT=river stands the camera over the world's greatest drawn river instead (the land cell of most flow
    // where riverAt shows one: the greatest often ends at the coast).
    let g = toPlanet(spin, tilt, 0, 0, -1);
    // TERRAIN_AT=inland: the same over upland (the land cell of most flow on ground above 0.03), where the tributaries are.
    const at = process.env.TERRAIN_AT;
    if (at === 'river' || at === 'inland') {
      const net = L.T.makeRivers(one.world);
      L.T.bakeRiversSome(net, Infinity);
      const o = L.T.makeRiverOut();
      let best = -1;
      for (let c = 0; c < net.cells; c += 1) {
        if (net.height[c] < (at === 'inland' ? 0.03 : 0) || (best >= 0 && net.flow[c] <= net.flow[best])) continue;
        L.T.riverAt(net, net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2], 2e-4, o);
        if (o.river > 0.5) best = c;
      }
      if (best >= 0) g = [net.P[best * 3], net.P[best * 3 + 1], net.P[best * 3 + 2]];
    }
    // (T5 RAYCAST) TERRAIN_AT=range: beside the world's highest ground (of 20,000 points), so the ranges stand against the sky.
    if (at === 'range') {
      const pts = L.T.fibonacci(20000);
      let best = 0;
      let top = -Infinity;
      for (let n = 0; n < 20000; n += 1) {
        const h = L.T.sample(one.world, pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2], 0.005, false);
        if (h > top) {
          top = h;
          best = n;
        }
      }
      g = [pts[best * 3], pts[best * 3 + 1], pts[best * 3 + 2]];
    }
    const stageAt = (low) => {
      // Over a river (or before the highest range), stand two heights south of it so it lies ahead (the camera looks north).
      let s = g;
      if (at === 'river' || at === 'inland' || at === 'range') {
        const back = 2 * (low.away - 1);
        const nx = -g[0] * g[1];
        const ny = 1 - g[1] * g[1];
        const nz = -g[2] * g[1];
        const nl = Math.hypot(nx, ny, nz) || 1;
        const q = [g[0] - (nx / nl) * back, g[1] - (ny / nl) * back, g[2] - (nz / nl) * back];
        const ql = Math.hypot(...q);
        s = q.map((c) => c / ql);
      }
      const cam = L.T.makeCamera(s[0], s[1], s[2], 0, 1, 0, low.away, 0.00005);
      for (let f = 0; f < 240; f += 1) L.T.cameraStep(cam, 1 / 60, FOV);
      const b = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 };
      return { name: low.name, away: low.away, camera: L.T.cameraBasis(cam, b), fovHalf: FOV };
    };
    const size = SIZES[0];
    const SW = size.w * LIGHTS.length;
    const SH = size.h * LOW.length;
    const sheet = new Uint32Array(SW * SH);
    const ts = Object.assign(L.T.makeTerrainState(), { riversAtOnce: true });
    LOW.forEach((low, row) => {
      const stage = stageAt(low);
      LIGHTS.forEach((light, col) => {
        const { pixels, stats } = frame(L, ts, one, weather, size, stage, light, { time: true, spin });
        blit(sheet, SW, pixels, size.w, size.h, col * size.w, row * size.h, 1);
        console.log(`  ${size.name} ${one.name} ${low.name.padEnd(15)} ${light.name.padEnd(6)} cells ${String(stats.cells).padStart(6)} tiles ${stats.tiles} deepest level ${stats.deepest}  draw ${stats.ms.toFixed(2)} ms`);
      });
    });
    const out = path.join(dir, `low-${one.body.id}-${size.name}.png`);
    fs.writeFileSync(out, png(SW, SH, sheet));
    console.log(`picture: ${path.relative(ROOT, out)} (rows ${LOW.map((s) => s.name).join(' / ')}; columns ${LIGHTS.map((l) => l.name).join(' / ')})`);
    for (const [hi, li] of [[1, 0], [2, 2], [3, 4]]) {
      const { pixels } = frame(L, Object.assign(L.T.makeTerrainState(), { riversAtOnce: true }), one, weather, size, stageAt(LOW[hi]), LIGHTS[li], { spin });
      const big = new Uint32Array(size.w * 3 * size.h * 3);
      blit(big, size.w * 3, pixels, size.w, size.h, 0, 0, 3);
      const hero = path.join(dir, `low-hero-${one.body.id}${process.env.TERRAIN_SPIN === undefined ? '' : `-spin${process.env.TERRAIN_SPIN}`}-${LOW[hi].away}-${LIGHTS[li].name.toLowerCase()}.png`);
      fs.writeFileSync(hero, png(size.w * 3, size.h * 3, big));
      console.log(`picture: ${path.relative(ROOT, hero)}`);
    }
  }
}

function census(L) {
  const systems = L.U.makeUniverse();
  const all = L.B.makeBodies(systems);
  const counts = {};
  const first = {};
  all.forEach((entry, s) => {
    for (const body of entry.bodies) {
      const kind = L.T.makeWorld(body, entry.suns[0]).kind;
      counts[kind] = (counts[kind] ?? 0) + 1;
      if (first[kind] === undefined && body.moon === -1) first[kind] = `${s} ${body.planet}`;
    }
  });
  console.log(`worlds by kind across ${all.length} systems:`, counts);
  console.log('the first planet of each kind (system planet):', first);
}

function parse(argv) {
  const args = { positional: [], moon: -1, out: undefined, mode: undefined, sheet: false, census: false };
  for (let n = 0; n < argv.length; n += 1) {
    const a = argv[n];
    if (a === '--moon') args.moon = Number(argv[++n]);
    else if (a === '--out') args.out = path.resolve(argv[++n]);
    else if (a === '--mode') args.mode = argv[++n];
    else if (a === '--sheet') args.sheet = true;
    else if (a === '--census') args.census = true;
    else if (a === '--stages') args.stages = true;
    else if (a === '--low') args.low = true;
    else args.positional.push(a);
  }
  return args;
}

const args = parse(process.argv.slice(2));
const L = load();
if (args.mode) L.T.LAND_COLOURS.mode = args.mode;
if (args.census) census(L);
else if (args.sheet) printSheet(L, args);
else if (args.stages) printStages(L, args);
else if (args.low) printLow(L, args);
else if (args.positional.length >= 2) printOne(L, args);
else {
  console.log('usage: node scripts/starfield-terrain.cjs <system> <planet> [--moon m] | --sheet | --census  [--out file] [--mode world|wild]');
  process.exit(1);
}
