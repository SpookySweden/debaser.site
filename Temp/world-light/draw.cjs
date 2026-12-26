/* eslint-disable */
/**
 * ONE LIGHT: eight of our worlds from space, each half lit, drawn by the site's own ground code as visitors have it: the switch off, then on (same world, place, hour and weather).
 *   node Temp/world-light/draw.cjs <folder> <part> <parts> [only: names by commas] [cells 380]
 * Then: node Temp/world-light/sheet.cjs <folder> <sheet.png>
 */
const fs = require('node:fs'); const path = require('node:path'); const sharp = require('sharp');
const { load, fly, worldOf } = require('../terrain-readable/lib.cjs');
const [out, part = '0', parts = '1', only = '', cells = '380'] = process.argv.slice(2); const S = Number(cells); const CUT = Math.round(S * 0.105);
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const L = load(); L.FIN.READ.on = false;
const ONE = L.get('one-light.ts').ONE_LIGHT;
/** The first world of a kind that the test takes. */
const first = (kind, test) => { for (let n = 0; n < 60; n += 1) { let w; try { w = worldOf(L, kind, n).w; } catch { break; } if (test(w)) return n; } return 0; };
const look = (w) => L.HUE.hueOf(w).look;
const WORLDS = {
  green: ['temperate', () => first('temperate', (w) => look(w) === 'not')],
  ocean: ['ocean', () => 0],
  desert: ['desert', () => first('desert', (w) => look(w) === 'not')],
  ice: ['ice', () => 0],
  volcanic: ['volcanic', () => 0],
  airless: ['airless', () => 0],
  dyed: ['desert', () => first('desert', (w) => look(w) === 'fully')],
  'two suns': ['temperate', () => first('temperate', (w) => look(w) === 'not') + 1],
};
const HIGH = 0.3;
const at = (high, g, right, t, side, back) => { const f = unit(right.map((v, i) => v * side - t[i] * back)); return unit(g.map((v, i) => v * high + f[i] * Math.sqrt(1 - high * high))); };
fs.mkdirSync(out, { recursive: true });
(async () => {
  const names = Object.keys(WORLDS).filter((n) => only === '' || only.split(',').includes(n)).filter((_, i) => i % Number(parts) === Number(part));
  for (const name of names) {
    const [kind, which] = WORLDS[name]; const nth = which(); const { w } = worldOf(L, kind, nth);
    const suns = (n, { g, t, right }) => {
      const one = at(HIGH, g, right, t, -0.9, 0.35);
      if (name !== 'two suns') return { first: one };
      const [x, y, z] = at(0.12, g, right, t, 0.8, -0.6);
      return { first: one, second: { x, y, z, lit1: 0.9, lit2: 0.4, ink: 0xff4060ff } };
    };
    for (const on of [false, true]) {
      ONE.on = on; const from = Date.now(); let ms = 0;
      fly(L, { kind, nth, path: 'still', away: 1.9, frames: 2, W: S, H: S, suns }, (f) => {
        const raw = Buffer.alloc(S * S * 3); for (let i = 0; i < S * S; i += 1) { const p = f.px[i]; raw[i * 3] = Math.max(11, p & 255); raw[i * 3 + 1] = Math.max(13, (p >>> 8) & 255); raw[i * 3 + 2] = Math.max(16, (p >>> 16) & 255); }
        ms = raw;
      });
      await sharp(ms, { raw: { width: S, height: S, channels: 3 } }).extract({ left: CUT, top: CUT, width: S - 2 * CUT, height: S - 2 * CUT }).resize((S - 2 * CUT) * 3, (S - 2 * CUT) * 3, { kernel: 'nearest' }).png().toFile(path.join(out, `${name.replace(' ', '-')}-${on ? 'one' : 'was'}.png`));
      console.log(name, kind, nth, w.key ?? '', look(w), on ? 'on' : 'off', Date.now() - from, 'ms');
    }
  }
})().catch((e) => { console.error(e); process.exit(1); });
