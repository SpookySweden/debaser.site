/**
 * THE BENCH OF WHAT THEY LEAVE: one sun of one galaxy as the site's own renderer draws it, with the history's swarm round it, tended and left. Two stills (PNG).
 *   node Temp/works/bench.cjs <outDir>
 * The work's row is typed in from the history of seed 16838 (built in year 56,000, left in year 141,600, it takes 0.45 of the light) until the history is on main.
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..', '..');
const OUT = process.argv[2] ?? path.join(__dirname, 'shots');
require.extensions['.ts'] = (module, file) => {
  const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } });
  module._compile(out.outputText, file);
};
const load = (file) => require(path.join(ROOT, 'app/lib', file));
const ST = load('backdrops/starfieldplus/sim.ts');
const DEF = load('backdrops/starfieldplus/def.ts');
const E = load('backdrops/engine.ts');
const K = load('backdrops/knobs.ts');
const STRUCTURE = load('backdrops/cyclical/structure.ts');
const WORKS = load('life/works/works.ts');
const SWARM = load('life/works/swarm.ts');

const SEED = 16838;
const NAME = 'Mir Quosa';
const [W, H] = [600, 323];
const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8');
const palette = Object.fromEntries(E.DYES.map((name) => [name, E.pixelFromHex(css.match(new RegExp(`--dye-${name}:\\s*(#[0-9a-fA-F]{3,6})`))?.[1] ?? '#ffffff')]));

const built = STRUCTURE.buildGalaxy(SEED, { kind: 'spiral', heart: null });
const sun = built.systems.findIndex((s) => s.name.toLowerCase() === NAME.toLowerCase());
if (sun < 0) throw new Error(`no sun called ${NAME}; some are ${built.systems.slice(0, 12).map((s) => s.name).join(', ')}`);
const work = { kind: 'swarm', sun, people: 0, from: 56_000, dark: 141_600, dims: 0.45 };

const values = K.parseValues(DEF.STARFIELD_PLUS_DEF, {});
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const state = ST.newStars(W, H, { systems: built.systems, holes: built.holes, span: built.span, atlas: null });
const pixels = new Uint32Array(W * H);
const engine = ST.starfieldplusEngine;
engine.step(state, values, env, 1 / 60);
ST.goTo(state, sun, values, -1);
for (let n = 0; n < 900 && state.visit.arrive < 1; n += 1) engine.step(state, values, env, 1 / 60);
for (let n = 0; n < 40; n += 1) engine.step(state, values, env, 1 / 60);
engine.render(state, values, pixels, palette, env);
/** Rolled in with the wheel, as a hand would, until the sun is this wide (cells). */
const WANT = 26;
let notches = 0;
for (; notches < 200 && !(state.sunR >= WANT) && state.visit !== null; notches += 1) {
  engine.action(state, 'wheel-in', values, env);
  for (let n = 0; n < 8; n += 1) engine.step(state, values, env, 1 / 60);
  engine.render(state, values, pixels, palette, env);
}
for (let n = 0; n < 90; n += 1) engine.step(state, values, env, 1 / 60);
engine.render(state, values, pixels, palette, env);
console.log(`rolled ${notches} notches, visit ${state.visit === null ? 'left' : `${state.visit.system} zoom ${state.visit.zoom}`}`);
const [x, y, r] = [state.lastX[sun], state.lastY[sun], state.sunR];
if (![x, y, r].every(Number.isFinite)) throw new Error(`the sun is not on the picture: ${x} ${y} ${r}`);

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
/** The picture, each cell `zoom` dots wide, as a PNG. */
function png(cells, zoom) {
  const [width, height] = [W * zoom, H * zoom];
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let j = 0; j < height; j += 1)
    for (let i = 0; i < width; i += 1) raw.writeUInt32LE((cells[Math.floor(j / zoom) * W + Math.floor(i / zoom)] | 0xff000000) >>> 0, j * (width * 4 + 1) + 1 + i * 4);
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head[8] = 8;
  head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

fs.mkdirSync(OUT, { recursive: true });
// The mirrors take the colour of the light that falls on them: the sun's own, as the picture has it.
const ink = pixels[Math.round(y) * W + Math.round(x)];
for (const [name, year] of [['lit', 100_000], ['dark', 250_000]]) {
  const cells = pixels.slice();
  SWARM.drawSwarm(cells, W, H, { x, y, r, dims: work.dims, tended: WORKS.tended(work, year), drift: WORKS.drifted(work, year), clock: 12, seed: sun, light: ink, black: palette.black });
  fs.writeFileSync(path.join(OUT, `mir-quosa-${name}.png`), png(cells, 2));
  console.log(`${name}: ${NAME} (sun ${sun} of galaxy ${SEED}), year ${year}, sun at ${x.toFixed(0)},${y.toFixed(0)} radius ${r.toFixed(1)} cells of ${W}x${H}, light through ${WORKS.through([work], sun, year)}`);
}
fs.writeFileSync(path.join(OUT, 'mir-quosa-before.png'), png(pixels, 2));
// When this is, in the hour: the history begins 450 million years after the opening.
const COSMOLOGY = load('backdrops/cyclical/cosmology.ts');
for (const year of [100_000, 250_000]) console.log(`year ${year} of the history = ${(450e6 + year) / 1e6} million years after the opening = minute ${(COSMOLOGY.fOfYears(450e6 + year) * 60).toFixed(2)} of the hour`);
