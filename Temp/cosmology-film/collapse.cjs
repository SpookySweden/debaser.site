// The collapse's colour (Luke, 2026-12-12: "the moment it collapses is now multi coloured unlike blue in the gif, can it vary
// and also sometimes be yellow or orange"): one column a colour (a cycle dealt each), one row a moment of the pinch, at x1 as
// a page open through the turn draws it.
//   node Temp/cosmology-film/collapse.cjs <compiled out folder> <strip.png>
const path = require('node:path');
const fs = require('node:fs');
const sharp = require('sharp');
const [, , outDir, stripFile] = process.argv;
const ROOT = path.join(__dirname, '..', '..');
const css = fs.readFileSync(path.join(ROOT, 'app', 'theme', 'tokens.css'), 'utf8');
const at = (f) => require(path.join(path.resolve(outDir), f));
const S = at('cyclical/sim.js');
const C = at('cyclical/cycle.js');
const D = at('cyclical/darkmatter.js');
const E = at('engine.js');
S.AUTO.on = false;
const palette = {};
for (const m of css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[m[1]] = E.pixelFromHex(m[2]);

const [w, h] = [384, 216];
const HOUR = 3_600_000;
const N = 158;
const values = { minutes: 60, detail: 'high', cell: 3, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'ignore' };
const ground = palette.nigrosine;
const ROWS = [-70, -45, -25, -12, -6, -3, -1];
const clockOf = (t) => {
  const s = ((Math.round(t) % 3600) + 3600) % 3600;
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

// The universe the pinch falls into, and a cycle of each colour.
function filmCycle(n) {
  D.OPENING.late = 10;
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground, still: false };
  const bounce = C.CYCLE_EPOCH + (n + 1) * HOUR;
  let real = bounce - 75_000;
  S.CYCLICAL_CLOCK.now = () => real;
  const state = S.cyclicalEngine.init(env, values);
  const px = new Uint32Array(w * h);
  const shots = [];
  let next = 0;
  while (next < ROWS.length) {
    S.CYCLICAL_CLOCK.now = () => real;
    S.cyclicalEngine.step(state, values, env);
    px.fill(0);
    S.cyclicalEngine.render(state, values, px, palette, env);
    const t = (real - bounce) / 1000;
    if (Math.abs(t - ROWS[next]) < 0.26) {
      shots.push(Uint32Array.from(px, (p) => (p === 0 ? ground : p)));
      next += 1;
    }
    real += 500;
  }
  return { shots, into: state.next ? state.next.cycle : null };
}

(async () => {
  const probe = filmCycle(N);
  const u = probe.into.u;
  const names = Object.keys(D.COLLAPSE);
  const cols = names.map((name) => {
    let m = 0;
    while (D.collapseOf({ u, n: N + 1 + m }) !== name) m += 1;
    const n = N + m;
    const film = filmCycle(n);
    if (D.collapseOf(film.into) !== name) throw new Error(`cycle ${n} falls into ${D.collapseOf(film.into)}, not ${name}`);
    return { name, n, shots: film.shots };
  });
  const GAP = 6, LAB = 20, TOP = 40, LEFT = 60;
  const BW = LEFT + cols.length * (w + GAP) + GAP, BH = TOP + ROWS.length * (h + GAP) + 8;
  const buf = Buffer.alloc(BW * BH * 4);
  for (let i = 0; i < BW * BH; i += 1) buf.writeUInt32LE(0xff201c1c, i * 4);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${BW}" height="${BH}"><style>text{font:13px monospace;fill:#eee}.b{font:bold 14px monospace}</style>`;
  svg += `<text class="b" x="${GAP}" y="16">THE COLLAPSE'S COLOUR, ONE A CYCLE (WEIGHTS ${names.map((k) => `${k.toUpperCase()} ${D.COLLAPSE[k]}`).join(' / ')}): x1, 60-MINUTE CYCLE, THEME ON</text>`;
  cols.forEach((col, k) => {
    const x0 = LEFT + GAP + k * (w + GAP);
    svg += `<text x="${x0}" y="${TOP - 6}">${col.name.toUpperCase()} (cycle ${col.n} into ${col.n + 1})</text>`;
    col.shots.forEach((tile, r) => {
      const y0 = TOP + r * (h + GAP);
      for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
        const c = tile[y * w + x];
        const i = ((y0 + y) * BW + x0 + x) * 4;
        buf[i] = c & 255; buf[i + 1] = (c >>> 8) & 255; buf[i + 2] = (c >>> 16) & 255; buf[i + 3] = 255;
      }
    });
  });
  ROWS.forEach((t, r) => {
    svg += `<text x="4" y="${TOP + r * (h + GAP) + h / 2}">${clockOf(t)}</text>`;
  });
  svg += '</svg>';
  await sharp(buf, { raw: { width: BW, height: BH, channels: 4 } }).composite([{ input: Buffer.from(svg), top: 0, left: 0 }]).png().toFile(stripFile);
  console.log('wrote', stripFile, cols.map((c) => `${c.name} cycle ${c.n}`).join(', '));
})();
