/**
 * OMEGA GRAND part 4's deep-field and companion pictures, the cosmos as the site draws it (offline, with `hook.cjs`'s one call in
 * cyclical/sim.ts): HOME at zooms 4, 16, 64, 160 without and with; a drag, two pictures laid over each other; a galaxy and its
 * companions. Run: node Temp/DEEPFIELD/look.cjs <folder>
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ts = require('typescript');
const { apply } = require('./hook.cjs');

const ROOT = path.join(__dirname, '..', '..');
const BD = path.join(ROOT, 'app', 'lib', 'backdrops');
const SIM = path.join(BD, 'cyclical', 'sim.ts');
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const source = fs.readFileSync(file, 'utf8');
  const js = ts.transpileModule(file === SIM ? apply(source) : source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod.exports);
  const req = (spec) => {
    if (!spec.startsWith('.')) return require(spec);
    const at = path.resolve(path.dirname(file), spec);
    return load(fs.existsSync(at + '.ts') ? at + '.ts' : path.join(at, 'index.ts'));
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  cache.set(file, mod.exports);
  return mod.exports;
}
const S = load(SIM);
const E = load(path.join(BD, 'engine.ts'));
const C = load(path.join(BD, 'cyclical', 'cycle.ts'));
const D = load(path.join(BD, 'cyclical', 'deepfield.ts'));

// The site's own dyes on the default theme's ground.
const themes = fs.readFileSync(path.join(ROOT, 'app', 'lib', 'ui', 'themes.ts'), 'utf8');
const palette = {};
for (const name of E.DYES) {
  const camel = name.replace(/-(.)/g, (_, c) => c.toUpperCase());
  const found = new RegExp(`\\n\\s*${camel}: '(#[0-9a-f]{6})'`, 'i').exec(themes);
  if (found) palette[name] = E.pixelFromHex(found[1]);
}

const [w, h] = [480, 270];
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
const values = { minutes: 60, detail: 'high', cell: 3, parallel: 'off', spread: 'spread' };
const at = C.CYCLE_EPOCH + 24 * 3_600_000 + 1_800_000;
S.CYCLICAL_CLOCK.now = () => at;
S.AUTO.on = false;
const state = S.cyclicalEngine.init(env, values);
const render = () => {
  const pixels = new Uint32Array(w * h);
  for (let k = 0; k < 4; k += 1) {
    S.cyclicalEngine.step(state, values, env);
    S.cyclicalEngine.render(state, values, pixels, palette, env);
  }
  return pixels;
};
const real = [D.DEEP.from, D.COMPANIONS.from];
const withDeep = (on) => {
  [D.DEEP.from, D.COMPANIONS.from] = on ? real : [1e9, 1e9];
};
const look = (x, y, z, on = true) => {
  withDeep(on);
  state.root.cam = { x, y, z, lift: 0 };
  state.root.camTo = { x, y, z, lift: 0 };
  return render();
};
// HOME: the matter dot that started nearest the universe's middle.
const m = state.cycle.matter;
let home = 0;
for (let i = 1; i < m.n; i += 1) if (Math.hypot(m.qx[i] - 0.5, m.qy[i] - 0.25) < Math.hypot(m.qx[home] - 0.5, m.qy[home] - 0.25)) home = i;
render();
const [hx, hy] = [state.rails.matterX[home], state.rails.matterY[home]];

/* ---- the picture file. */
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110', '.': '000000000000010', ',': '000000000010100', ':': '000010000010000', ' ': '000000000000000',
};
function sheet(file, columns, frames, fw = w, fh = h) {
  const [gap, head] = [6, 16];
  const rows = Math.ceil(frames.length / columns);
  const [W, H] = [columns * (fw + gap) + gap, rows * (fh + head + gap) + gap];
  const raw = Buffer.alloc((W * 3 + 1) * H, 70);
  for (let y = 0; y < H; y += 1) raw[y * (W * 3 + 1)] = 0;
  const put = (x, y, r, g, b) => {
    const i = y * (W * 3 + 1) + 1 + x * 3;
    [raw[i], raw[i + 1], raw[i + 2]] = [r, g, b];
  };
  frames.forEach((frame, n) => {
    const [x0, y0] = [gap + (n % columns) * (fw + gap), gap + Math.floor(n / columns) * (fh + head + gap)];
    for (let y = 0; y < head; y += 1) for (let x = 0; x < fw; x += 1) put(x0 + x, y0 + y, 20, 20, 24);
    let cursor = x0 + 4;
    for (const ch of frame.label.toUpperCase()) {
      const g = FONT[ch] || FONT[' '];
      for (let r = 0; r < 10; r += 1) for (let q = 0; q < 6; q += 1) if (g[(r >> 1) * 3 + (q >> 1)] === '1') put(cursor + q, y0 + 3 + r, 230, 230, 235);
      cursor += 8;
    }
    for (let y = 0; y < fh; y += 1) {
      for (let x = 0; x < fw; x += 1) {
        const p = frame.pixels[y * fw + x];
        put(x0 + x, y0 + head + y, p & 255, (p >>> 8) & 255, (p >>> 16) & 255);
      }
    }
  });
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(zlib.crc32(body), body.length + 4);
    return out;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  [ihdr[8], ihdr[9]] = [8, 2];
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  console.log('-> ' + file);
}

const out = process.argv[2] || path.join(ROOT, 'Temp', 'DEEPFIELD');
/* 1. HOME at four zooms, without and with. */
{
  const zooms = [4, 16, 64, 160];
  const frames = [false, true].flatMap((on) => zooms.map((z) => {
    const pixels = look(hx, hy, z, on);
    return { label: `${on ? 'with' : 'today'}: home, zoom ${z}`, pixels };
  }));
  sheet(path.join(out, 'deepfield-zooms.png'), 4, frames);
}
/* 2. A drag of 100 cells: before, after, and the two laid over each other (before orange, after blue). */
{
  const z = 16;
  const s = Math.max(w / 1, h / 0.5) * z;
  const a = look(hx, hy, z);
  const b = look(hx + 100 / s, hy, z);
  const over = new Uint32Array(w * h);
  for (let i = 0; i < w * h; i += 1) over[i] = a[i] !== 0 && b[i] !== 0 ? 0xffffffff : a[i] !== 0 ? 0xff2090ff : b[i] !== 0 ? 0xffffa040 : 0;
  sheet(path.join(out, 'deepfield-drag.png'), 3, [{ label: 'before the drag', pixels: a }, { label: 'after dragging 100 cells', pixels: b }, { label: 'both: orange before, blue after', pixels: over }]);
}
/* 3. A galaxy and its companions. */
{
  const frames = [24, 32, 48].flatMap((z) => [false, true].map((on) => ({ label: `${on ? 'with companions' : 'today'}: home, zoom ${z}`, pixels: look(hx, hy, z, on) })));
  sheet(path.join(out, 'deepfield-companions.png'), 2, frames);
}
/* 4. The middle of the picture, three times as large, so the single cells can be judged. */
{
  const near = (pixels) => {
    const out = new Uint32Array(w * h);
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) out[y * w + x] = pixels[(90 + Math.floor(y / 3)) * w + 160 + Math.floor(x / 3)];
    return out;
  };
  const frames = [16, 48].flatMap((z) => [false, true].map((on) => ({ label: `${on ? 'with' : 'today'}: zoom ${z}, 3x`, pixels: near(look(hx, hy, z, on)) })));
  sheet(path.join(out, 'deepfield-close.png'), 2, frames);
}
