// SOFT SNOW (Luke, 2026-12-22: "Yes, softer snow"; docs/lanes/missing-white/BRIEF.md). Snow drawn as the site draws it, read back cell by cell: the
// same worlds, all their land made snow, under a high and a middling sun. Files: app/lib/backdrops/starfieldplus/terrain/palette.ts (SOFT), globe.ts.
//   SOFT    near the ground, a view filled with sunlit snow averages under 0.8 of white's light, and no cell of it is over 0.82; nor is it dim (over 0.6)
//   ICE     near the ground a view filled with ice, or with frozen sea, is under 0.8 too, and no tone of it is over the snow's
//   COOL    near the ground it is bluer than it is red, whatever its sun; snow in its world's own colour (hue.ts) may be any, but neither is ever a plain grey
//   SIDES   near the ground lit snow stands well off its shaded side
//   WHITE   from orbit it is lighter than close up, and still near white
//   EASE    on the way down its light only ever falls, never in a step
//   SHARED  a world drawn low and then from orbit is as white there as if it had never been low
// Then each planted fault, in a copy in memory, turns its claim red. Run: npm run checks -- --names check-terrain-snow.cjs
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { makeLoader, ROOT } = require('./terrain-bake2/loader.cjs');
const SF = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const at = (f) => path.join(SF, f);
const read = (f) => fs.readFileSync(at(f), 'utf8').replace(/\r\n/g, '\n');
const PLANTS = [
  { n: 1, red: 'SOFT', what: 'no hold on the snow at all (as it was)', file: 'terrain/palette.ts', from: '    if (soft !== undefined) for', to: '    if (soft === null) for' },
  { n: 2, red: 'SOFT', what: 'the ground never hands its height over', file: 'terrain/globe.ts', from: '  if (at === soft.at) return;', to: '  if (at !== soft.at || at === soft.at) return;' },
  { n: 3, red: 'COOL', what: 'dimmed plainly, not cooled', file: 'terrain/palette.ts', from: 'keepLight(cool, grey), by)', to: 'keepLight(cool, grey), 0)' },
  { n: 4, red: 'SIDES', what: 'the shaded side held as light as the lit', file: 'terrain/palette.ts', from: '[BIOME.SNOW, { far: [0.83, 0.89, 0.91], near: [0.73, 0.79, 0.8] }],', to: '[BIOME.SNOW, { far: [0.83, 0.89, 0.91], near: [0.5, 0.79, 0.8] }],' },
  { n: 5, red: 'WHITE', what: 'the near tones from orbit too', file: 'terrain/palette.ts', from: 'far: [0.83, 0.89, 0.91]', to: 'far: [0.73, 0.79, 0.8]' },
  { n: 6, red: 'EASE', what: 'the near tones come in at once', file: 'terrain/palette.ts', from: 't * t * (3 - 2 * t);\n}\n/**\n * `c` held', to: 't < 0.5 ? 0 : 1;\n}\n/**\n * `c` held' },
  { n: 8, red: 'ICE', what: 'ice left as it was', file: 'terrain/palette.ts', from: '  [BIOME.ICE, { near: [0.7, 0.77, 0.78] }],', to: '' },
  { n: 9, red: 'ICE', what: 'the frozen sea left as it was', file: 'terrain/palette.ts', from: '  [BIOME.SEA_ICE, { near: [0.7, 0.77, 0.78] }],', to: '' },
  { n: 7, red: 'SHARED', what: 'the orbit tones not put back', file: 'terrain/globe.ts', from: '  if (at === soft.at) return;', to: '  if (at <= soft.at) return;' },
];
if (process.env.SNOW_PLANT === undefined) {
  // The claims, then every plant, four at a time.
  const todo = [{ n: 0 }, ...PLANTS];
  let bad = 0;
  const one = async () => {
    for (let p = todo.shift(); p !== undefined; p = todo.shift()) {
      const text = await new Promise((done) => {
        let out = '';
        const c = spawn(process.execPath, [__filename], { env: { ...process.env, SNOW_PLANT: String(p.n) } });
        c.stdout.on('data', (d) => (out += d));
        c.stderr.on('data', (d) => (out += d));
        c.on('close', (code) => done({ out, code }));
      });
      if (p.n === 0) {
        if (text.code !== 0) bad += 1;
        console.log(text.out.trimEnd());
        continue;
      }
      const red = text.out.split('\n').filter((l) => l.startsWith('FAIL')).map((l) => l.split(/\s+/)[1]);
      const ok = red.includes(p.red);
      if (!ok) bad += 1;
      console.log(`${ok ? 'ok  ' : 'FAIL'} PLANT ${p.n}, ${p.what}: ${ok ? 'red as wanted' : 'NOT RED'} [${red}]${ok ? '' : `\n${text.out.slice(-500)}`}`);
    }
  };
  Promise.all([one(), one(), one(), one()]).then(() => process.exit(bad === 0 ? 0 : 1));
  return;
}

const overrides = {};
const plant = PLANTS.find((p) => p.n === Number(process.env.SNOW_PLANT ?? 0));
if (plant !== undefined) {
  if (read(plant.file).split(plant.from).length !== 2) throw new Error(`plant ${plant.n} has lost its place`);
  const f = path.join(os.tmpdir(), `snow-plant-${process.pid}.ts`);
  fs.writeFileSync(f, read(plant.file).replace(plant.from, () => plant.to));
  process.on('exit', () => fs.rmSync(f, { force: true }));
  overrides[at(plant.file)] = f;
}
const load = makeLoader(overrides);
const T = load(at('terrain/index.ts'));
const TL = load(at('terrain/tiles.ts'));
const E = load(path.join(SF, '..', 'engine.ts'));
const themes = load(path.join(SF, '..', '..', 'ui', 'themes.ts'));
const L = load(at('layers.ts'));
const systems = load(at('universe.ts')).makeUniverse();
TL.bakeHand.start = null;
const palette = {};
for (const [name, hex] of Object.entries(themes.DYES)) {
  const dyed = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  if (E.DYES.includes(dyed)) palette[dyed] = E.pixelFromHex(hex);
}
const lightOf = (c) => (0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255)) / 255;

let failed = 0;
const claim = (name, ok, text) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)} ${text}`);
  if (!ok) failed += 1;
};

/** Worlds of each look of the hue rule, one of each. */
const HU = load(at('terrain/hue.ts'));
const worlds = [];
for (const e of L.bodiesOf(systems)) for (const b of e.bodies) {
  if (worlds.length >= 3 || b.kind !== 'rocky' || !(b.air > 0) || b.locked || b.moon !== -1) continue;
  const w = T.makeWorld(b, e.suns[0]);
  if (w.kind !== 'temperate' || worlds.some((o) => HU.hueOf(o).look === HU.hueOf(w).look)) continue;
  worlds.push(w);
}
const [W, H] = [120, 80];
/** The world drawn from `high` radii up with its tiles' ground all snow; the ground's cells. (No cloud, no fog.) */
function look(ts, w, high, sunUp, tints, ground = T.BIOME.SNOW) {
  const px = new Uint32Array(W * H);
  const low = high < 0.2;
  const cam = T.makeCamera(0.3, 0.2, 0.93, 0.9, 0.1, -0.3, 1 + high, 0.00005);
  const basis = T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
  // The sun over the camera's own ground, `sunUp` of the way up, in the frame `lx` is in.
  const g = [cam.g[0], cam.g[1], cam.g[2]];
  const side = [cam.t[0], cam.t[1], cam.t[2]];
  const s = g.map((v, k) => v * sunUp + side[k] * Math.sqrt(1 - sunUp * sunUp));
  const M = T.globeFrame(0.9, 0.2);
  const l = [0, 1, 2].map((c) => M[c] * s[0] + M[3 + c] * s[1] + M[6 + c] * s[2]);
  for (let n = 0; n < 40; n += 1) {
    px.fill(0);
    const view = { cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: l[0], ly: l[1], lz: l[2], spin: 0.9, tilt: 0.2, colour: tints[0], sun: tints[1], airHeight: 0.04, palette, clock: 100, manmade: false, fog: false, weather: null, bakeMs: 1e6, camera: basis, fovHalf: low ? 0.4 : 0.25 };
    // (Done once a draw bakes nothing new either: ground baked in the very last draw had not been made snow yet.)
    const drew = T.terrainDraw(ts, w, px, W, H, view);
    const done = drew.wanted === 0 && drew.baked === 0;
    const seen = ts.seen.get(w.key);
    const walk = (t) => {
      t.biome?.fill(ground);
      for (const c of t.children ?? []) if (c !== null) walk(c);
    };
    for (const r of seen.tiles.roots) walk(r);
    if (done && n > 0) break;
  }
  // (The lower half: ground, below the horizon.)
  return px.subarray(W * (H / 2));
}
const state = () => Object.assign(T.makeTerrainState(), { riversOff: true });
const TINTS = [[palette.salmon, palette.flavine], [palette['light-blue'], palette.white], [palette.emerald, palette.salmon]];
const mean = (cells) => cells.reduce((sum, c) => sum + lightOf(c), 0) / cells.length;
const all = { most: 0, least: 1, cell: 0, blue: 1, sat: 1, gap: 1, orbit: 1, over: 1, step: 0, rise: 0, back: 0, ice: 0, iceOver: -1, iceLeast: 1 };
let views = 0;
for (const w of worlds) for (const tints of TINTS) {
  const ts = state();
  const orbit = Array.from(look(ts, w, 1.3, 0.9, tints)).filter((c) => c !== 0);
  let last = null;
  for (const high of [1.3, 0.9, 0.6, 0.42, 0.3, 0.21, 0.15, 0.1, 0.07, 0.05, 0.03, 0.015]) {
    const pal = (look(ts, w, high, 0.9, tints), ts.seen.get(w.key).pal[T.BIOME.SNOW * T.TONES + 3]);
    if (last !== null) {
      all.step = Math.max(all.step, last - lightOf(pal));
      all.rise = Math.max(all.rise, lightOf(pal) - last);
    }
    last = lightOf(pal);
  }
  for (const high of [0.03, 0.01, 0.004]) for (const sunUp of [0.95, 0.6]) {
    const cells = Array.from(look(ts, w, high, sunUp, tints));
    views += 1;
    all.most = Math.max(all.most, mean(cells));
    all.least = Math.min(all.least, mean(cells));
    for (const c of cells) all.cell = Math.max(all.cell, lightOf(c));
    // Its colour over the whole view: blue against red, and how far from grey.
    const [r, g, b] = [0, 8, 16].map((by) => cells.reduce((sum, c) => sum + ((c >>> by) & 255), 0) / cells.length);
    if (HU.hueOf(w).look === 'not') all.blue = Math.min(all.blue, (b - r) / 255);
    all.sat = Math.min(all.sat, (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b));
  }
  const pal = ts.seen.get(w.key).pal;
  for (const half of [0, T.BIOMES]) {
    const tone = (n) => lightOf(pal[(T.BIOME.SNOW + half) * T.TONES + n]);
    all.gap = Math.min(all.gap, tone(2) - tone(1));
  }
  for (const ground of [T.BIOME.ICE, T.BIOME.SEA_ICE]) {
    const own = state();
    for (const sunUp of [0.95, 0.6]) {
      const light = mean(Array.from(look(own, w, 0.01, sunUp, tints, ground)));
      all.ice = Math.max(all.ice, light);
      all.iceLeast = Math.min(all.iceLeast, light);
    }
    const iced = own.seen.get(w.key).pal;
    for (const half of [0, T.BIOMES]) for (const n of [2, 3, 4]) all.iceOver = Math.max(all.iceOver, lightOf(iced[(ground + half) * T.TONES + n]) - lightOf(iced[(T.BIOME.SNOW + half) * T.TONES + n]));
  }
  const back = Array.from(look(ts, w, 1.3, 0.9, tints)).filter((c) => c !== 0);
  all.back = Math.max(all.back, Math.abs(mean(back) - mean(orbit)));
  all.orbit = Math.min(all.orbit, mean(orbit));
  all.over = Math.min(all.over, mean(orbit) - last);
}
const n2 = (v) => v.toFixed(2);
claim('SOFT', views >= 40 && all.most < 0.8 && all.cell < 0.82 && all.least > 0.6, `${views} views of sunlit snow near the ground: ${n2(all.least)} to ${n2(all.most)} of white's light, its lightest cell ${n2(all.cell)}`);
claim('ICE', all.ice < 0.8 && all.iceLeast > 0.5 && all.iceOver < 0.005, `ice and frozen sea filling the view near the ground: ${n2(all.iceLeast)} to ${n2(all.ice)} of white's light, ${n2(-all.iceOver)} under the snow's own tones at the nearest`);
claim('COOL', all.blue > 0.03 && all.sat > 0.05, `bluer than red by ${n2(all.blue)} at the least, ${n2(all.sat)} from grey at the least (worlds: ${worlds.map((w) => HU.hueOf(w).look).join(', ')})`);
claim('SIDES', all.gap > 0.15, `a slope the sun reaches is ${n2(all.gap)} lighter than a shaded one at the least`);
claim('WHITE', all.orbit > 0.8 && all.over > 0.02, `from orbit ${n2(all.orbit)} of white's light at the least, ${n2(all.over)} over what it is close up`);
claim('EASE', all.rise < 0.003 && all.step > 0 && all.step < 0.04, `on the way down no step darker over ${all.step.toFixed(3)}, none lighter over ${all.rise.toFixed(3)}`);
claim('SHARED', all.back < 0.001, `back in orbit after being low: ${all.back.toFixed(4)} off`);
process.exit(failed === 0 ? 0 : 1);
