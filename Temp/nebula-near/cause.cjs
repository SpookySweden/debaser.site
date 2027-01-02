/*
 * WHERE THE LAYERS COME FROM, when a cloud is seen from inside. One cloud, one straight way in; at each place 1,000 lines of sight, asked four things:
 *   1. how far off is what is seen: as the page counts it (`NEAR`), and as it truly lies;
 *   2. is the gas itself in sheets: how many pieces a line goes through, how long they are and how long the gaps between;
 *   3. do our steps make it: the same with steps a fourth as long;
 *   4. what one distance a spot costs: the page keeps ONE for all that lies on a line; how far (cells) is each bit of light out of place after a move of a tenth of the cloud.
 * And a cut through the cloud, seen from above: the gas as it is.
 *   node Temp/nebula-near/cause.cjs          on GitHub's computers: node scripts/fleet.cjs NEAR --keep Temp/shots/near -- "node Temp/nebula-near/cause.cjs"
 */
const fs = require('node:fs'), path = require('node:path');
const { ROOT, loader, cloudOf, norm, OUT } = require('./cloud.cjs');
const { png } = require('../NEBULAE/png.cjs');
const M = 'starfieldplus/nebula/march.ts';
/** Every step a slab of its own, however little is in it. */
const every = [
  [M, 'export const SLABS = 14;', 'export const SLABS = 1500;'],
  [M, 'if (sDust < 0.004 && sGlow < 0.0008) return;', 'if (sDust <= 0 && sGlow <= 0) return;'],
  [M, '    now = s;\n', '    close();\n    now = s;\n'],
];
const all = [M, 'export const NEAR = 0.62;', 'export const NEAR = 1e-6;'];
const [W, H, focal] = [40, 25, 0.9 * 25];
const BINS = 16, BIN = 0.125;
const stations = [2.2, 1.4, 1, 0.7, 0.45, 0.2, 0.05];
const asked = (swaps, steps) => {
  const L = loader(ROOT, swaps), R = L.of(M), { v, on, told } = cloudOf(L);
  R.LOOK.steps = steps;
  const out = R.newTold(), rows = [];
  // (Straight in: to its first sun, from the side the stills of it were taken from.)
  const goal = told.lamps[0], back = norm([-0.27, 0.05, -0.3]);
  for (const far of stations) {
    const eye = [goal.x + back[0] * far, goal.y + back[1] * far, goal.z + back[2] * far], f = back.map((q) => -q), r = norm([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
    const [glow, dust] = [new Float64Array(BINS), new Float64Array(BINS)];
    let [pieces, filled, gaps, gapN, lines, empty, longest] = [0, 0, 0, 0, 0, 0, 0];
    const many = [];
    for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
      const [a, b] = [(i + 0.5 - W / 2) / focal, (H / 2 - j - 0.5) / focal], d = norm([0, 1, 2].map((k) => f[k] + r[k] * a + u[k] * b));
      R.look(v, on, ...eye, ...d, 0.5, out);
      if (out.n === 0) continue;
      lines += 1;
      // (Seen: its glow, dimmed by the dust before it, and the starlight its dust throws back.)
      let [pass, last, from, sum, near, whole] = [1, -1, -1, 0, 0, 0];
      const seen = [], ds = 2 / steps;
      for (let k = 0; k < out.n; k += 1) {
        const s = out.slab[k], at = out.at[k], bin = Math.min(BINS - 1, Math.floor(at / BIN)), much = pass * (s.glow + 0.0008 * s.lit * (1 - Math.exp(-0.921 * s.dust)));
        glow[bin] += pass * s.glow;
        dust[bin] += s.dust;
        seen.push([at, much, s.glow + s.dust]);
        sum += much;
        whole += s.glow + s.dust;
        pass *= Math.exp(-0.921 * s.dust);
      }
      // (A piece: gas that gives or stops more than a fifth of what the line's middling step does. A gap: what lies between two.)
      const least = (whole / seen.length) * 0.2;
      for (const [at, , much] of seen) {
        if (much < least) continue;
        if (last < 0 || at - last > ds * 3) { if (last >= 0) { gaps += at - last; gapN += 1; longest = Math.max(longest, at - last); filled += last - from; } pieces += 1; from = at; }
        last = at;
      }
      if (last >= 0) filled += last - from;
      for (const [at, much] of seen) near += much / Math.max(0.02, at);
      if (sum > 0) { near /= sum; let miss = 0; for (const [at, much] of seen) miss += much * Math.abs(1 / Math.max(0.02, at) - near); many.push((miss / sum) * 0.1 * 0.9 * 323); }
      if (sum <= 1e-4) empty += 1;
    }
    many.sort((x, y) => x - y);
    rows.push({ far, off: Math.hypot(...eye), lines, glow, dust, pieces: pieces / lines, piece: filled / Math.max(1, pieces), gap: gapN > 0 ? gaps / gapN : 0, longest, miss: many[many.length >> 1] ?? 0, miss9: many[Math.floor(many.length * 0.9)] ?? 0, empty: empty / lines });
  }
  return { rows, L, v, on, told, R };
};
const share = (list) => { const s = list.reduce((a, b) => a + b, 0) || 1; return Array.from(list, (q) => ((100 * q) / s).toFixed(0).padStart(3)).join(' '); };
const today = asked(every, 96), lies = asked([...every, all], 96), fine = asked([...every, all], 384);
const t = today.told, sum = (l) => l.reduce((x, y) => x + y, 0);
console.log(`CLOUD ${t.kind} ${t.seed}: ${t.suns} suns, age ${t.age.toFixed(2)}, long ${t.long.toFixed(2)}, thick ${t.thick.toFixed(2)}, dusty ${t.dusty}; its lamps ${t.lamps.map((l) => `${[l.x, l.y, l.z].map((q) => q.toFixed(2)).join(',')} heat ${l.heat.toFixed(2)} power ${l.power.toFixed(2)}`).join(' | ')}`);
console.log(`Shares by distance, ${BINS} bins of ${BIN} of its size, the nearest first.`);
today.rows.forEach((a, k) => {
  const b = lies.rows[k], c = fine.rows[k];
  console.log(`\nAT ${a.far} from its sun (${a.off.toFixed(2)} from its middle), ${a.lines} lines`);
  console.log(`  light seen, as the page counts  ${share(a.glow)}`);
  console.log(`  light seen, as it lies          ${share(b.glow)}   ${(sum(b.glow) / Math.max(1e-9, sum(a.glow))).toFixed(2)} times as much in all`);
  console.log(`  dust, as the page counts        ${share(a.dust)}`);
  console.log(`  dust, as it lies                ${share(b.dust)}   ${(sum(b.dust) / Math.max(1e-9, sum(a.dust))).toFixed(2)} times; ${(sum(b.dust) / a.lines).toFixed(2)} magnitudes a line`);
  console.log(`  the gas itself: ${b.pieces.toFixed(1)} pieces a line, each ${b.piece.toFixed(2)} long, gaps ${b.gap.toFixed(2)} (the longest ${b.longest.toFixed(2)}); steps a fourth as long: ${c.pieces.toFixed(1)} pieces, ${c.piece.toFixed(2)}, gaps ${c.gap.toFixed(2)}, light ${(sum(c.glow) / Math.max(1e-9, sum(b.glow))).toFixed(2)}, dust ${(sum(c.dust) / Math.max(1e-9, sum(b.dust))).toFixed(2)}`);
  console.log(`  one distance a spot: after a move of a tenth of the cloud its light is ${a.miss.toFixed(1)} cells out of place (one line in ten ${a.miss9.toFixed(1)}); with near gas counted ${b.miss.toFixed(1)} (${b.miss9.toFixed(1)}); lines with nothing on them ${(100 * a.empty).toFixed(0)}%, truly ${(100 * b.empty).toFixed(0)}%`);
});
// The cut from above, through its sun: hot gas red, cold gas blue-grey, the suns white, the way in a dotted line.
{
  const E = lies.L.of('engine.ts'), S = 360, px = new Uint32Array(S * S), out = lies.R.newTold(), goal = t.lamps[0];
  for (let j = 0; j < S; j += 1) for (let i = 0; i < S; i += 1) {
    const [x, z] = [(i / S) * 2.2 - 1.1, (j / S) * 2.2 - 1.1];
    // (Only what lies in the first fortieth of a look straight down from just above the plane.)
    lies.R.look(lies.v, lies.on, x, goal.y + 0.011, z, 0, -1, 0, 0.01, out);
    let [g, d] = [0, 0];
    for (let k = 0; k < out.n && out.at[k] < 0.024; k += 1) { g += out.slab[k].glow; d += out.slab[k].dust; }
    const [hot, cold] = [Math.min(1, (g / 0.024) * 0.25) ** 0.5, Math.min(1, (d / 0.024) * 0.012) ** 0.5];
    px[j * S + i] = E.pixel(Math.min(255, Math.round(3 + 190 * hot + 60 * cold)), Math.min(255, Math.round(7 + 80 * hot + 90 * cold)), Math.min(255, Math.round(5 + 100 * hot + 130 * cold)));
  }
  const dot = (x, z, c) => { const [i, j] = [Math.round(((x + 1.1) / 2.2) * S), Math.round(((z + 1.1) / 2.2) * S)]; for (let a = -2; a <= 2; a += 1) for (let b = -2; b <= 2; b += 1) if (i + a >= 0 && j + b >= 0 && i + a < S && j + b < S) px[(j + b) * S + i + a] = c; };
  const back = norm([-0.27, 0.05, -0.3]);
  for (let far = 0; far < 1.6; far += 0.06) dot(goal.x + back[0] * far, goal.z + back[2] * far, E.pixel(90, 200, 120));
  for (const l of t.lamps) dot(l.x, l.z, E.pixel(255, 255, 255));
  fs.mkdirSync(OUT, { recursive: true });
  png(path.join(OUT, 'cut-from-above.png'), [px], 1, S, S, 3, E.pixel(3, 7, 5));
}
console.log('\nkept: cut-from-above.png');
process.exit(0);
