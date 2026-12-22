/**
 * DARK WEB's test pictures (2026-12-22): the real engine, in node, no browser, at Luke's own screen: 600 x 323 cells (2400 x
 * 1290 at 0.8, a cell 4 across), CYCLE 10, DETAIL HIGH. `sky` runs one universe; `sheet` lays frames side by side with a line over each.
 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = process.env.DARKWEB_ROOT ? path.resolve(process.env.DARKWEB_ROOT) : path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, process.env.DARKWEB_OUT || 'out');
const ts = require('typescript');
const sharp = require('sharp');
const PICS = path.join(__dirname, 'pics');
fs.mkdirSync(PICS, { recursive: true });
const base = path.join(ROOT, 'app', 'lib', 'backdrops');
const done = new Set();
if (!process.env.MADE) (function go(file) {
  if (done.has(file)) return;
  done.add(file);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: 'commonjs', target: 'es2020', esModuleInterop: true } }).outputText;
  const to = path.join(OUT, path.relative(base, file)).replace(/\.ts$/, '.js');
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, js);
  for (const m of js.matchAll(/require\("(\.[^"]+)"\)/g)) go(`${path.resolve(path.dirname(file), m[1])}.ts`);
})(path.join(base, 'cyclical', 'sim.ts'));
const load = (name) => require(path.join(OUT, name));
const [S, C, R, E, D] = [load('cyclical/sim.js'), load('cyclical/cycle.js'), load('cyclical/rails.js'), load('engine.js'), load('cyclical/darkmatter.js')];
S.AUTO.on = false;
D.OPENING.late = Infinity;
const css = fs.readFileSync(path.join(ROOT, 'app', 'theme', 'tokens.css'), 'utf8');
const palette = {};
for (const m of css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[m[1]] = E.pixelFromHex(m[2]);
const ground = palette['signal-ground']; // Luke's own theme (SIGNAL), as in his picture of 2026-12-22
const N = Number(process.env.CYCLE_N || 2522);
const MINUTES = 10;
const [W, H] = [600, 337]; // the app fullscreen on its first click
const values = { minutes: MINUTES, detail: 'high', cell: 4, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'ignore' };
const timeOf = (f, n = N) => C.CYCLE_EPOCH + (n + f) * MINUTES * 60_000;
function sky({ f, n = N, cam = null, w = W, h = H, still = false }) {
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground, still };
  let now = timeOf(f, n);
  S.CYCLICAL_CLOCK.now = () => now;
  const state = S.cyclicalEngine.init(env, values);
  const pixels = new Uint32Array(w * h);
  const look = (c) => { Object.assign(state.root.cam, c); Object.assign(state.root.camTo, c); };
  if (cam) look(cam);
  return {
    state, env, pixels, w, h, look,
    at(g, m = n) { now = timeOf(g, m); },
    move(ms) { now += ms; },
    draw() {
      S.CYCLICAL_CLOCK.now = () => now;
      S.cyclicalEngine.step(state, values, env);
      pixels.fill(0);
      S.cyclicalEngine.render(state, values, pixels, palette, env);
      for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = ground;
      return pixels;
    },
  };
}
/** Frames side by side: `[{ words, pixels, w, x, y, cw, ch, k }]`, `cols` across. */
async function sheet(file, frames, cols) {
  const bar = 34;
  const cells = frames.map((f) => ({ x: 0, y: 0, cw: f.w ?? W, ch: H, k: 2, w: W, ...f }));
  const cw = Math.max(...cells.map((c) => c.cw * c.k));
  const ch = Math.max(...cells.map((c) => c.ch * c.k));
  const rows = Math.ceil(cells.length / cols);
  const gap = 10;
  const parts = [];
  for (let i = 0; i < cells.length; i += 1) {
    const c = cells[i];
    const raw = Buffer.alloc(c.cw * c.ch * 3);
    for (let y = 0; y < c.ch; y += 1) for (let x = 0; x < c.cw; x += 1) { const p = c.pixels[(c.y + y) * c.w + c.x + x]; const o = (y * c.cw + x) * 3; raw[o] = p & 255; raw[o + 1] = (p >>> 8) & 255; raw[o + 2] = (p >>> 16) & 255; }
    const left = (i % cols) * (cw + gap);
    const top = Math.floor(i / cols) * (ch + bar + gap);
    parts.push({ input: await sharp(raw, { raw: { width: c.cw, height: c.ch, channels: 3 } }).resize(c.cw * c.k, c.ch * c.k, { kernel: 'nearest' }).png().toBuffer(), left, top: top + bar });
    const words = c.words.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    parts.push({ input: Buffer.from(`<svg width="${cw}" height="${bar}"><text x="6" y="23" font-family="Consolas" font-size="19" fill="#ffffff">${words}</text></svg>`), left, top });
  }
  await sharp({ create: { width: cols * (cw + gap) - gap, height: rows * (ch + bar + gap) - gap, channels: 3, background: '#0b0910' } }).composite(parts).png().toFile(file);
}
module.exports = { S, C, R, E, D, load, palette, ground, sky, sheet, N, W, H, PICS, values, timeOf, ROOT, sharp };
