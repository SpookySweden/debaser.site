// LEAF COLOUR (docs/lanes/leaf-colour; Luke, 2026-12-23: "is dark makes sense"): what grows follows its sun, behind GROWN.leaf, off.
// Files it reads and plants on (named in full so checks:changed picks it up): app/lib/backdrops/starfieldplus/terrain/grown/leaf.ts,
// app/lib/backdrops/starfieldplus/terrain/palette.ts, read.ts, hue.ts, app/lib/backdrops/starfieldplus/true-colour.ts.
//   AIMED  every plant's target text is still in its file, once
//   OFF    switched off, every world of the universe has main's colours (8e606066): both palettes, the readable inks, the colour from afar
//   WATER  under an orange or red sun (0.2 and under), fresh water (rivers, lakes, shallows) and every living green drawn are 1.6 apart in lightness
//   SAME   switched on, suns of heat 0.3 to 0.5 change nothing
//   ONLY   switched on, under any sun, no colour of any other kind of ground than the seven changes, on any world, readable or not
//          (but, under a sun redder than 0.3, fresh water and ground painted green: the coordinator's feedback of 2026-12-23)
//   FOLLOWS  on a world painted its own colour, under a sun of 0.1 or less: nothing that lives or is painted green stays bright (0.4 of
//          white at most), and grass stands 1.2 or more over the woods
//   FALLS  a leaf's level ground gets no lighter as its sun reddens from 0.3 to 0, and is darker at 0; under a blue one, never darker
//   STEPS  readable ground, every world with greens, under its own sun and five others: a leaf's shaded, level and lit tones at least
//          1.35 apart in lightness, level ground at least 0.13 of white's; the plain palette keeps the floor too
//   SHOWS  as drawn on the readable ground, both halves: under the reddest sun what grows is darker than today's (0.95 of it or less), or has
//          stepped off its sea's look; no world with greens looks as it did
//   TWO    where woods and grass are two tones today (a ratio of 1.15 or more in lightness) they still are (1.07, the same way round)
//   SEA    on a world with seas the leafy land stands out from the sea: 1.15 apart in lightness, or 45 degrees in hue
//   EYE    every EYE world: the hot middle's ground is 1.35 lighter than the ring's leaves, or (paler suns) 45 degrees of hue from them
// Run: npm run checks -- --names check-terrain-leaf.cjs   (or: node Temp/check-terrain-leaf.cjs; --plants runs every plant; --measure)
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn, execFileSync } = require('node:child_process');
const { makeLoader, ROOT, TERRAIN } = require('./terrain-bake2/loader.cjs');

const SF = path.join(TERRAIN, '..');
const BASE = '8e606066';
const FILES = { 'leaf.ts': path.join(TERRAIN, 'grown', 'leaf.ts'), 'palette.ts': path.join(TERRAIN, 'palette.ts'), 'read.ts': path.join(TERRAIN, 'read.ts'), 'true-colour.ts': path.join(SF, 'true-colour.ts') };
const PLANTS = [
  { n: 1, red: 'OFF', file: 'leaf.ts', from: 'if (!GROWN.leaf.on || heat === undefined) return 0;', to: 'if (heat === undefined) return 0;' },
  { n: 2, red: 'SAME', file: 'leaf.ts', from: '[0.5, paleYellow, 0],', to: '[0.5, paleYellow, 0.1],' },
  { n: 3, red: 'ONLY', file: 'leaf.ts', from: '[BIOME.WETLAND, 1], [BIOME.TUNDRA, 0.5],', to: '[BIOME.WETLAND, 1], [BIOME.TUNDRA, 0.5], [BIOME.SAND, 1],' },
  { n: 4, red: 'ONLY', file: 'read.ts', from: 'for (const b of LEAVES.keys()) {\n    // (Savanna', to: 'for (let b = 0; b < BIOMES; b += 1) {\n    // (Savanna' },
  { n: 5, red: 'FALLS', file: 'leaf.ts', from: '[0.1, darkOlive, 0.5],', to: '[0.1, darkOlive, 0.95],' },
  { n: 6, red: 'STEPS', file: 'read.ts', from: 'leaves && LEAVES.has(kind)) {\n      if (w.hasSea) leafFromSea(out, k, out[BIOME.SEA * TONES + 2], white);\n      leafSteps(out, k, white);\n', to: 'leaves && LEAVES.has(kind)) {\n      if (w.hasSea) leafFromSea(out, k, out[BIOME.SEA * TONES + 2], white);\n' },
  { n: 7, red: 'TWO', file: 'leaf.ts', from: '[0, nearBlack, 0.72],', to: '[0, nearBlack, 1.45],' },
  { n: 10, red: 'SEA', file: 'read.ts', from: 'leaves && LEAVES.has(kind)) {\n      if (w.hasSea) leafFromSea(out, k, out[BIOME.SEA * TONES + 2], white);\n      leafSteps(out, k, white);\n', to: 'leaves && LEAVES.has(kind)) {\n      leafSteps(out, k, white);\n' },
  { n: 8, red: 'WATER', file: 'read.ts', from: 'waterFromLeaf(out, (BIOME.SHELF + half) * TONES, top,', to: '((...x) => x)(out, (BIOME.SHELF + half) * TONES, top,' },
  { n: 12, red: 'FOLLOWS', file: 'read.ts', from: "w.kind !== 'eye' && hue.look !== 'not'", to: 'false' },
  { n: 11, red: 'SHOWS', file: 'read.ts', from: "w.kind !== 'eye' && hue.look === 'graded'", to: 'living < -1' },
  { n: 9, red: 'EYE', file: 'read.ts', from: 'out.set(grown.subarray(k, k + TONES), k);', to: "out.set(w.kind === 'eye' ? pal.subarray((BIOME.DUNES + BIOMES) * TONES, (BIOME.DUNES + BIOMES + 1) * TONES) : grown.subarray(k, k + TONES), k);" },
];
const PLANT = PLANTS.find((p) => p.n === Number(process.env.LEAF_PLANT ?? 0));
const text = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

if (process.argv.includes('--plants')) {
  const list = [...PLANTS];
  let bad = 0;
  const one = async () => {
    for (let p = list.shift(); p !== undefined; p = list.shift()) {
      const out = await new Promise((done) => {
        let said = '';
        const c = spawn(process.execPath, [__filename], { env: { ...process.env, LEAF_PLANT: String(p.n) } });
        c.stdout.on('data', (d) => (said += d));
        c.stderr.on('data', (d) => (said += d));
        c.on('close', () => done(said));
      });
      const red = out.split('\n').filter((l) => l.startsWith('FAIL'));
      const ok = red.some((l) => l.startsWith(`FAIL ${p.red}`));
      if (!ok) bad += 1;
      console.log(`PLANT ${p.n} (${p.red}): ${ok ? 'red as wanted' : 'NOT RED'}\n    ${(red.find((l) => l.startsWith(`FAIL ${p.red}`)) ?? out.slice(-400)).slice(0, 240)}`);
    }
  };
  Promise.all([one(), one(), one()]).then(() => {
    console.log(bad === 0 ? 'every plant turned its claim red' : `${bad} plant(s) not red`);
    process.exit(bad === 0 ? 0 : 1);
  });
  return;
}

let failed = 0;
const claim = (name, ok, said) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(6)} ${said}`); if (!ok) failed += 1; };
const lost = PLANTS.filter((p) => text(FILES[p.file]).split(p.from).length !== 2).map((p) => p.n);
claim('AIMED', lost.length === 0, `each of ${PLANTS.length} plants finds its place once${lost.length ? ` (lost: ${lost})` : ''}`);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'leaf-'));
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
/** The site's code: as it is (with the plant), or (`before`) with the files this lane touched as main had them. */
function code(before) {
  const over = {};
  if (before) {
    for (const [name, f] of Object.entries(FILES)) {
      if (name === 'leaf.ts') continue;
      const to = path.join(tmp, `base-${name}`);
      fs.writeFileSync(to, execFileSync('git', ['show', `${BASE}:${path.relative(ROOT, f).split(path.sep).join('/')}`], { cwd: ROOT, maxBuffer: 1e8 }));
      over[f] = to;
    }
  } else if (PLANT !== undefined) {
    const to = path.join(tmp, `plant-${PLANT.file}`);
    fs.writeFileSync(to, text(FILES[PLANT.file]).replace(PLANT.from, () => PLANT.to));
    over[FILES[PLANT.file]] = to;
  }
  const load = makeLoader(over);
  return {
    T: load(path.join(TERRAIN, 'index.ts')), P: load(FILES['palette.ts']), R: load(FILES['read.ts']), H: load(path.join(TERRAIN, 'hue.ts')),
    C: load(FILES['true-colour.ts']), G: before ? null : load(FILES['leaf.ts']),
    E: load(path.join(ROOT, 'app', 'lib', 'backdrops', 'engine.ts')), themes: load(path.join(ROOT, 'app', 'lib', 'ui', 'themes.ts')),
    U: load(path.join(SF, 'universe.ts')), layers: load(path.join(SF, 'layers.ts')), TL: load(path.join(TERRAIN, 'tiles.ts')),
  };
}
const was = code(true);
const now = code(false);
now.TL.bakeHand.start = null;
const B = now.T.BIOME;
const N = now.P.TONES;
const BIOMES = 27;
const palette = {};
for (const [name, hex] of Object.entries(now.themes.DYES)) {
  const n = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  if (now.E.DYES.includes(n)) palette[n] = now.E.pixelFromHex(hex);
}
const white = palette.white;
const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
const hueSat = (c) => {
  const [r, g, b] = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  const mx = Math.max(r, g, b);
  const d = mx - Math.min(r, g, b);
  const h = d === 0 ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, mx > 0 ? d / mx : 0];
};
const huesApart = (a, b) => { const d = Math.abs(hueSat(a)[0] - hueSat(b)[0]) % 360; return d > 180 ? 360 - d : d; };
const ratio = (a, b) => Math.max(lum(a), lum(b)) / Math.max(1, Math.min(lum(a), lum(b)));

const sunColour = (h) => now.E.pixelFromHex(h < 0.15 ? '#ff6a3c' : h < 0.3 ? '#ffb070' : h < 0.55 ? '#fff4d8' : h < 0.8 ? '#dfe8ff' : '#9fc0ff');
/** Every rocky world of the universe, with its sun and an ink of its own. */
const worlds = [];
const list = now.layers.bodiesOf(now.U.makeUniverse());
for (const e of list) for (const body of e.bodies) {
  if (body.kind === 'gas' || body.kind === 'anomaly') continue;
  const w = now.T.makeWorld(body, e.suns[0]);
  const own = now.E.wheel(((w.seed >>> 0) % 997) / 997);
  worlds.push({ w, heat: e.suns[0].heat, own, count: now.R.kindsOn(w) });
}
const DRY = ['SAND', 'SAVANNA', 'HOT_DESERT', 'COLD_DESERT', 'TUNDRA', 'DUNES', 'SALT'];
/** Savanna or cold scrub drawn in the sand's ink (read.ts): not a leaf's colour on the readable ground. */
const asSand = (o, b) => o.w.kind !== 'eye' && (b === B.SAVANNA || b === B.TUNDRA) && DRY.map((n) => B[n]).filter((k) => o.count[k] > 0).sort((x, y) => o.count[y] - o.count[x])[0] !== b;
const LEAF = [B.GRASS, B.SAVANNA, B.FOREST, B.BOREAL, B.JUNGLE, B.WETLAND, B.TUNDRA];
const green = worlds.filter((o) => [...now.R.GREENS].some((b) => o.count[b] > 0));
const at = (o, heat) => ({ ...o.w, sunHeat: heat });
const inksOf = (o, heat) => ({ world: o.own, sun: sunColour(heat) });
const pals = (M, o, heat, near = false) => {
  const w = at(o, heat);
  const hued = M.P.huedPaletteOf(w, palette, inksOf(o, heat), near);
  return { w, hued, read: M.R.fourInks(w, hued, M.H.hueOf(w), o.count, palette, white), plain: M.P.paletteOf(w, palette, inksOf(o, heat), 'natural', near) };
};
const afar = (M, o, heat) => M.C.faceInk(o.w.kind, palette, o.own, sunColour(heat), at(o, heat));
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const HEATS = [0, 0.1, 0.2, 0.75, 1];

now.G.GROWN.leaf.on = false;
{
  let bad = 0;
  for (const o of worlds) {
    for (const near of [false, true]) {
      const [a, b] = [pals(was, o, o.heat, near), pals(now, o, o.heat, near)];
      if (!same(a.hued, b.hued) || !same(a.read, b.read) || !same(a.plain, b.plain)) bad += 1;
    }
    if (afar(was, o, o.heat) !== afar(now, o, o.heat)) bad += 1;
  }
  claim('OFF', bad === 0, `switched off: ${worlds.length} worlds, ${bad} colour sets unlike main's`);
}
now.G.GROWN.leaf.on = true;
{
  let bad = 0;
  let tried = 0;
  for (const o of worlds) for (const heat of [0.3, 0.33, 0.4, 0.47, 0.5]) {
    if (tried % 3 === 0 || heat === 0.3 || heat === 0.5) {
      const [a, b] = [pals(was, o, heat), pals(now, o, heat)];
      if (!same(a.hued, b.hued) || !same(a.read, b.read) || !same(a.plain, b.plain) || afar(was, o, heat) !== afar(now, o, heat)) bad += 1;
    }
    tried += 1;
  }
  claim('SAME', bad === 0, `suns of 0.3 to 0.5: ${bad} colour sets changed`);
}
{
  let bad = 0;
  let changed = 0;
  let wet = 0;
  let moss = 0;
  let first = '';
  for (const o of worlds) for (const heat of [...HEATS, o.heat]) {
    const [a, b] = [pals(was, o, heat), pals(now, o, heat)];
    for (const key of ['hued', 'read', 'plain']) for (let i = 0; i < a[key].length; i += 1) {
      if (a[key][i] === b[key][i]) continue;
      const kind = Math.floor(i / N) % BIOMES;
      if (LEAF.includes(kind)) changed += 1;
      else if (heat < 0.3 && DRY.includes(now.T.BIOME_NAMES[kind]) && now.G.looksGreen(a[key][Math.floor(i / N) * N + 2])) moss += 1;
      else if (kind === B.SHELF && heat < 0.3) wet += 1;
      else {
        bad += 1;
        first ||= ` (first: ${now.T.BIOME_NAMES[kind]} in ${key}, ${o.w.key}, sun ${heat})`;
      }
    }
  }
  claim('ONLY', bad === 0 && changed > 0, `${changed} leaf tones changed, ${bad} of any other kind but ${wet} of fresh water and ${moss} of ground painted green, under suns redder than 0.3${first}`);
}
{
  let bad = 0;
  let still = 0;
  let worst = '';
  for (const o of green.filter((_, n) => n % 8 === 0)) {
    let before = null;
    for (let h = 30; h >= 0; h -= 1) {
      // (The same sun's colour all the way, or the light's own lean would move the lit tones.)
      const p = now.P.paletteOf(at(o, h / 100), palette, { world: o.own, sun: white });
      const level = LEAF.map((b) => lum(p[b * N + 2]));
      if (before !== null) level.forEach((v, i) => { if (v > before[i] + 1) { bad += 1; worst = ` (${now.T.BIOME_NAMES[LEAF[i]]} at ${h / 100}: ${before[i].toFixed(1)} to ${v.toFixed(1)})`; } });
      before = level;
    }
    const zero = now.P.paletteOf(at(o, 0), palette, { world: o.own, sun: white });
    const ours = now.P.paletteOf(at(o, 0.3), palette, { world: o.own, sun: white });
    const blue = now.P.paletteOf(at(o, 1), palette, { world: o.own, sun: white });
    for (const b of LEAF) {
      if (!(lum(zero[b * N + 2]) < lum(ours[b * N + 2]))) still += 1;
      if (lum(blue[b * N + 2]) < lum(ours[b * N + 2]) - 1) still += 1;
    }
  }
  claim('FALLS', bad === 0 && still === 0, `below 0.05 no darker; ${bad} steps lighter toward a red sun${worst}, ${still} leaves not darker at 0 or darker at 1`);
}
{
  const low = { lit: 9, shade: 9, level: 9, plain: 9 };
  let tried = 0;
  for (const o of green) for (const heat of [...HEATS, o.heat]) {
    if (now.G.leafBy(heat) === 0) continue;
    const p = pals(now, o, heat);
    const hue = now.H.hueOf(p.w);
    for (const b of LEAF) {
      if (o.count[b] === 0 || asSand(o, b)) continue;
      for (const half of [0, BIOMES]) {
        const t = [1, 2, 3].map((n) => lum(p.read[(b + half) * N + n]));
        low.shade = Math.min(low.shade, t[1] / Math.max(1, t[0]));
        low.lit = Math.min(low.lit, t[2] / t[1]);
        low.level = Math.min(low.level, t[1] / lum(white));
        low.plain = Math.min(low.plain, (0.86 * lum(p.plain[b * N + 2])) / lum(white));
        tried += 1;
      }
    }
  }
  claim('STEPS', low.shade >= 1.35 && low.lit >= 1.35 && low.level >= 0.13 && low.plain >= 0.13, `${tried} leaf inks: level over shaded ${low.shade.toFixed(2)}, lit over level ${low.lit.toFixed(2)} (1.35), darkest level ${low.level.toFixed(3)} of white, plain ${low.plain.toFixed(3)} (0.13)`);
}
{
  let low = 9;
  let plain = 9;
  let tried = 0;
  for (const o of green) for (const heat of [0, 0.05, 0.1, 0.15, 0.2, o.heat]) {
    if (heat > 0.2) continue;
    const p = pals(now, o, heat);
    const living = [B.GRASS, B.FOREST, B.BOREAL, B.JUNGLE, B.WETLAND, B.SAVANNA].filter((b) => o.count[b] > 0 && !asSand(o, b) && (b !== B.SAVANNA || now.H.hueOf(p.w).look !== 'not' || ![B.GRASS, B.FOREST, B.BOREAL, B.JUNGLE, B.WETLAND].some((g) => o.count[g] > 0)));
    if (living.length === 0) continue;
    for (const half of [0, BIOMES]) for (const b of living) {
      // (Tan savanna in its natural colour is not a living green: brown against blue reads by itself. It counts where it follows its
      // sun on a world painted its own colour, or is all the green there is.)
      const look = now.H.hueOf(p.w).look;
      const follows = o.w.kind !== 'eye' && (look === 'fully' || (look === 'graded' && half === BIOMES));
      if (b === B.SAVANNA && !follows && living.length > 1) continue;
      low = Math.min(low, ratio(p.read[(B.SHELF + half) * N + 2], p.read[(b + half) * N + 2]));
    }
    plain = Math.min(plain, ratio(p.plain[B.SHELF * N + 2], p.plain[B.GRASS * N + 2]));
    tried += 1;
  }
  claim('WATER', low >= 1.6 && plain >= 1.6, `${tried} worlds and suns: fresh water and green at least ${low.toFixed(2)} apart readable, ${plain.toFixed(2)} plain (1.6)`);
}
{
  let same_ = 0;
  let tried = 0;
  let worst = '';
  for (const o of green) {
    const [a, b] = [pals(was, o, 0.05), pals(now, o, 0.05)];
    for (const kind of [B.GRASS, B.FOREST, B.BOREAL, B.JUNGLE, B.WETLAND, B.SAVANNA]) {
      if (o.count[kind] === 0 || asSand(o, kind)) continue;
      for (const half of [0, BIOMES]) {
        const k = (kind + half) * N + 2;
        const by = lum(b.read[k]) / lum(a.read[k]);
        // (An ink already under a quarter of white is dark already, and one the sea's look pushed off may not go down.)
        const floor = lum(a.read[k]) < 0.25 * lum(white);
        const stepped = o.w.hasSea && ratio(b.read[k], b.read[B.SEA * N + 2]) >= 1.15 && ratio(b.read[k], b.read[B.SEA * N + 2]) <= 1.25;
        tried += 1;
        if (by > 0.95 && !floor && !stepped) { same_ += 1; worst = ` (${o.w.key} ${now.T.BIOME_NAMES[kind]}${half ? ' hued' : ''}: ${by.toFixed(2)} of today's)`; }
      }
    }
  }
  // (And under the bluest, on the coloured half of a graded world: paler than today's, not the low ground's ink untouched.)
  for (const o of green.filter((g) => g.w.kind !== 'eye')) {
    const [a, b] = [pals(was, o, 1), pals(now, o, 1)];
    if (now.H.hueOf(b.w).look !== 'graded') continue;
    for (const kind of [B.GRASS, B.FOREST, B.BOREAL, B.JUNGLE, B.WETLAND]) {
      if (o.count[kind] === 0) continue;
      const k = (kind + BIOMES) * N + 2;
      tried += 1;
      // (A light ink already at the ceiling cannot go paler.)
      if (a.read[k] === b.read[k] && lum(a.read[k]) < lum(white) / 1.4) { same_ += 1; worst = ` (${o.w.key} ${now.T.BIOME_NAMES[kind]} under a blue sun: unchanged)`; }
    }
  }
  claim('SHOWS', same_ === 0 && tried > 0, `${tried} drawn leaf inks under the reddest and bluest suns: ${same_} as before${worst}`);
}
{
  let bright = 0;
  let close = 0;
  let tried = 0;
  let worst = '';
  for (const o of green.filter((g) => g.w.kind !== 'eye')) for (const heat of [0.05, 0.1]) {
    const [a, b] = [pals(was, o, heat), pals(now, o, heat)];
    const look = now.H.hueOf(b.w).look;
    if (look === 'not') continue;
    for (const half of look === 'fully' ? [0, BIOMES] : [BIOMES]) {
      const inks = [[], []];
      for (let kind = 4; kind < BIOMES; kind += 1) {
        const k = (kind + half) * N + 2;
        const lives = LEAF.includes(kind) && !asSand(o, kind);
        if (o.count[kind] === 0 || !(lives || (DRY.includes(now.T.BIOME_NAMES[kind]) && now.G.looksGreen(a.read[k])))) continue;
        tried += 1;
        if (lum(b.read[k]) > 0.4 * lum(white)) { bright += 1; worst = ` (${o.w.key} ${now.T.BIOME_NAMES[kind]} at ${heat}: ${(lum(b.read[k]) / lum(white)).toFixed(2)})`; }
        inks[[B.FOREST, B.BOREAL, B.JUNGLE].includes(kind) ? 1 : 0].push(lum(b.read[k]));
      }
      if (inks[0].length && inks[1].length && Math.min(...inks[0]) < 1.2 * Math.max(...inks[1])) close += 1;
    }
  }
  claim('FOLLOWS', bright === 0 && close === 0 && tried > 0, `${tried} living or green-painted inks on worlds of their own colour: ${bright} still bright${worst}, ${close} worlds where grass and woods are not a step apart`);
}
{
  let two = 0;
  let lost2 = 0;
  let least = 9;
  for (const o of green) for (const heat of HEATS) for (const wood of [B.FOREST, B.BOREAL, B.JUNGLE]) for (const grass of [B.GRASS, B.SAVANNA]) {
    const inks = { world: o.own, sun: white };
    const today = was.P.paletteOf(at(o, heat), palette, inks);
    const new_ = now.P.paletteOf(at(o, heat), palette, inks);
    const [a, b] = [lum(today[grass * N + 2]), lum(today[wood * N + 2])];
    if (a / b < 1.15) continue;
    two += 1;
    const r = lum(new_[grass * N + 2]) / lum(new_[wood * N + 2]);
    least = Math.min(least, r);
    if (r < 1.07) lost2 += 1;
  }
  claim('TWO', lost2 === 0 && two > 0, `${two} pairs of wood and grass two tones today, ${lost2} no longer (the closest ${least.toFixed(2)})`);
}
{
  let bad = 0;
  let tried = 0;
  let worst = '';
  for (const o of green.filter((g) => g.w.hasSea && g.w.kind !== 'eye')) for (const heat of [...HEATS, o.heat]) {
    if (now.G.leafBy(heat) === 0) continue;
    const p = pals(now, o, heat);
    const sea = p.read[B.SEA * N + 2];
    for (const b of [B.FOREST, B.GRASS]) {
      if (o.count[b] === 0) continue;
      const land = p.read[b * N + 2];
      tried += 1;
      if (ratio(land, sea) < 1.15 && huesApart(land, sea) < 45) { bad += 1; worst = ` (${o.w.key} at ${heat}: ${ratio(land, sea).toFixed(2)}, ${huesApart(land, sea).toFixed(0)} degrees)`; }
    }
  }
  claim('SEA', bad === 0 && tried > 0, `${tried} leafy lands beside their seas, ${bad} that do not stand out${worst}`);
}
{
  const eyes = worlds.filter((o) => o.w.kind === 'eye');
  let bad = 0;
  let tried = 0;
  let worst = '';
  for (const o of eyes) for (const heat of [...HEATS, o.heat]) {
    if (now.G.leafBy(heat) === 0) continue;
    const p = pals(now, o, heat);
    const ring = p.read[B.FOREST * N + 2];
    for (const b of [B.DUNES, B.HOT_DESERT, B.SALT]) {
      if (o.count[b] === 0) continue;
      const middle = p.read[(b + BIOMES) * N + 2];
      tried += 1;
      const darker = lum(middle) / lum(ring);
      if (darker < 1.35 && huesApart(middle, ring) < 45) { bad += 1; worst = ` (${o.w.key} at ${heat}, ${now.T.BIOME_NAMES[b]}: ${darker.toFixed(2)}, ${huesApart(middle, ring).toFixed(0)} degrees)`; }
    }
  }
  claim('EYE', bad === 0 && tried > 0, `${eyes.length} EYE worlds (suns ${eyes.map((o) => o.heat.toFixed(2)).join(' ')}): ${tried} hot grounds beside their rings, ${bad} too like them${worst}`);
}
console.log(failed === 0 ? 'check-terrain-leaf: all held' : `check-terrain-leaf: ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
