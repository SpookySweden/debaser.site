/*
 * THE-VIEW's own tools: OMEGA's engine run in plain node from this worktree's TypeScript (no build, no browser), the site's dyes
 * from tokens.css, a PNG writer, and big words in the site's cell letters for the clips.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { setWatch } = require('./watch.cjs');

const REPO = path.join(__dirname, '..', '..');
/** (This worktree has no packages of its own: TypeScript is read from the main checkout's, on SERVER only.) */
const ts = require(require.resolve('typescript', { paths: [REPO, path.join(REPO, '..', '..', '..')] }));
const cache = new Map();
function resolveTs(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const f of [base + '.ts', base + '.tsx', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
/** `edit`: a planted fault, `(file, source) => source` (a check proving itself). */
let edit = null;
/** Files taken from another lane's branch for a clip, by where they would stand. */
const borrowed = new Map();
/** (Before `engine()`: what it then loads there is this.) */
function borrow(name, text) {
  borrowed.set(path.join(REPO, 'app', 'lib', 'backdrops', name), text);
}
function loadTs(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let source = (borrowed.get(file) ?? fs.readFileSync(file, 'utf8')).replace(/\r\n/g, '\n');
  if (edit !== null) source = edit(file, source);
  const js = ts.transpileModule(source, { /* (By its own name: without it a plain file is read as one with markup in it, and `<T>(` was taken for a tag.) */ fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (spec) => (spec.startsWith('.') ? loadTs(resolveTs(file, spec)) : require(spec)));
  return mod.exports;
}
const lib = (name) => loadTs(path.join(REPO, 'app', 'lib', 'backdrops', name));

/** The engine and what a run of it needs, its clocks in hand: `clock.now` is the moment (ms), and work is timed by a fixed tick. */
function engine(planted = null, { watch = null } = {}) {
  cache.clear();
  edit = planted;
  const S = lib('cyclical/sim.ts');
  const O = lib('cyclical/dive.ts');
  const V = lib('cyclical/survey.ts');
  const C = lib('cyclical/cycle.ts');
  const K = lib('knobs.ts');
  const E = lib('engine.ts');
  const D = lib('cyclical/darkmatter.ts');
  const { CYCLICAL_DEF } = lib('cyclical/def.ts');
  const { spreadAt } = lib('cyclical/cosmology.ts');
  S.AUTO.on = false;
  const clock = { now: C.CYCLE_EPOCH, tick: 0 };
  S.CYCLICAL_CLOCK.now = () => clock.now;
  // (Its stopwatch: a pretend one for pictures, the machine's own for a bench that times: `watch.cjs`.)
  const stopwatch = setWatch(lib, clock, watch, module.parent?.filename);
  const css = fs.readFileSync(path.join(REPO, 'app', 'theme', 'tokens.css'), 'utf8');
  const palette = Object.fromEntries(E.DYES.map((name) => [name, E.pixelFromHex(new RegExp(`--dye-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css)[1])]));
  const values = (over = {}) => K.parseValues(CYCLICAL_DEF, { ...CYCLICAL_DEF.defaults, detail: 'high', minutes: 10, ...over });
  /** The moment at share `f` of cycle `n` (`minutes` long). */
  const moment = (n, f, minutes = 10) => C.CYCLE_EPOCH + (n + f) * minutes * 60_000;
  return { S, O, V, C, E, D, clock, palette, values, moment, spreadAt, lib, watch: stopwatch };
}

/** A small random source with a seed, so a run is the same each time. */
const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  let c = 0xffffffff;
  for (const b of body) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE((c ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}
/** Cells (0xAABBGGRR; 0 shows `ground`) as a PNG, each cell `by` dots. */
function png(file, pixels, w, h, by = 1, ground = 0) {
  const raw = Buffer.alloc((w * by * 3 + 1) * h * by);
  let at = 0;
  for (let y = 0; y < h * by; y += 1) {
    raw[at++] = 0;
    for (let x = 0; x < w * by; x += 1) {
      const p = pixels[Math.floor(y / by) * w + Math.floor(x / by)] || ground;
      raw[at++] = p & 255;
      raw[at++] = (p >>> 8) & 255;
      raw[at++] = (p >>> 16) & 255;
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w * by, 0);
  head.writeUInt32BE(h * by, 4);
  head.set([8, 2, 0, 0, 0], 8);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
}

/** The engine's files and no engine: only what is asked for is read and translated (a check of a law takes seconds so). */
function light(planted = null) {
  cache.clear();
  edit = planted;
  return { lib };
}
module.exports = { REPO, borrow, engine, lib, light, png, random };
