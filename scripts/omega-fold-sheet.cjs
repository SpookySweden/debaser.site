/**
 * GL8a's sheet, for Luke: HOME's collision start to finish, the tide (GALAXY-LIFE 20.11, by fate) carried on by THE FOLD (20.9, 20.10; fold.ts):
 * the two discs' REAL GRAINS (the far sample of each: the grains a galaxy shows from outside, about 10,400 a disc), seen from above (x across, z
 * down), centred on the pair's centre of mass. Twelve rows, twelve stills of 240 px each:
 *   rows: BOTH WITH [1, 1] and A AGAINST [-1, 1] (the two rows the design means: "against it: quieter, more disc kept"), each at KEPT 0.2, 0.4
 *   and 0.8 (the share of the host's disc that survives), handed over at 0.5625 and at 0.5 (before the second pass: the better hand-over is
 *   chosen by eye); the visitor is tilted 0.6 and turned 1.1, so its shells are caps of a sphere seen at an angle;
 *   stills: moments 0.08, 0.2, 0.25, 0.33, 0.42, 0.5, 0.54, 0.5625, 0.6875, 0.7917, 1 and 1.875 (POINT B), each labelled on the picture with its
 *   stage, its moment and TIDE or FOLD (a still after the row's hand-over is the fold's); the tide's stills are 16 radii across, the fold's 10
 *   (said on each still); host gold, visitor blue; the two hearts white dots (together from the meeting).
 * \`--light\` dims each grain by its LIGHT (20.13: the stretch of its cell; the fold eases it to 1 at its home); the default is plain.
 * Simulation dots and a chart: no artwork. Writes a PNG with no browser (its own encoder). What each still is, is printed.
 * Run: node scripts/omega-fold-sheet.cjs [out.png] [--light]      (default Temp/fold/fold-sheet.png)
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical');
const FOLD_SRC = 'app/lib/backdrops/cyclical/fold.ts';
const cache = new Map();
const load = (file) => {
  if (cache.has(file)) return cache.get(file);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod.exports);
  const req = (name) => (name.startsWith('.') ? load(path.resolve(path.dirname(file), name) + '.ts') : require(name));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
};
const T = load(path.join(DIR, 'tide.ts'));
const F = load(path.join(ROOT, FOLD_SRC));
const GR = load(path.join(DIR, 'grains.ts'));
const LIGHT = process.argv.includes('--light');
const out = process.argv.slice(2).filter((a) => !a.startsWith('--'))[0] || path.join(ROOT, 'Temp', 'fold', 'fold-sheet.png');
const run = (it) => { for (;;) { const r = it['next'](); if (r.done) return r.value; } };

const R = 2200;
const SW = T.swingPath({ a: { mass: 1, radius: R }, b: { mass: 1, radius: R }, sense: 1 });
const GRAINS = [GR.makeGrains('spiral', 5, R, 10), GR.makeGrains('spiral', 6, R, 10)];
const FAR = GRAINS.map((g) => { const a = []; for (let i = 0; i < g.n; i += 1) if (g.far && g.far[i] > 0) a.push(i); return a; });
const disc = (turn, seed, tilt, bearing) => ({ mass: 1, radius: R, turn, tilt, bearing, seed });
const toWorld = (d, x, y, z) => {
  const ct = Math.cos(d.tilt); const st = Math.sin(d.tilt);
  const yy = y * ct - z * st; const z1 = y * st + z * ct;
  const cb = Math.cos(d.bearing); const sb = Math.sin(d.bearing);
  return [x * cb + z1 * sb, yy, -x * sb + z1 * cb];
};
const tides = new Map();
const tideFor = (turn, handover) => {
  const key = `${turn}/${handover}`;
  if (!tides.has(key)) {
    const a = disc(turn, 5, 0, 0);
    const b = disc(1, 6, 0.6, 1.1);
    const tide = run(T.makeTide(a, b, SW.path, SW.length, 1e9, [], handover, SW.mean));
    const fate = T.fateOf(tide, { pass1: SW.moments.pass1, pass2: SW.moments.pass2, apo: SW.moments.apo });
    tides.set(key, { a, b, tide, fate });
  }
  return tides.get(key);
};

const MOMENTS = [0.08, 0.2, 0.25, 0.33, 0.42, 0.5, 0.54, 0.5625, 0.6875, 0.7917, 1, 1.875];
const PAIRS = [[1, 'BOTH WITH'], [-1, 'A AGAINST']];
const KEPTS = [0.2, 0.4, 0.8];
const HANDOVERS = [0.5625, 0.5];
const SIDE = 240;
const GAP = 6;
const TIDE_SPAN = 16 * R;
const FOLD_SPAN = 10 * R;
const W = MOMENTS.length * SIDE + (MOMENTS.length + 1) * GAP;
const ROWS = PAIRS.length * KEPTS.length * HANDOVERS.length;
const H = ROWS * (SIDE + GAP) + GAP;
const px = Buffer.alloc(W * H * 3);
for (let i = 0; i < W * H; i += 1) { px[i * 3] = 10; px[i * 3 + 1] = 9; px[i * 3 + 2] = 18; }
const put = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101111111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010100100', 8: '111101111101111', 9: '111101111001110',
  '.': '000000000000010', '%': '101001010100101', '-': '000000111000000', '[': '110100100100110', ']': '011001001001011', ',': '000000000010100',
};
const text = (str, x0, y0, c, sc = 2) => {
  let x = x0;
  for (const ch of String(str).toUpperCase()) {
    const g = FONT[ch];
    if (g) for (let r = 0; r < 5; r += 1) for (let q = 0; q < 3; q += 1) if (g[r * 3 + q] === '1') for (let a = 0; a < sc; a += 1) for (let b = 0; b < sc; b += 1) put(x + q * sc + a, y0 + r * sc + b, c);
    x += 4 * sc;
  }
};
const INK = [[236, 190, 84], [96, 160, 236]];
const LABEL = [200, 200, 210];
const stage = (f, fold, meet) => (f > 1 ? 'POINT B' : f >= meet ? 'REMNANT' : f > fold ? 'COALESCENCE' : f < 100 / 480 ? 'APPROACH' : f < 140 / 480 ? 'FIRST PASS' : f < 240 / 480 ? 'TIME APART' : 'SECOND PASS');

const o = [0, 0, 0, 1];
const p6 = new Float64Array(6);
const lines = [];
let row = 0;
for (const [turn, pairName] of PAIRS) {
  for (const kept of KEPTS) {
    for (const handover of HANDOVERS) {
      const { a, b, tide, fate } = tideFor(turn, handover);
      const pair = { discs: [a, b], fate, swing: SW, seed: 7, kept, grains: GRAINS, fEnd: 1.875 };
      const rem = F.runRemnant(tide, pair);
      const y0 = GAP + row * (SIDE + GAP);
      MOMENTS.forEach((f, col) => {
        const x0 = GAP + col * (SIDE + GAP);
        const fold = f > tide.fold;
        const span = fold ? FOLD_SPAN : TIDE_SPAN;
        const to = (wx, wz) => [x0 + Math.round((wx / span + 0.5) * SIDE), y0 + Math.round((wz / span + 0.5) * SIDE)];
        SW.path(Math.min(1, f), p6);
        let drawn = 0;
        let dimmed = 0;
        for (let d = 0; d < 2; d += 1) {
          const dsc = d === 0 ? a : b;
          const heart = d === 0 ? [p6[0], p6[1], p6[2]] : [p6[3], p6[4], p6[5]];
          for (const i of FAR[d]) {
            F.foldGrainAt(tide, rem, f, d, i, o);
            const w = toWorld(dsc, GRAINS[d].x[i] + o[0], GRAINS[d].y[i] + o[1], GRAINS[d].z[i] + o[2]);
            const [pxl, pyl] = to(heart[0] + w[0], heart[2] + w[2]);
            if (pxl < x0 || pxl >= x0 + SIDE || pyl < y0 || pyl >= y0 + SIDE) continue; // each still is drawn inside its own square
            let c = INK[d];
            if (LIGHT) {
              const l = o[3];
              if (l <= 0) { dimmed += 1; continue; }
              c = [Math.round(10 + (c[0] - 10) * (0.25 + 0.75 * l)), Math.round(9 + (c[1] - 9) * (0.25 + 0.75 * l)), Math.round(18 + (c[2] - 18) * (0.25 + 0.75 * l))];
            }
            put(pxl, pyl, c);
            drawn += 1;
          }
        }
        for (const [hx, hz] of [[p6[0], p6[2]], [p6[3], p6[5]]]) { const [qx, qy] = to(hx, hz); for (let ddx = -1; ddx <= 1; ddx += 1) for (let ddy = -1; ddy <= 1; ddy += 1) put(qx + ddx, qy + ddy, [255, 255, 255]); }
        text(`${stage(f, tide.fold, SW.moments.meet)} ${f.toFixed(3)} ${fold ? 'FOLD' : 'TIDE'}`, x0 + 4, y0 + 4, LABEL);
        text(`${fold ? '10' : '16'} R`, x0 + SIDE - 30, y0 + SIDE - 14, LABEL);
        if (col === 0) text(`${pairName} KEPT ${kept} HANDOVER ${handover}`, x0 + 4, y0 + SIDE - 14, LABEL);
        lines.push(`row ${row + 1} (${pairName}, KEPT ${kept}, handed over at ${handover}) still ${col + 1}: ${stage(f, tide.fold, SW.moments.meet)}, moment ${f.toFixed(4)}, ${fold ? 'the FOLD, 10 R across' : 'the TIDE, 16 R across'}, ${drawn} grains drawn${LIGHT ? `, ${dimmed} not drawn (light under ${T.FATE.thin.least})` : ''}`);
      });
      row += 1;
    }
  }
}

// A tiny PNG encoder.
const crcTable = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (buf) => { let c = -1; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]); const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); };
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y += 1) { raw[y * (W * 3 + 1)] = 0; px.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3); }
const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, png);
console.log(`THE FOLD's sheet: ${ROWS} rows (BOTH WITH and A AGAINST x KEPT 0.2, 0.4, 0.8 x handed over at 0.5625 and 0.5), ${MOMENTS.length} stills a row; ${FAR[0].length} and ${FAR[1].length} real far-sample grains (host, visitor); ${LIGHT ? 'dimmed by their light (20.13)' : 'plain (no light)'}`);
console.log('the tide (by fate) to the hand-over, THE FOLD after it; the visitor is tilted 0.6 and turned 1.1; host gold, visitor blue; hearts white; the tide 16 radii across, the fold 10');
for (const l of lines.filter((_, i) => i % 12 === 0 || i % 12 === 7 || i % 12 === 11)) console.log(l);
console.log(`wrote ${out} (${W}x${H}, ${(png.length / 1048576).toFixed(1)} MB)`);
