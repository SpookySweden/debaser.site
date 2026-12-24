/*
 * THE DARK BETWEEN GALAXIES: OMEGA in plain node, for the check, the films and the timing: the engine compiled once (`build`), opened as often as wanted, each
 * with its own switches (`open`), and one visitor before it (`stage`): his clock, his pointer, his colours. Nothing outside this folder but the site's own code.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { execFileSync } = require('node:child_process');
const Module = require('node:module');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, 'out');

/** `root`'s engine compiled to `out`. (A tree of main's without node_modules borrows this one's.) */
function build(root = ROOT, out = OUT) {
  fs.rmSync(out, { recursive: true, force: true });
  const at = (f) => path.join(root, 'app', 'lib', 'backdrops', f);
  execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), ...['cyclical/dive.ts', 'cyclical/survey.ts', 'cyclical/readout.ts', 'cyclical/def.ts', 'theme.ts', 'knobs.ts', 'engine.ts'].map(at),
    '--outDir', out, '--rootDir', path.join(root, 'app'), '--module', 'commonjs', '--target', 'es2022', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node', '--typeRoots', path.join(ROOT, 'node_modules', '@types')], { cwd: root, stdio: 'inherit' });
}
/** The commit's app/lib taken out of git to `to` (and node_modules never needed: only the site's own files are compiled). */
function treeOf(commit, to) {
  fs.rmSync(to, { recursive: true, force: true });
  fs.mkdirSync(to, { recursive: true });
  const tar = path.join(to, 'tree.tar');
  execFileSync('git', ['archive', '-o', tar, commit, 'app/lib', 'app/theme'], { cwd: ROOT });
  execFileSync('tar', ['-xf', tar, '-C', to]);
  fs.rmSync(tar);
}

/** The engine anew, its modules its own. `rolls`: undefined, the switch off; else on, with so many more (`Infinity`: all). `plant`: [file, from, to] put in as it is read. */
function open({ out = OUT, rolls, plant = null } = {}) {
  const mine = path.resolve(out) + path.sep;
  for (const key of Object.keys(require.cache)) if (key.startsWith(mine)) delete require.cache[key];
  const own = Module._extensions['.js'];
  if (plant !== null) Module._extensions['.js'] = (module, file) => {
    if (!file.endsWith(path.join('backdrops', ...plant[0].split('/')))) return own(module, file);
    const text = fs.readFileSync(file, 'utf8');
    if (text.split(plant[1]).length !== 2) throw new Error(`the planted fault's line is not there once: ${plant[1]}`);
    return module._compile(text.replace(plant[1], () => plant[2]), file);
  };
  try {
    const at = (f) => require(path.join(out, 'lib', 'backdrops', f));
    const M = { S: at('cyclical/sim.js'), O: at('cyclical/dive.js'), C: at('cyclical/cycle.js'), E: at('engine.js'), K: at('knobs.js'), T: at('theme.js'), R: at('cyclical/readout.js'), DEF: at('cyclical/def.js').CYCLICAL_DEF, W: at('cyclical/width-words.js'), L: at('cyclical/lift.js'), A: at('cyclical/map-marks.js'), P: at('starfieldplus/sim.js'), at };
    M.S.AUTO.on = false;
    M.B = fs.existsSync(path.join(out, 'lib/backdrops/cyclical/dark-between.js')) ? at('cyclical/dark-between.js').BETWEEN : null;
    if (M.B !== null) Object.assign(M.B, { on: rolls !== undefined, rolls: rolls ?? Infinity });
    else if (rolls !== undefined) throw new Error('that tree has no dark between');
    M.clock = 0;
    M.S.CYCLICAL_CLOCK.now = () => M.clock;
    return M;
  } finally {
    Module._extensions['.js'] = own;
  }
}

/** The site's dyes from its own tokens, in a theme: the browser's `themePalette` and `themeGround`. */
function look(M, theme) {
  const css = fs.readFileSync(path.join(ROOT, 'app', 'theme', 'tokens.css'), 'utf8');
  const base = Object.fromEntries(M.E.DYES.map((name) => [name, M.E.pixelFromHex(new RegExp(`--dye-${name}:\\s*(#[0-9a-fA-F]{3,6})`).exec(css)[1])]));
  return { palette: M.T.themePalette(theme, 'cyclical', base, true), ground: M.T.themeGround(theme, true) };
}
/** What a visitor has who chose nothing, and a near-black one. */
const LOOKS = { brown: 'tigerbread-crumb', black: 'editorial' };

/** One visitor: the hour and its share, the screen in cells, a theme. A frame is a sixtieth of a second. */
function stage(M, { hour = 412, f = 0.42, w = 480, h = 270, theme = LOOKS.brown, over = {}, still = false } = {}) {
  M.clock = M.C.CYCLE_EPOCH + (hour + f) * 3_600_000;
  const { palette, ground } = look(M, theme);
  const v = M.K.parseValues(M.DEF, { cell: 4, detail: 'high', ...over });
  const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground, ...(still ? { still: true } : {}) };
  const px = new Uint32Array(w * h);
  const { omegaEngine: G } = M.O;
  const state = G.init(env, v);
  const at = {
    M, state, env, v, px, palette, ground, cos: state.cosmos,
    step: (n = 1) => { for (let k = 0; k < n; k += 1) { M.clock += 1000 / 60; G.step(state, v, env); } },
    draw: () => { G.render(state, v, px, palette, env); if (ground !== 0) for (let i = 0; i < px.length; i += 1) if (px[i] === 0) px[i] = ground; return px; },
    act: (a) => G.action(state, a, v, env),
    point: (x, y, down = false) => { env.pointer = { x, y, down }; },
    /** The view's width in light-years, by the corner's own words on the web, by the camera in a galaxy. */
    width: () => {
      if (state.rung !== 'galaxy') {
        const cam = state.cosmos.root.cam;
        return (M.S.UNIVERSE_LY * Math.min(1, w / h / 2) * M.W.trueShare(state.cosmos.rails.f)) / (cam.z * Math.exp(-state.cosmos.root.lag));
      }
      const g = state.galaxy;
      const c = M.P.galaxyCameraOf(g);
      const visit = g.visit;
      const at2 = visit === null || visit.spot !== undefined ? (visit?.spot ?? { x: 0, y: 0, z: 0 }) : g.systems[visit.system];
      return ((w * Math.hypot(c.x - at2.x, c.y - at2.y, c.z - at2.z)) / c.focal) * 23;
    },
    corner: () => { const m = [...M.S.cyclicalMeters(state.cosmos)].find((r) => r.id === 'view-ly'); return m === undefined ? '' : M.W.viewWidthLine(state.cosmos.rails.f, m.value); },
  };
  at.step(2);
  return at;
}
/** The galaxies of a kind still there and alight, the nearest the middle of the map first. */
function dotsOf(at, kind, many = 5) {
  const { M, cos } = at;
  const traits = M.S.traitsOf(cos.cycle);
  const { rails } = cos;
  const out = [];
  for (let i = 0; i < cos.cycle.matter.n; i += 1) if (rails.matterIn[i] !== 1 && (traits[i] & 3) === kind && cos.cycle.ignite[i] < rails.t - 0.03 && cos.cycle.swallow[i] > rails.t + 0.05) out.push([Math.hypot(rails.matterX[i] - 1, rails.matterY[i] - 0.5), i]);
  return out.sort((a, b) => a[0] - b[0]).slice(0, many).map((d) => d[1]);
}
/** The map put over dot `i`, `z` near, the dot on the cell (x, y); the pointer on it. */
function over(at, i, z, x = at.env.w / 2, y = at.env.h / 2) {
  const { M, cos, env } = at;
  const cam = M.S.camForDot(cos, i, z, x, y, env);
  cos.root.cam = { ...cam };
  cos.root.camTo = { ...cam };
  cos.root.aim = null;
  at.point(x, y);
}

function png(file, px, w, h, cell = 2) {
  const [W, H] = [w * cell, h * cell];
  const rows = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const c = px[Math.floor(y / cell) * w + Math.floor(x / cell)];
    const i = y * (W * 3 + 1) + 1 + x * 3;
    rows[i] = c & 255; rows[i + 1] = (c >>> 8) & 255; rows[i + 2] = (c >>> 16) & 255;
  }
  const chunk = (type, data) => {
    const b = Buffer.concat([Buffer.from(type), data]);
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(b));
    return Buffer.concat([len, b, crc]);
  };
  const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]));
}
module.exports = { build, treeOf, open, look, stage, dotsOf, over, png, LOOKS, ROOT, OUT };
