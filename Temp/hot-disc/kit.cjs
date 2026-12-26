/*
 * HOT DISC's kit: OMEGA's real code in Node, no browser, in a galaxy with a great hole, on a theme's own page.
 * `load(grandText)`: the code with that text in place of `starfieldplus/grand.ts` (none: as it stands). `BEFORE`: grand.ts as the
 * live site had it on 24 December 2026. The clock ticks alike every time and the dice are seeded, so two loads draw the same.
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const ROOT = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const BEFORE = read(path.join(__dirname, 'grand-before.ts.txt'));
const made = new Map();
/** One line of a text broken on purpose; the line has to be there, once. */
const plant = (text, from, to) => { if (text.split(from).length !== 2) throw new Error('plant: not there once: ' + from); return text.replace(from, () => to); };

function load(grandText) {
  // (An older `grand.ts` has no dark lanes: the files round it still ask for their ink.)
  if (grandText && !grandText.includes('export const LANE_INK')) grandText += '\nexport const LANE_INK = { is: 0 };\n';
  // (Nor its matter in pieces, which the page's warm-up asks for: worked out at once, as it was.)
  if (grandText && !grandText.includes('export function* matterSteps')) grandText += '\nexport function* matterSteps() {}\n';
  const lib = path.join(ROOT, 'app', 'lib');
  const grandFile = path.join(lib, 'backdrops', 'starfieldplus', 'grand.ts');
  const clock = { t: 1000, dice: 7, real: false };
  const performance = { now: () => (clock.real ? globalThis.performance.now() : (clock.t += 0.001)), mark() {}, measure() {} };
  const NOW = Date.UTC(2026, 11, 24, 7);
  class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(NOW + clock.t); } static now() { return NOW + clock.t; } }
  const FakeMath = Object.create(Math, Object.fromEntries(Object.getOwnPropertyNames(Math).map((k) => [k, { value: Math[k], writable: true }])));
  FakeMath.random = () => ((clock.dice = (Math.imul(clock.dice, 1664525) + 1013904223) >>> 0) / 4294967296);
  const cache = new Map();
  const get = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    const text = file === grandFile && grandText ? grandText : read(file);
    if (!made.has(text)) made.set(text, ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText);
    const mod = { exports: {} };
    cache.set(file, mod);
    const req = (spec) => { if (!spec.startsWith('.')) return require(spec); const base = path.resolve(path.dirname(file), spec); for (const f of [base + '.ts', base + '.tsx', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return get(f); throw new Error(`cannot resolve ${spec} from ${file}`); };
    new Function('module', 'exports', 'require', 'performance', 'Date', 'Math', `${made.get(text)}\n//# sourceURL=${file.replace(/\\/g, '/')}`)(mod, mod.exports, req, performance, FakeDate, FakeMath);
    return mod.exports;
  };
  const L = (rel) => get(path.join(lib, 'backdrops', ...rel.split('/')));
  L.clock = clock;
  return L;
}

/** The pages looked at: the one a visitor has who has chosen nothing (brown), a near-black one, a light theme's. */
const PAGES = { brown: 'tigerbread-crumb', black: 'signal', light: 'marmalade-pistachio' };
/** Three great holes of cycle 463 at share 0.4. The giant: seed 3236011039, HEART 16.8 MILLION SUNS. */
const CYCLE = 463, SHARE = 0.4;

/** OMEGA standing in the galaxy of `dot`, `w` by `h` cells. */
function into(L, { dot, page = 'brown', w = 480, h = 270, detail = 'high' }) {
  const [E, K, C, S, O, T] = ['engine.ts', 'knobs.ts', 'cyclical/cycle.ts', 'cyclical/sim.ts', 'cyclical/dive.ts', 'theme.ts'].map(L);
  const { DYES } = L('../ui/themes.ts');
  const def = L('cyclical/def.ts').CYCLICAL_DEF;
  S.AUTO.on = false;
  const v = K.parseValues(def, { detail, minutes: 60, music: 0 });
  const from = L.clock.t;
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + (CYCLE + SHARE) * 3_600_000 + (L.clock.t - from);
  const base = Object.fromEntries(E.DYES.map((name) => [name, E.pixelFromHex(DYES[name.replace(/-(\w)/g, (_, c) => c.toUpperCase())])]));
  const p = { v, w, h, px: new Uint32Array(w * h), L, S, O };
  p.env = { w, h, pointer: null, solids: [], random: () => ((L.clock.dice = (Math.imul(L.clock.dice, 1664525) + 1013904223) >>> 0) / 4294967296), ground: 0 };
  p.page = (name) => { const theme = PAGES[name] ?? name; p.env.ground = T.themeGround(theme, true); p.palette = T.themePalette(theme, 'cyclical', base, true); };
  p.page(page);
  p.state = O.omegaEngine.init(p.env, v);
  p.act = (a) => O.omegaEngine.action(p.state, a, v, p.env);
  p.skip = (n) => { for (let k = 0; k < n; k += 1) { L.clock.t += 16; O.omegaEngine.step(p.state, v, p.env); } };
  p.draw = () => { O.omegaEngine.render(p.state, v, p.px, p.palette, p.env); return p.px; };
  /** As the page shows it: the empty cells in the theme's ground. */
  p.shown = () => p.px.map((c) => (c === 0 ? p.env.ground : c));
  p.skip(1);
  p.draw();
  if (dot === undefined) return p;
  S.centreOnDot(p.state.cosmos, dot, S.ZOOM.most);
  p.act('wheel-in');
  for (let k = 0; k < 600 && p.state.rung !== 'galaxy'; k += 1) p.skip(1);
  if (p.state.rung !== 'galaxy') throw new Error('never reached the galaxy of dot ' + dot);
  p.sky = p.state.galaxy;
  p.gv = () => O.galaxyValues(p.state, v);
  p.SP = L('starfieldplus/sim.ts');
  p.grand = L('starfieldplus/grand.ts');
  return p;
}
/** To its great hole; there, `zoom` of the arrival. */
function toHeart(p) {
  p.act(p.L('cyclical/structure.ts').TO_HEART);
  if (p.sky.visit?.heart === undefined) p.SP.goToHeart(p.sky, 0, p.gv());
  p.skip(700);
}
function stand(p, zoom, yaw, pitch) {
  Object.assign(p.sky.visit, { zoom, shown: zoom });
  if (yaw !== undefined) p.sky.visit.yaw = yaw;
  if (pitch !== undefined) p.sky.visit.pitch = pitch;
  p.skip(2);
  Object.assign(p.sky.visit, { zoom, shown: zoom });
  return p.draw();
}
const rgbOf = (px) => { const out = Buffer.alloc(px.length * 3); for (let i = 0; i < px.length; i += 1) { out[i * 3] = px[i] & 255; out[i * 3 + 1] = (px[i] >>> 8) & 255; out[i * 3 + 2] = (px[i] >>> 16) & 255; } return out; };
/** Pictures side by side, each cell `size` pixels. */
async function save(file, pictures, w, h, size = 4) {
  const sharp = require('sharp');
  const parts = await Promise.all(pictures.map((px) => sharp(rgbOf(px), { raw: { width: w, height: h, channels: 3 } }).resize(w * size, h * size, { kernel: 'nearest' }).png().toBuffer()));
  const gap = pictures.length > 1 ? 12 : 0;
  await sharp({ create: { width: pictures.length * (w * size + gap) - gap, height: h * size, channels: 3, background: '#ffffff' } }).composite(parts.map((input, k) => ({ input, left: k * (w * size + gap), top: 0 }))).png({ compressionLevel: 9, palette: false }).toFile(file);
}
module.exports = { ROOT, BEFORE, PAGES, load, plant, into, toHeart, stand, save, rgbOf, read };
