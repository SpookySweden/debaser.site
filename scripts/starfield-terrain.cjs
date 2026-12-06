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
const SOURCES = ['app/lib/backdrops/starfieldplus/terrain/index.ts', 'app/lib/backdrops/starfieldplus/bodies.ts', 'app/lib/ui/themes.ts'];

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

function census(L) {
  const systems = L.U.makeUniverse();
  const all = L.B.makeBodies(systems);
  const counts = {};
  for (const entry of all) for (const body of entry.bodies) {
    const kind = L.T.makeWorld(body, entry.suns[0]).kind;
    counts[kind] = (counts[kind] ?? 0) + 1;
  }
  console.log(`worlds by kind across ${all.length} systems:`, counts);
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
    else args.positional.push(a);
  }
  return args;
}

const args = parse(process.argv.slice(2));
const L = load();
if (args.mode) L.T.LAND_COLOURS.mode = args.mode;
if (args.census) census(L);
else if (args.sheet) printSheet(L, args);
else if (args.positional.length >= 2) printOne(L, args);
else {
  console.log('usage: node scripts/starfield-terrain.cjs <system> <planet> [--moon m] | --sheet | --census  [--out file] [--mode world|wild]');
  process.exit(1);
}
