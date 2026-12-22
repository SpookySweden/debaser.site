/*
 * SECOND SUNS: an ordinary galaxy of OMEGA's, in plain node, with a second sun in it, for the check, the films and the pictures:
 * the engine compiled once to Temp/second-suns-out (`build`), a galaxy gone into on the web by its own dot, the shared clock ours.
 */
'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'Temp', 'second-suns-out');
const CYCLE_MS = 60 * 60_000;

function build(out = OUT) {
  fs.rmSync(out, { recursive: true, force: true });
  execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/engine.ts',
    '--outDir', out, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node'], { cwd: ROOT, stdio: 'inherit' });
}

function open(out = OUT) {
  const at = (f) => require(path.join(out, 'backdrops', f));
  const M = { S: at('cyclical/sim.js'), C: at('cyclical/cycle.js'), D: at('cyclical/dive.js'), G: at('cyclical/galaxies.js'), F: at('cyclical/fated.js'), L: at('cyclical/fated-live.js'), H: at('cyclical/fated-hookup.js'), W: at('cyclical/wander-play.js'), SP: at('starfieldplus/sim.js'), LI: at('starfieldplus/draw-lists.js'), U: at('starfieldplus/universe.js'), K: at('knobs.js'), E: at('engine.js'), DEF: at('cyclical/def.js').CYCLICAL_DEF };
  M.clock = 0;
  M.S.CYCLICAL_CLOCK.now = () => M.clock;
  let perf = 0;
  M.S.CYCLICAL_CLOCK.perf = () => (perf += 0.25);
  at('starfieldplus/grand.js').CARE.now = () => (perf += 0.25);
  /** The clock at share `s` of cycle `n`. */
  M.at = (n, s) => { M.clock = M.C.CYCLE_EPOCH + (n + s) * CYCLE_MS; };
  M.env = (w, h) => ({ w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 });
  /** Into the galaxy of dot `dot` at cycle `n`, share `s`; null when it cannot be gone into. */
  M.into = (n, s, dot, w = 228, h = 128, over = {}) => {
    M.at(n, s);
    const env = M.env(w, h);
    const v = M.K.parseValues(M.DEF, { ...M.DEF.defaults, twinkle: 0, crowd: 0, ...over });
    const state = M.D.omegaEngine.init(env, v);
    M.D.omegaEngine.step(state, v, env);
    if (dot >= state.cosmos.cycle.matter.n || state.cosmos.rails.matterIn[dot] === 1) return null;
    M.D.dive(state, dot, v, env);
    for (let k = 0; k < 900 && state.rung !== 'galaxy'; k += 1) M.D.omegaEngine.step(state, v, env);
    M.D.omegaEngine.step(state, v, env);
    return state.rung === 'galaxy' && M.H.FATED_OF.get(state.galaxy) !== undefined ? { state, env, v, live: M.H.FATED_OF.get(state.galaxy), galaxy: state.galaxy } : null;
  };
  /** Every dot of cycle `n` that is an ordinary galaxy still there at share `s`, with its seed. */
  M.dots = (n, s) => {
    M.at(n, s);
    const env = M.env(228, 128);
    const v = M.K.parseValues(M.DEF, { ...M.DEF.defaults, twinkle: 0, crowd: 0 });
    const state = M.D.omegaEngine.init(env, v);
    M.D.omegaEngine.step(state, v, env);
    const { matter } = state.cosmos.cycle;
    return Array.from({ length: matter.n }, (_, i) => i).filter((i) => state.cosmos.rails.matterIn[i] !== 1).map((i) => ({ dot: i, seed: M.G.galaxySeed(state.cosmos.u, state.cosmos.n, matter, i) })).filter((d) => d.seed !== M.G.HOME_SEED);
  };
  return M;
}

/** The house inks on the page's black (`app/theme/tokens.css`), as the engine's palette. */
function inks(E) {
  const css = fs.readFileSync(path.join(ROOT, ...'app/theme/tokens.css'.split('/')), 'utf8');
  return Object.fromEntries(E.DYES.map((name) => {
    const m = new RegExp(`--dye-${name}:\\s*#([0-9a-fA-F]{6})`).exec(css);
    const [r, g, b] = m === null ? [255, 255, 255] : [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
    return [name, E.pixel(r, g, b)];
  }));
}

/** A picture (cells) as raw RGB, each cell `cell` pixels wide. */
function rgb(pixels, w, h, cell) {
  const out = Buffer.alloc(w * h * cell * cell * 3);
  for (let y = 0; y < h * cell; y += 1) for (let x = 0; x < w * cell; x += 1) {
    const c = pixels[Math.floor(y / cell) * w + Math.floor(x / cell)];
    const i = (y * w * cell + x) * 3;
    out[i] = c & 255; out[i + 1] = (c >>> 8) & 255; out[i + 2] = (c >>> 16) & 255;
  }
  return out;
}
function png(file, buf, w, h) {
  const rows = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y += 1) buf.copy(rows, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const chunk = (type, data) => {
    const b = Buffer.concat([Buffer.from(type), data]);
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(b));
    return Buffer.concat([len, b, crc]);
  };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]));
}
module.exports = { build, open, inks, rgb, png, ROOT, OUT, CYCLE_MS };
