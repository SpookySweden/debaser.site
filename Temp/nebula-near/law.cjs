/*
 * ONE BODY, ONE LAW, THREE WAYS OF BEING SEEN: the page's own look through a cloud (`nebula/march.ts`) with what near gas does added to it, as lines changed in memory. `PHASE` says how much of each:
 *   near    0 from afar .. 1 when the cloud is a landscape before you: ever finer shapes come out of its walls and threads, down to a cell;
 *   inside  0 .. 1 when it is round you: gas right before the eye counts, and between the threads lies thin gas, no emptiness.
 * Both go by one thing only: how much of the sky the cloud takes (`phaseAt`). At 0 and 0 not one number of today's look is changed.
 */
const M = 'starfieldplus/nebula/march.ts', K = 'starfieldplus/nebula/kept.ts';
const NEW = `
/** THE THREE WAYS OF BEING SEEN (the bench's). */
export const PHASE = { near: 0, inside: 0, pixel: 0.0034, to: Infinity, at: 1,
  /** Thin gas that lies between the threads (a share of what the hollow is filled with), and in a hollow that is all but empty. */
  between: 0.85, least: 0.08, drifts: 2.4,
  /** How much weaker the threads stand out against it. */
  calm: 0.5,
  /** Dust in the thin gas, and how strongly it throws light on the way it came (0: every way alike). */
  dust: 0.6, forward: 0.62, veils: 5,
  /** How much of the starlight such thin dust throws (against a wall's), and how much bluer it is than it came. */
  shine: 0.6, blue: 1.35,
  /** The skin of a wall right before the eye is a thin mist and no surface: whole from so far off (half blocks). */
  skin: 0.3, edge: 2.4,
  /** How far fresh shapes stand out of a wall (half blocks), by size: great towers, spurs, crumbs. */
  towers: [0.1, 0.024, 0.005] };
const grown = new Float64Array(3);
/** The finer grain at a place: as fine as a cell is there. */
function finerAt(x: number, y: number, z: number, s: number): number {
  const t = folded ?? grainTable();
  const cell = PHASE.pixel * Math.max(0.02, s);
  let sum = 0;
  const [a, b, c] = [smooth(0.7, 1.8, 0.0081 / cell), smooth(0.7, 1.8, 0.0022 / cell), smooth(0.7, 1.8, 0.0007 / cell)];
  if (a > 0) sum += 0.3 * a * (foldsAt(t, (0.6 * x + 0.8 * z) * 7.7 + 0.5, y * 7.7 + 0.1, (0.6 * z - 0.8 * x) * 7.7 + 0.8) - 0.5);
  if (b > 0) sum += 0.2 * b * (foldsAt(t, (0.8 * x - 0.6 * y) * 27 + 0.2, (0.6 * x + 0.8 * y) * 27 + 0.6, z * 27 + 0.4) - 0.5);
  if (c > 0) sum += 0.12 * c * (foldsAt(t, x * 88 + 0.9, (0.28 * y - 0.96 * z) * 88 + 0.3, (0.96 * y + 0.28 * z) * 88 + 0.7) - 0.5);
  return sum;
}
/** How far a wall stands out at a place toward its suns (half blocks): the front eats round what is thicker, and what is left stands in its own shadow, so it is drawn out along the light: towers on towers. */
function towersAt(x: number, y: number, z: number, s: number): number {
  const t = folded ?? grainTable();
  const long = 0.72;
  const along = (x * finger[0] + y * finger[1] + z * finger[2]) * long;
  const [px, py, pz] = [x - finger[0] * along, y - finger[1] * along, z - finger[2] * along];
  const cell = PHASE.pixel * Math.max(0.02, s);
  const [a, b, c] = [smooth(0.7, 2, 0.05 / cell), smooth(0.7, 2, 0.014 / cell), smooth(0.7, 2, 0.004 / cell)];
  let sum = 0;
  if (a > 0) sum += PHASE.towers[0] * a * (foldsAt(t, px * 1.3 + 0.2, py * 1.3 + 0.7, pz * 1.3 + 0.4) - 0.5);
  if (b > 0) sum += PHASE.towers[1] * b * (foldsAt(t, (0.6 * px + 0.8 * pz) * 4.6 + 0.1, py * 4.6 + 0.9, (0.6 * pz - 0.8 * px) * 4.6 + 0.5) - 0.5);
  if (c > 0) sum += PHASE.towers[2] * c * (foldsAt(t, (0.8 * px - 0.6 * py) * 15 + 0.3, (0.6 * px + 0.8 * py) * 15 + 0.8, pz * 15 + 0.6) - 0.5);
  return 2 * sum * PHASE.near;
}
`;
/** The look itself. */
const look = [
  [M, '/** The gas\'s own grain at a place, about -0.5 to 0.5;', `${NEW}\n/** The gas's own grain at a place, about -0.5 to 0.5;`],
  [M, 'export const SLABS = 14;', 'export const SLABS = 48;'],
  [M, '  const to = -b + half;\n', '  const to = Math.min(PHASE.to, -b + half);\n'],
  // (Nothing is empty where thin gas lies between the threads.)
  [M, '      if (off > reach) {', '      if (off > reach && PHASE.inside <= 0) {'],
  [M, '      const out = LOOK.fingers * greatest[0];\n      g = gasHere(', '      const out = LOOK.fingers * greatest[0] + (PHASE.near > 0 ? towersAt(x, y, z, s) : 0);\n      g = gasHere('],
  [M, '    if (g < LEAST_GAS && spread < LEAST_TORN) {', '    if (g < LEAST_GAS && spread < LEAST_TORN && PHASE.inside <= 0) {'],
  [M, '    counts = (s * s) / (s * s + NEAR * NEAR);', '    const close_ = NEAR * (1 - PHASE.inside) + 0.05 * PHASE.inside;\n    counts = (s * s) / (s * s + close_ * close_);\n    const finer = PHASE.near > 0 && !blast ? PHASE.near * finerAt(x, y, z, s) : 0;'],
  [M, '    const thick = g * Math.exp(LOOK.threads * walled);', '    const thick = g * Math.exp(LOOK.threads * (walled + finer));'],
  [M, '        const hollow = spread * Math.exp(LOOK.folds * fine);', `        // (The threads, and between them what they came out of: thin, soft, everywhere. It ends where the cloud does.)
        const rim = PHASE.inside > 0 ? smooth(0.95, 0.55, Math.sqrt(x * x + y * y + z * z)) : 0;
        const fills_ = PHASE.inside * rim * (PHASE.least + PHASE.between * Math.min(0.6, spread) / 0.3) * Math.exp(PHASE.drifts * greatest[0]);
        const hollow = spread * Math.exp(LOOK.folds * (1 - PHASE.calm * PHASE.inside) * (fine + 0.55 * finer)) + fills_;`],
  [M, '        haze = LOOK.haze * hollow * (1 - cold);\n      }', `        haze = LOOK.haze * hollow * (1 - cold);
      }
      if (PHASE.inside > 0 && !ember) {
        // (Dust in it, wherever it lies, hot or not: it is what is seen where nothing glows. It throws most of the light on the way it was going, so toward a hidden sun it is bright.)
        const rim = smooth(0.95, 0.55, Math.sqrt(x * x + y * y + z * z));
        haze += PHASE.inside * rim * PHASE.dust * (0.45 + 1.3 * Math.min(0.6, spread)) * Math.exp(PHASE.veils * (0.6 * greatest[0] + 0.7 * fine + 0.5 * finer)) * (1 - cold) * (0.921 / dust);
      }`],
  [M, '      sDust += stops;\n', `      let [thrown_, blue_] = [1, 1];
      if (PHASE.inside > 0 && cold < 0.5 && all > 0) {
        const g_ = PHASE.forward;
        let [sums_, weights_] = [0, 1e-9];
        for (let k_ = 0; k_ < v.lamps.length; k_ += 1) {
          if (!on[k_]) continue;
          const l_ = v.lamps[k_], [ax_, ay_, az_] = [l_.x - x, l_.y - y, l_.z - z], r2_ = ax_ * ax_ + ay_ * ay_ + az_ * az_ + 1e-6, w_ = l_.power / (r2_ + 0.06);
          const cos_ = (ax_ * dx + ay_ * dy + az_ * dz) / Math.sqrt(r2_);
          sums_ += (w_ * (1 - g_ * g_)) / Math.pow(1 + g_ * g_ - 2 * g_ * cos_, 1.5);
          weights_ += w_;
        }
        thrown_ = 1 + PHASE.inside * (PHASE.shine * (sums_ / weights_) - 1);
        blue_ = 1 + PHASE.inside * (PHASE.blue / LOOK.warm - 1);
      }
      sDust += stops;\n`],
  [M, '      sLit += stops * all * LOOK.light;', '      sLit += stops * all * LOOK.light * thrown_;'],
  [M, '* stops * all * (here[1] / here[0]) * LOOK.light;', '* stops * all * (here[1] / here[0]) * LOOK.light * thrown_ * blue_;'],
  [M, 'z - dz * back, g, dx, dy, dz);', 'z - dz * back, g, dx, dy, dz) * (PHASE.inside > 0 ? 1 - PHASE.inside * (1 - smooth(0.02, PHASE.skin, s)) : 1);'],
  [M, '    const out = v.kind === \'planetary\' ? 0 : LOOK.fingers * greatest[0];', '    const out = v.kind === \'planetary\' ? 0 : LOOK.fingers * greatest[0] + (PHASE.near > 0 ? towersAt(px, py, pz, PHASE.at) : 0);'],
  [M, '  const by = 0.007;\n', '  const by = PHASE.near > 0 ? 0.007 + (Math.max(0.0012, PHASE.pixel * PHASE.at * 1.5) - 0.007) * PHASE.near : 0.007;\n'],
  [M, '      const back = ds * (1 - (age - before) / (f - before));\n', '      const back = ds * (1 - (age - before) / (f - before));\n      PHASE.at = s;\n'],
  [M, '  const edge = Math.min(6, 1 /', '  const edge = Math.min(6 + (PHASE.edge - 6) * PHASE.inside, 1 /'],
  [K, 'const WHICH = scatter(', 'export const WHICH = scatter('],
];
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How much of the sky a cloud takes from so far off its middle (its own sizes): 0 to a half at its edge, on to all of it in its middle; and the two ways of being seen that go by it. */
const skyOf = (off) => (off > 0.98 ? (1 - Math.sqrt(1 - (0.98 / off) ** 2)) / 2 : 0.5 + 0.5 * (1 - off / 0.98));
const phaseAt = (off) => { const sky = skyOf(off); return { sky, near: smooth(0.045, 0.19, sky), inside: smooth(0.42, 0.72, sky) }; };
module.exports = { look, phaseAt, skyOf, smooth, M, K };
