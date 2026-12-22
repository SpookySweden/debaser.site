/**
 * GALAXIES MEET: what its films, its sheet and its check share (docs/lanes/galaxies-meet/BRIEF.md). It loads the engine's own TypeScript
 * (`load`, with room for a script to put the hook into a file in memory), the site's own dyes from app/theme/tokens.css, the twelve inks
 * the map gives a galaxy (sim.ts's `colours` and `stampFor`, copied), the kinds' ovals as the map has them, and a pixel font.
 * The code it is about: app/lib/backdrops/cyclical/pair-draw.ts and app/lib/backdrops/cyclical/pair-make.ts.
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const LIB = path.join(ROOT, 'app', 'lib', 'backdrops');

/** A loader of its own cache. `edit(file, text)` may change a source in memory. */
function loader(edit = (file, text) => text) {
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    const text = edit(path.relative(LIB, file).replace(/\\/g, '/'), fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'));
    const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const req = (id) => {
      if (!id.startsWith('.')) return require(id);
      const base = path.resolve(path.dirname(file), id);
      return load([`${base}.ts`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f)));
    };
    new Function('module', 'exports', 'require', `${js}\n//# sourceURL=${file}`)(mod, mod.exports, req);
    return mod.exports;
  };
  return (rel) => load(path.join(LIB, rel));
}

/** The site's dyes as the engine's pixels. */
function paletteOf(E) {
  const css = fs.readFileSync(path.join(ROOT, 'app', 'theme', 'tokens.css'), 'utf8');
  const out = {};
  for (const name of E.DYES) {
    const hit = new RegExp(`--dye-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
    if (hit) out[name] = E.pixelFromHex(hit[1]);
  }
  return out;
}

/** The map's ink for what a galaxy has left (`p`, 0 to 1) and how hard it burns (`burn`, 0 to 1): sim.ts's RAMP, 32 by 8 steps. */
function inkOf(E, S, palette, p, burn) {
  const stops = S.RAMP;
  let j = 0;
  while (j < stops.length - 2 && p < stops[j + 1].p) j += 1;
  const base = E.mix(E.dye(palette, stops[j + 1].name), E.dye(palette, stops[j].name), (p - stops[j + 1].p) / (stops[j].p - stops[j + 1].p));
  return E.shade(base, 0.5 + 0.7 * burn);
}
/** A galaxy's twelve inks, as sim.ts's `stampFor` makes them. */
function twelve(E, S, palette, p, burn) {
  const out = new Uint32Array(12);
  const white = E.pixel(255, 255, 255);
  const k = Math.round(p * 31);
  for (let s = -1; s <= 2; s += 1) {
    const base = inkOf(E, S, palette, Math.min(31, Math.max(0, k - s * 4)) / 31, burn);
    out[(s + 1) * 3] = base;
    out[(s + 1) * 3 + 1] = E.mix(base, white, 0.35);
    out[(s + 1) * 3 + 2] = E.mix(base, white, 0.55);
  }
  return out;
}

const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101111111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010100100', 8: '111101111101111', 9: '111101111001110', '.': '000000000000010', '-': '000000111000000', ',': '000000000010100', ':': '000010000010000', '%': '101001010100101',
};
/** Words on a picture of pixels, `sc` cells to a dot. */
function text(px, w, h, words, x0, y0, colour, sc = 1) {
  let x = x0;
  for (const ch of String(words).toUpperCase()) {
    const g = FONT[ch];
    if (g) for (let q = 0; q < 15; q += 1) if (g[q] === '1') for (let a = 0; a < sc; a += 1) for (let b = 0; b < sc; b += 1) {
      const [cx, cy] = [x + (q % 3) * sc + a, y0 + Math.floor(q / 3) * sc + b];
      if (cx >= 0 && cy >= 0 && cx < w && cy < h) px[cy * w + cx] = colour;
    }
    x += 4 * sc;
  }
}
/** A picture (0 is the ground) to bytes, r g b. */
function rgb(px, ground) {
  const out = Buffer.alloc(px.length * 3);
  for (let i = 0; i < px.length; i += 1) {
    const p = px[i] === 0 ? ground : px[i];
    out[i * 3] = p & 255;
    out[i * 3 + 1] = (p >>> 8) & 255;
    out[i * 3 + 2] = (p >>> 16) & 255;
  }
  return out;
}
/** ffmpeg fed with raw frames of `w` by `h` cells, each cell `cell` pixels square: an MP4, or a picture. */
function writer(file, w, h, cell, fps = 30, more = []) {
  const film = file.endsWith('.mp4');
  const args = ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${w}x${h}`, '-r', String(fps), '-i', '-', '-vf', `scale=${w * cell}:${h * cell}:flags=neighbor`,
    ...(film ? ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-movflags', '+faststart'] : ['-frames:v', '1', '-q:v', '3', '-update', '1']), ...more, file];
  const p = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  return {
    frame: (bytes) => new Promise((go) => (p.stdin.write(bytes) ? go() : p.stdin.once('drain', go))),
    end: () => new Promise((go, no) => { p.on('close', (code) => (code === 0 ? go() : no(new Error(`ffmpeg ${code}`)))); p.stdin.end(); }),
  };
}
module.exports = { ROOT, LIB, loader, paletteOf, inkOf, twelve, text, rgb, writer };
