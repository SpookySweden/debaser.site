/**
 * RED GLOW's pictures of the web, before and after, at Luke's setup (2400 x 1290 at 4 px a cell = 600 x 323 cells, CYCLE 10,
 * DETAIL HIGH, no pointer): `node Temp/red-glow/web.cjs <old|now> <folder> [minutes,...] [zoom] [n]`. Minutes are of 60.
 */
const path = require('node:path');
const sharp = require('sharp');
const { load, ROOT } = require('./kit.cjs');
const [which = 'now', folder = path.join(__dirname, 'pics'), list = '28,36,46', zoom = '1', cycleN = '2520', px = '4'] = process.argv.slice(2);
require('node:fs').mkdirSync(folder, { recursive: true });
const K = load(which === 'old' ? path.join(__dirname, 'old') : ROOT, which);
const { S, C, palette, ground } = K;
const { OMEGA_DEFAULT } = (() => { const m = path.join(K.OUT, 'cyclical', 'looks.js'); try { return require(m); } catch { return { OMEGA_DEFAULT: {} }; } })();
const values = { ...OMEGA_DEFAULT, minutes: 10, detail: 'high', cell: 4, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'ignore' };
if (process.env.LAYER) values.layer = process.env.LAYER;
const [w, h] = [600, 323];
const N = Number(cycleN);
let seed = 7;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
(async () => {
  for (const m of list.split(',').map(Number)) {
    let now = C.CYCLE_EPOCH + (N + m / 60) * 600_000;
    S.CYCLICAL_CLOCK.now = () => now;
    const env = { w, h, pointer: null, solids: [], random, ground, still: false };
    const state = S.cyclicalEngine.init(env, values);
    if (Number(zoom) !== 1) {
      Object.assign(state.root.cam, { z: Number(zoom) });
      Object.assign(state.root.camTo, { z: Number(zoom) });
    }
    if (which !== 'old') require(path.join(K.OUT, 'cyclical', 'last-blue.js')).makeLastBlue(state.cycle, K.G.meetingsOf(state.cycle));
    const pixels = new Uint32Array(w * h);
    for (let k = 0; k < 40; k += 1) {
      now += 33;
      S.cyclicalEngine.step(state, values, env);
      pixels.fill(0);
      S.cyclicalEngine.render(state, values, pixels, palette, env);
    }
    const s = Number(px);
    const out = Buffer.alloc(w * h * 3);
    for (let i = 0; i < pixels.length; i += 1) {
      const p = pixels[i] === 0 ? ground : pixels[i];
      out[i * 3] = p & 255; out[i * 3 + 1] = (p >>> 8) & 255; out[i * 3 + 2] = (p >>> 16) & 255;
    }
    const file = path.join(folder, `web${zoom === '1' ? '' : `-z${zoom}`}-minute-${m}-${which === 'old' ? 'before' : 'after'}.png`);
    await sharp(out, { raw: { width: w, height: h, channels: 3 } }).resize(w * s, h * s, { kernel: 'nearest' }).png().toFile(file);
    console.log(file, `ENTROPY ${(100 * state.rails.entropy).toFixed(0)} POTENTIAL ${(100 * state.rails.potentialLeft).toFixed(0)} FRICTION ${(100 * state.rails.frictionNow).toFixed(0)}`);
  }
})();
