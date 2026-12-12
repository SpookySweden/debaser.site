/**
 * DARK MATTER's test pictures (2026-12-11): the real engine, in node, with no browser. `compile()` turns the cosmos's
 * TypeScript into Temp/dark-matter/out (no type check: that is `npm run verify`'s), and the rest renders frames and saves them.
 */
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, 'out');
const ts = require('typescript');
const sharp = require('sharp');
fs.mkdirSync(path.join(__dirname, 'pics'), { recursive: true }); // Where the pictures go when the gaming PC draws them.

function compile() {
  const done = new Set();
  const base = path.join(ROOT, 'app', 'lib', 'backdrops');
  const go = (file) => {
    if (done.has(file)) return;
    done.add(file);
    const text = fs.readFileSync(file, 'utf8');
    const js = ts.transpileModule(text, { compilerOptions: { module: 'commonjs', target: 'es2020', esModuleInterop: true } }).outputText;
    const to = path.join(OUT, path.relative(base, file)).replace(/\.ts$/, '.js');
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, js);
    for (const m of js.matchAll(/require\("(\.[^"]+)"\)/g)) go(`${path.resolve(path.dirname(file), m[1])}.ts`);
  };
  go(path.join(base, 'cyclical', 'sim.ts'));
  go(path.join(base, 'cyclical', 'cycle.ts'));
}
compile();
const S = require(path.join(OUT, 'cyclical', 'sim.js'));
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));
const R = require(path.join(OUT, 'cyclical', 'rails.js'));
const E = require(path.join(OUT, 'engine.js'));
const D = fs.existsSync(path.join(OUT, 'cyclical', 'darkmatter.js')) ? require(path.join(OUT, 'cyclical', 'darkmatter.js')) : null;
S.AUTO.on = false;
if (D) D.OPENING.late = Infinity; // The opening made at once, not over frames.

// The site's dyes, read from the token file; the ground is NIGROSINE's, the site's own theme (theme.ts, `dark`).
const css = fs.readFileSync(path.join(ROOT, 'app', 'theme', 'tokens.css'), 'utf8');
const palette = {};
for (const m of css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[m[1]] = E.pixelFromHex(m[2]);
const ground = palette.nigrosine;

const N = 158; // the cycle of 2026-12-11, 14:00.
const HOUR = 3600_000;
const timeOf = (f, n = N) => C.CYCLE_EPOCH + (n + f) * HOUR;
const values = { minutes: 60, detail: 'high', cell: 3, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'ignore' };

/** A sky at point `f`, seen through `cam`. `tick` moves it on and draws it. */
function sky({ f, n = N, cam = null, w = 640, h = 360, still = false }) {
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground, still };
  let now = timeOf(f, n);
  S.CYCLICAL_CLOCK.now = () => now;
  const state = S.cyclicalEngine.init(env, values);
  const look = (c) => {
    Object.assign(state.root.cam, c);
    Object.assign(state.root.camTo, c);
  };
  if (cam) look(cam);
  const pixels = new Uint32Array(w * h);
  return {
    state, env, pixels, w, h, look,
    at(g, m = n) {
      now = timeOf(g, m);
    },
    move(ms) {
      now += ms;
    },
    draw() {
      S.cyclicalEngine.step(state, values, env);
      pixels.fill(0);
      S.cyclicalEngine.render(state, values, pixels, palette, env);
      for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = ground;
      return pixels;
    },
  };
}

/** A crop of cells blown up `k` times, as raw RGB. */
function blow(pixels, w, x0, y0, cw, ch, k) {
  const out = Buffer.alloc(cw * k * ch * k * 3);
  for (let y = 0; y < ch; y += 1) {
    const line = Buffer.alloc(cw * k * 3);
    for (let x = 0; x < cw; x += 1) {
      const p = pixels[(y0 + y) * w + x0 + x];
      for (let j = 0; j < k; j += 1) {
        line[(x * k + j) * 3] = p & 255;
        line[(x * k + j) * 3 + 1] = (p >>> 8) & 255;
        line[(x * k + j) * 3 + 2] = (p >>> 16) & 255;
      }
    }
    for (let j = 0; j < k; j += 1) line.copy(out, (y * k + j) * cw * k * 3);
  }
  return { data: out, w: cw * k, h: ch * k };
}
const png = (b, file) => sharp(b.data, { raw: { width: b.w, height: b.h, channels: 3 } }).png().toFile(file);

module.exports = { S, C, R, E, D, palette, ground, sky, blow, png, sharp, values, N, timeOf, ROOT };
