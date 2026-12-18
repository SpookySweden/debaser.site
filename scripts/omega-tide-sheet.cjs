/**
 * GL7b's sheet: eight stills a row of one major collision made by app/lib/backdrops/cyclical/tide.ts (Toomre and Toomre's method,
 * the keys of GALAXY-LIFE 20.7), seen from above (x across, z down), every row ending at the FOLD (the end of the last pass's stage,
 * where the tide stops and THE FOLD takes over: the last still IS the hand-over). Three rows: both discs turn WITH the pass; one
 * each (A with, B against); both AGAINST. One ink a disc (A gold, B blue), a dot a test star, a faint dot every 2 radii; each still is
 * 16 radii across, centred on the pair's centre of mass, and labelled on the picture with its stage and moment (a tiny dot-font).
 * Under the rows a strip of the blend's error by moment: for the first row's pair, against a run with twice the keys at every
 * interval's middle, the median (blue) and 90th percentile (gold) of the stars' error in per cent of a radius, 0 to 40%, the keys
 * as ticks. Simulation dots and a chart: no artwork. What each still is, is printed. Writes a PNG with no browser (its own encoder).
 * GL8a TIDE LINE (GALAXY-LIFE 20.9): the rows draw each star where it REALLY is (`starReal`), so Toomre's tails are in them; the blend-error
 * panels under them are star by star in the turned-back numbers, as the blend's bar was measured, and are unchanged.
 * Run: node scripts/omega-tide-sheet.cjs [out.png]      (default Temp/tide/tide-sheet.png)
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const TIDE_SRC = 'app/lib/backdrops/cyclical/tide.ts';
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
const T = load(path.join(ROOT, TIDE_SRC));
const out = process.argv[2] || path.join(ROOT, 'Temp', 'tide', 'tide-sheet.png');

const R = 2200;
const SW = T.swingPath({ a: { mass: 1, radius: R }, b: { mass: 1, radius: R }, sense: 1 });
const FOLD = SW.moments.fold;
const disc = (turn, seed) => ({ mass: 1, radius: R, turn, tilt: 0, bearing: 0, seed });
const run = (ta, tb) => {
  const it = T.makeTide(disc(ta, 5), disc(tb, 6), SW.path, SW.length, 1e9, [], FOLD, SW.mean);
  for (;;) { const r = it['next'](); if (r.done) return r.value; }
};
const MOMENTS = [0.08, 0.2, 0.25, 0.33, 0.42, 0.5, 0.54, FOLD]; // the last is the fold itself: the hand-over
const ROWS = [[1, 1, 'BOTH WITH'], [1, -1, 'ONE EACH'], [-1, -1, 'BOTH AGAINST']];
const stage = (f) => (f >= FOLD - 1e-9 ? 'FOLD' : f < 100 / 480 ? 'APPROACH' : f < 140 / 480 ? 'FIRST PASS' : f < 240 / 480 ? 'TIME APART' : 'SECOND PASS');

// A 3x5 dot font for the labels.
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101111111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010100100', 8: '111101111101111', 9: '111101111001110',
  '.': '000000000000010', '%': '101001010100101', '-': '000000111000000',
};

const SIDE = 240; // pixels a still
const SPAN = 16 * R; // a still is 16 radii across
const GAP = 6;
const STRIP = 170;
const W = MOMENTS.length * SIDE + (MOMENTS.length + 1) * GAP;
const H = (ROWS.length + 1) * SIDE + (ROWS.length + 3) * GAP + STRIP; // the rows, the pairs' row, the strip
const px = Buffer.alloc(W * H * 3);
for (let i = 0; i < W * H; i += 1) { px[i * 3] = 10; px[i * 3 + 1] = 9; px[i * 3 + 2] = 18; }
const put = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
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
const p6 = new Float64Array(6);
const o = [0, 0, 0];
const lines = [];
ROWS.forEach(([ta, tb, name], row) => {
  const tide = run(ta, tb);
  MOMENTS.forEach((f, col) => {
    SW.path(f, p6);
    const x0 = GAP + col * (SIDE + GAP);
    const y0 = GAP + row * (SIDE + GAP);
    const to = (wx, wz) => [x0 + Math.round((wx / SPAN + 0.5) * SIDE), y0 + Math.round((wz / SPAN + 0.5) * SIDE)];
    for (let gx = -4; gx <= 4; gx += 1) for (let gz = -4; gz <= 4; gz += 1) { const [a, b] = to(gx * 2 * R, gz * 2 * R); put(a, b, [40, 36, 58]); }
    let beyond = 0;
    for (let side = 0; side < 2; side += 1) {
      const s = tide.sides[side];
      for (let i = 0; i < s.stars; i += 1) {
        T.starReal(tide, f, side, i, o); // GL8a TIDE LINE (20.9): where the star REALLY is, not its shift turned back by its ring's turning (that pulled a tail apart)
        const dx = o[0];
        const dz = o[2];
        if (side === 0 && Math.hypot(dx, o[1], dz) > 2 * R) beyond += 1;
        const [a, b] = to((side === 0 ? p6[0] : p6[3]) + dx, (side === 0 ? p6[2] : p6[5]) + dz);
        if (a >= x0 && a < x0 + SIDE && b >= y0 && b < y0 + SIDE) put(a, b, INK[side]); // each still is drawn inside its own square
      }
    }
    text(`${stage(f)} ${f.toFixed(3)}`, x0 + 4, y0 + 4, LABEL);
    if (col === 0) text(name, x0 + 4, y0 + SIDE - 14, LABEL);
    const sep = Math.hypot(p6[3] - p6[0], p6[5] - p6[2]) / R;
    lines.push(`row ${row + 1} (${name}) still ${col + 1}: ${stage(f)}, moment ${f.toFixed(4)}, hearts ${sep.toFixed(2)} R apart, ${((100 * beyond) / 1536).toFixed(1)}% of A's stars beyond 2 R of its heart`);
  });
});


// THE PAIRS (GALAXY-LIFE 20.8): the blended tide beside the twice-keys run's truth, same framing, at the moment of the largest blend
// error (the interval whose 90th-percentile error, row 1's pair, is the largest) and at the key interval nearest moment 0.330. The truth is
// the finer run's own key at the interval's middle (kept numbers, no curve). Rows: both WITH, ONE EACH. Four stills a moment:
// WITH blend, WITH truth, ONE EACH blend, ONE EACH truth. Beside them, in numbers: how many stars the blend puts OUTSIDE the range
// of its two keys' radii (by more than 0.05 R) while the truth does not (that is the cubic overshooting), and how many are outside in both.
const fineOf = (ta, tb) => { const k0 = T.TIDE.refine; T.TIDE.refine = 2; try { return run(ta, tb); } finally { T.TIDE.refine = k0; } };
{
  const pairRows = [[1, 1, 'BOTH WITH'], [1, -1, 'ONE EACH']];
  const runs = pairRows.map(([ta, tb]) => ({ base: run(ta, tb), fine: fineOf(ta, tb) }));
  const a = [0, 0, 0];
  const b = [0, 0, 0];
  const { base: b0, fine: f0 } = runs[0];
  let worstK = 0;
  let worstP = -1;
  for (let k = 0; k < b0.keys - 1; k += 1) {
    const errs = [];
    for (let d = 0; d < 2; d += 1) {
      const sd = b0.sides[d];
      for (let i = 0; i < sd.stars; i += 5) {
        if (Math.abs(sd.dr[k * sd.count + i]) === 32767 || Math.abs(sd.dr[(k + 1) * sd.count + i]) === 32767) continue;
        T.starAt(b0, f0.keyF[2 * k + 1], d, i, a);
        T.keyOf(f0, d, 2 * k + 1, i, b);
        errs.push(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / R);
      }
    }
    errs.sort((p, q) => p - q);
    const p90 = errs[Math.floor(errs.length * 0.9)];
    if (p90 > worstP) { worstP = p90; worstK = k; }
  }
  const nearK = (fm) => { let best = 0; for (let k = 0; k < b0.keys - 1; k += 1) if (Math.abs(f0.keyF[2 * k + 1] - fm) < Math.abs(f0.keyF[2 * best + 1] - fm)) best = k; return best; };
  const picks = [[worstK, 'WORST'], [nearK(0.33), 'AT 0.330']];
  const y0 = GAP + ROWS.length * (SIDE + GAP);
  const radius = (sd, i, o) => { const ring = Math.floor(i / T.TIDE.round); return Math.hypot(sd.ringR[ring] * Math.cos(sd.theta0[i]) + o[0], sd.ringR[ring] * Math.sin(sd.theta0[i]) + o[2]); };
  let col = 0;
  for (const [k, what] of picks) {
    const fm = f0.keyF[2 * k + 1];
    runs.forEach(({ base, fine }, r) => {
      let blendOnly = 0;
      let both = 0;
      let truthOnly = 0;
      let counted = 0;
      for (const kind of ['BLEND', 'TRUTH']) {
        const x0 = GAP + col * (SIDE + GAP);
        const to = (wx, wz) => [x0 + Math.round((wx / SPAN + 0.5) * SIDE), y0 + Math.round((wz / SPAN + 0.5) * SIDE)];
        SW.path(fm, p6);
        for (let gx = -4; gx <= 4; gx += 1) for (let gz = -4; gz <= 4; gz += 1) { const [pa, pb] = to(gx * 2 * R, gz * 2 * R); put(pa, pb, [40, 36, 58]); }
        for (let side = 0; side < 2; side += 1) {
          const sd = base.sides[side];
          for (let i = 0; i < sd.stars; i += 1) {
            if (kind === 'BLEND') T.starAt(base, fm, side, i, o);
            else T.keyOf(fine, side, 2 * k + 1, i, o);
            const ring = Math.floor(i / T.TIDE.round);
            const dx = sd.ringR[ring] * Math.cos(sd.theta0[i]) + o[0];
            const dz = sd.ringR[ring] * Math.sin(sd.theta0[i]) + o[2];
            const [pa, pb] = to((side === 0 ? p6[0] : p6[3]) + dx, (side === 0 ? p6[2] : p6[5]) + dz);
            if (pa >= x0 && pa < x0 + SIDE && pb >= y0 && pb < y0 + SIDE) put(pa, pb, INK[side]);
            if (kind === 'BLEND' && side === 0 && Math.abs(sd.dr[k * sd.count + i]) < 32767 && Math.abs(sd.dr[(k + 1) * sd.count + i]) < 32767) {
              T.keyOf(base, 0, k, i, a);
              T.keyOf(base, 0, k + 1, i, b);
              const ra = radius(sd, i, a);
              const rb = radius(sd, i, b);
              const lo = Math.min(ra, rb) - 0.05 * R;
              const hi = Math.max(ra, rb) + 0.05 * R;
              const rBlend = radius(sd, i, o);
              T.keyOf(fine, 0, 2 * k + 1, i, a);
              const rTruth = radius(sd, i, a);
              const outB = rBlend < lo || rBlend > hi;
              const outT = rTruth < lo || rTruth > hi;
              counted += 1;
              if (outB && !outT) blendOnly += 1;
              else if (outB && outT) both += 1;
              else if (outT) truthOnly += 1;
            }
          }
        }
        text(`${what} ${kind} ${pairRows[r][2]} ${fm.toFixed(3)}`, x0 + 4, y0 + 4, LABEL);
        col += 1;
      }
      lines.push(`PAIR ${what} (key interval ${k}, moment ${fm.toFixed(4)}, hearts ${(Math.hypot(p6[3] - p6[0], p6[5] - p6[2]) / R).toFixed(2)} R apart), ${pairRows[r][2]}: of A's ${counted} stars, the radius the blend gives lies outside the range of the two keys' radii (by more than 0.05 R) for ${blendOnly} stars where the truth does not (the cubic overshooting), for ${both} where the truth is outside too (real), and for ${truthOnly} the truth only`);
    });
  }
  lines.push(`pairs: the worst interval is the one whose 90th-percentile blend error is the largest in row 1's pair (key interval ${worstK}, error ${(worstP * 100).toFixed(1)}%); the other pair is the interval whose middle is nearest moment 0.330`);
}

// The strip: the blend's error by moment (row 1's pair, against a run with twice the keys).
{
  const base = run(1, 1);
  const k0 = T.TIDE.refine;
  T.TIDE.refine = 2;
  const fine = (() => { const it = T.makeTide(disc(1, 5), disc(1, 6), SW.path, SW.length, 1e9, [], FOLD, SW.mean); for (;;) { const r = it['next'](); if (r.done) return r.value; } })();
  T.TIDE.refine = k0;
  const y0 = GAP + (ROWS.length + 1) * (SIDE + GAP);
  const x0 = GAP;
  const wid = W - 2 * GAP;
  text('BLEND ERROR BY MOMENT: MEDIAN BLUE 90TH GOLD 0 TO 40 PCT OF A RADIUS', x0, y0, LABEL);
  const top = y0 + 16;
  const hgt = STRIP - 30;
  const X = (f) => x0 + Math.round((f / FOLD) * (wid - 1));
  for (let g = 0; g <= 4; g += 1) for (let x = 0; x < wid; x += 4) put(x0 + x, top + Math.round(((4 - g) / 4) * hgt), [40, 36, 58]);
  for (const kf of base.keyF) for (let y = 0; y < 5; y += 1) put(X(kf), top + hgt + 2 + y, LABEL);
  const a = [0, 0, 0];
  const b = [0, 0, 0];
  const worstRow = [];
  for (let k = 0; k < base.keys - 1; k += 1) {
    const errs = [];
    const fm = fine.keyF[2 * k + 1];
    for (let d = 0; d < 2; d += 1) {
      const s = base.sides[d];
      for (let i = 0; i < s.stars; i += 5) {
        if (Math.abs(s.dr[k * s.count + i]) === 32767 || Math.abs(s.dr[(k + 1) * s.count + i]) === 32767) continue;
        T.starAt(base, fm, d, i, a);
        T.keyOf(fine, d, 2 * k + 1, i, b);
        errs.push(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / R);
      }
    }
    errs.sort((p, q) => p - q);
    const med = errs[Math.floor(errs.length * 0.5)];
    const p90 = errs[Math.floor(errs.length * 0.9)];
    worstRow.push([fm, med, p90]);
    const dot = (v, c) => { const yy = top + hgt - Math.round(Math.min(1, v / 0.4) * hgt); for (let dx = -1; dx <= 1; dx += 1) for (let dy = -1; dy <= 1; dy += 1) put(X(fm) + dx, yy + dy, c); };
    dot(med, INK[1]);
    dot(p90, INK[0]);
  }
  lines.push('blend error by moment (middle of each key interval: moment, median %, 90th %): ' + worstRow.map(([f, m, p]) => `${f.toFixed(3)}:${(m * 100).toFixed(2)}/${(p * 100).toFixed(1)}`).join(' '));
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
console.log(`the tide is made to the fold, moment ${FOLD.toFixed(4)} (the end of the last pass's stage); the last still of each row is the hand-over to it`);
console.log('inks: disc A gold, disc B blue; a dot a test star (1,536 a disc); a faint dot every 2 radii; each still 16 radii across, from above, centred on the centre of mass');
for (const l of lines) console.log(l);
console.log(`wrote ${out} (${W}x${H})`);
