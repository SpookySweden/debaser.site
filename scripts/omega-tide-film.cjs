/**
 * GL8a TIDE LINE: a short film of the tide in motion (GALAXY-LIFE 20.9 "least sure of 1": do grains FLOW or FLICKER through a tail?).
 * BOTH WITH (two spirals of radius 2,200, mass 1, both turning with the pass), about 60 frames from just before the first pass to the
 * FOLD (the end of the last pass's stage), seen from above (x across, z down), each frame 14 radii across and centred on the pair's centre
 * of mass. The dots are REAL GRAINS of both discs (7,000 of each disc's 28,000, every fourth), each moved by `tideFated` (20.11: a grain is tied to fixed
 * stars, each drawn in a frame that turns with it only once it is thrown; `--real`: `tideReal` of 20.9, where stars pass through every grain) and not test stars; a pixel's brightness is how many grains fall on it (three shades an
 * ink, A gold, B blue); the two hearts are white dots; each frame is labelled with its stage and moment in a tiny dot font. Simulation
 * dots: no artwork. Writes a GIF with no browser, made with `gifenc` (a dependency already). What each frame is, is printed.
 * Run: node scripts/omega-tide-film.cjs [out.gif] [--real]      (default Temp/tide/tide-fated-film.gif, or tide-real-film.gif with --real)
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { GIFEncoder } = require('gifenc');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical');
const cache = new Map();
const load = (file) => {
  if (cache.has(file)) return cache.get(file);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod.exports);
  const req = (name) => (name.startsWith('.') ? load(path.resolve(path.dirname(file), name) + '.ts') : require(name));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
};
const T = load(path.join(DIR, 'tide.ts'));
const GR = load(path.join(DIR, 'grains.ts'));
// The reader: BY FATE (GALAXY-LIFE 20.11: `tideFated`, the default) or the place-that-stars-race-through of 20.9 (`--real`: `tideReal`).
const REAL = process.argv.includes('--real');
// GALAXY-LIFE 20.13: `--light` dims each grain by its cell's LIGHT ((area still / area now)^power, 0 under FATE.thin.least); `--power=N` sets the power (0.2).
const LIGHT = process.argv.includes('--light');
const powerArg = process.argv.find((a) => a.startsWith('--power='));
const named = process.argv.slice(2).filter((a) => !a.startsWith('--'))[0];
const out = named || path.join(ROOT, 'Temp', 'tide', REAL ? 'tide-real-film.gif' : 'tide-fated-film.gif');

const R = 2200;
const SW = T.swingPath({ a: { mass: 1, radius: R }, b: { mass: 1, radius: R }, sense: 1 });
const FOLD = SW.moments.fold;
const disc = (seed) => ({ mass: 1, radius: R, turn: 1, tilt: 0, bearing: 0, seed });
const tide = (() => { const it = T.makeTide(disc(5), disc(6), SW.path, SW.length, 1e9, [], FOLD, SW.mean); for (;;) { const r = it['next'](); if (r.done) return r.value; } })();
const GRAINS = [GR.makeGrains('spiral', 5, R, 10), GR.makeGrains('spiral', 6, R, 10)];
if (powerArg) T.FATE.thin.power = Number(powerArg.slice('--power='.length));
const fate = REAL ? null : T.fateOf(tide, { pass1: SW.moments.pass1, pass2: SW.moments.pass2, apo: SW.moments.apo });
const shiftOf = (f, d, rg, ag, out) => (REAL ? T.tideReal(tide, f, d, rg, ag, out) : T.tideFated(tide, fate, f, d, rg, ag, out));
// Grains SPLIT (GALAXY-LIFE 20.12): a grain whose four stars do not stay together takes ONE star whole; its share a disc is printed.
const splitShare = (() => {
  if (REAL) return null;
  const share = [0, 0];
  for (let d = 0; d < 2; d += 1) {
    let n = 0;
    let split = 0;
    for (let i = 0; i < GRAINS[d].n; i += 7) {
      n += 1;
      if (T.grainSplit(tide, fate, d, Math.hypot(GRAINS[d].x[i], GRAINS[d].z[i]), Math.atan2(GRAINS[d].z[i], GRAINS[d].x[i]))) split += 1;
    }
    share[d] = (100 * split) / n;
  }
  return share;
})();

const FRAMES = 60;
const SIDE = 480;
const SPAN = 14 * R;
const F0 = 0.1;
const EVERY = 4;
const INKS = [[[110, 82, 28], [190, 145, 50], [255, 215, 100]], [[28, 64, 112], [60, 120, 200], [140, 190, 255]]];
const BG = [10, 9, 18];
const LABEL = [200, 200, 210];
const HEART = [255, 255, 255];
const FAINT = [[60, 46, 16], [16, 36, 64]];
const palette = [BG, ...INKS[0], ...INKS[1], LABEL, HEART, ...FAINT];
const stage = (f) => (f >= FOLD - 1e-9 ? 'FOLD' : f < 100 / 480 ? 'APPROACH' : f < 140 / 480 ? 'FIRST PASS' : f < 240 / 480 ? 'TIME APART' : 'SECOND PASS');
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101111111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010100100', 8: '111101111101111', 9: '111101111001110',
  '.': '000000000000010', '%': '101001010100101', '-': '000000111000000',
};
const gif = GIFEncoder();
const o = [0, 0, 0];
const p6 = new Float64Array(6);
const lines = [];
for (let n = 0; n < FRAMES; n += 1) {
  const f = F0 + ((FOLD - F0) * n) / (FRAMES - 1);
  SW.path(f, p6);
  const counts = [new Float32Array(SIDE * SIDE), new Float32Array(SIDE * SIDE)];
  const to = (wx, wz) => [Math.round((wx / SPAN + 0.5) * SIDE), Math.round((wz / SPAN + 0.5) * SIDE)];
  let beyond = 0;
  let total = 0;
  const tailLights = [];
  for (let d = 0; d < 2; d += 1) {
    const g = GRAINS[d];
    for (let i = 0; i < g.n; i += EVERY) {
      const gx = g.x[i];
      const gz = g.z[i];
      o[3] = 1;
      shiftOf(f, d, Math.hypot(gx, gz), Math.atan2(gz, gx), o);
      const light = LIGHT && !REAL ? o[3] : 1;
      if (!REAL && Math.hypot(gx + o[0], gz + o[2]) > 2 * R) { tailLights.push(o[3]); }
      const x = gx + o[0];
      const z = gz + o[2];
      total += 1;
      if (d === 0 && Math.hypot(x, o[1], z) > 2 * R) beyond += 1;
      const [a, b] = to((d === 0 ? p6[0] : p6[3]) + x, (d === 0 ? p6[2] : p6[5]) + z);
      if (a >= 0 && a < SIDE && b >= 0 && b < SIDE && counts[d][b * SIDE + a] < 255) counts[d][b * SIDE + a] += light;
    }
  }
  const index = new Uint8Array(SIDE * SIDE);
  for (let k = 0; k < SIDE * SIDE; k += 1) {
    const a = counts[0][k];
    const b = counts[1][k];
    if (a < 0.25 && b < 0.25) continue; // under a quarter of a grain's light: nothing shows
    const shade = (c) => (c >= 6 ? 2 : c >= 3 ? 1 : c >= 1 ? 0 : -1); // -1: FAINT (a dimmed grain: light under 1 grain's worth)
    if (a >= b) index[k] = shade(a) < 0 ? 9 : 1 + shade(a);
    else index[k] = shade(b) < 0 ? 10 : 4 + shade(b);
  }
  for (const [hx, hz] of [[p6[0], p6[2]], [p6[3], p6[5]]]) {
    const [a, b] = to(hx, hz);
    for (let dx = -1; dx <= 1; dx += 1) for (let dy = -1; dy <= 1; dy += 1) if (a + dx >= 0 && a + dx < SIDE && b + dy >= 0 && b + dy < SIDE) index[(b + dy) * SIDE + a + dx] = 8;
  }
  const label = `${stage(f)} ${f.toFixed(3)}`;
  let x = 6;
  for (const ch of label) {
    const glyph = FONT[ch];
    if (glyph) for (let r = 0; r < 5; r += 1) for (let q = 0; q < 3; q += 1) if (glyph[r * 3 + q] === '1') for (let a = 0; a < 2; a += 1) for (let b = 0; b < 2; b += 1) index[(6 + r * 2 + b) * SIDE + x + q * 2 + a] = 7;
    x += 8;
  }
  gif.writeFrame(index, SIDE, SIDE, { palette, delay: 90, repeat: 0 });
  tailLights.sort((x, y) => x - y);
  const tailNote = REAL || tailLights.length === 0 ? '' : `; tail grains (past 2 R of their heart, ${tailLights.length}): median light ${tailLights[tailLights.length >> 1].toFixed(2)}, ${(100 * tailLights.filter((v) => v === 0).length / tailLights.length).toFixed(0)}% not drawn`;
  lines.push(`frame ${n + 1}: ${stage(f)}, moment ${f.toFixed(4)}, hearts ${(Math.hypot(p6[3] - p6[0], p6[5] - p6[2]) / R).toFixed(2)} R apart, ${((100 * beyond) / (total / 2)).toFixed(1)}% of A's grains beyond 2 R of its heart${tailNote}`);
}
gif.finish();
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.from(gif.bytes()));
console.log(`the film: ${FRAMES} frames from moment ${F0} to the fold ${FOLD.toFixed(4)}, each ${SIDE} px and 14 radii across, ${GRAINS[0].n / EVERY} grains a disc moved by ${REAL ? 'tideReal' : 'tideFated'} (every ${EVERY}th), 90 ms a frame, the hearts white`);
for (const l of lines.filter((_, i) => i % 6 === 0 || i === lines.length - 1)) console.log(l);
if (splitShare) console.log(`grains SPLIT (their four stars do not stay together: each takes one star whole): host ${splitShare[0].toFixed(1)}%, visitor ${splitShare[1].toFixed(1)}% of the grains`);
console.log(`wrote ${out} (${(fs.statSync(out).size / 1024).toFixed(0)} kB)`);
