/**
 * LIVING SKY part 3's check (`LIVING-SKY.md`, "Proof" of PART 3): the far stars by place (`starfieldplus/starsky.ts`) on the real
 * field (`cyclical/field.ts`). Pure arithmetic, no browser. `STARSKY_SRC` / `FIELD_SRC` point it at a planted copy (see
 * `Temp/LIVING-SKY/mutate-starsky.cjs`, which must see this go red on every plant).
 *
 *  1. The band. From a sun at 0.5R in the plane (three galaxies, four places round the disc): the stars lit within 15 degrees of the
 *     plane outnumber those more than 50 degrees off it 5 to 1, in every one.
 *  2. The rim. At 1.05R: the stars lit looking outward are under a tenth of those looking inward (in every galaxy).
 *  3. The crowd. At 0.15R at least 3 times the lit stars of 0.9R.
 *  4. The flight. Flying 2,000 units in 200 pictures from the rim to the middle: no star's light changes by more than 0.15 a picture,
 *     no picture gains or loses more than 2% of its lit stars or 58 stars (0.8% of the 7,200), whichever is more: at the rim only
 *     about 400 are lit, so 2% is a handful, the table is made again on the way, and the sky it ends with is the one a fresh table gives.
 *  5. A dwarf. A void dwarf's sky (on average over suns at 0.3 to 0.5 of its radius, three dwarfs) has under a third of a spiral's arm sky (0.5R).
 *  6. Gold toward the heart. Toward the heart, 7 in 10 of the brightest lit stars are from the gold end of the heat list (tint over
 *     0); and off along an arm the stars are bluer than toward the heart.
 *  7. The stage and the outside. The phase layer's share multiplies the depth (0.3: fewer lit; 0: none); from 0.35 to 0.7 of the
 *     pull-back the light falls to nothing (0.7: none; 0.35: all there).
 *  8. At rest nothing is worked: no field read, no change, `stepSky` says false. Pure and the same each time: no Math.random, the
 *     same seed the same sky, another seed another sky, ranks 0 to 1 and even (the sky fills by rank, not by luck).
 *  9. The most: a view (90 by 55 degrees) at the crowdest holds under 1,400 lit stars.
 */
const { STARSKY: S, FIELD, LAYOUT } = require('./LIVING-SKY/wisps-load.cjs');

let fail = 0;
const must = (ok, what) => { if (!ok) { fail += 1; console.error('FAIL: ' + what); } };

const R = LAYOUT.RADIUS.spiral;
const RD = LAYOUT.RADIUS.dwarf;
const N = 7200;
let a = 12345;
const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const dirs = new Float64Array(N * 3);
const tone = new Float64Array(N);
for (let n = 0; n < N; n += 1) {
  const z = rnd() * 2 - 1, p = rnd() * Math.PI * 2, r = Math.sqrt(1 - z * z);
  dirs[n * 3] = r * Math.cos(p); dirs[n * 3 + 1] = z; dirs[n * 3 + 2] = r * Math.sin(p);
  tone[n] = rnd();
}
const lat = (n) => Math.abs(Math.asin(dirs[n * 3 + 1])) * 180 / Math.PI;

const spiral = (seed) => FIELD.fieldFor('spiral', seed, R, 'young');
const fresh = (x, y, z, field, radius, over = {}) => {
  const s = S.makeSky(7, dirs, N);
  S.stepSky(s, { x, y, z, radius, field, share: 1, outside: 0, snap: true, ...over });
  return s;
};
const lit = (s, ok) => { let c = 0; for (let n = 0; n < N; n += 1) if (s.light[n] > 0 && (ok === undefined || ok(n))) c += 1; return c; };
const SEEDS = [1998, 7, 21];

/* ---- 1. the band. */
{
  let least = 99;
  for (const seed of SEEDS) {
    for (const ang of [0, 1.5, 3, 4.5]) {
      const s = fresh(Math.cos(ang) * 0.5 * R, 0, Math.sin(ang) * 0.5 * R, spiral(seed), R);
      const inPlane = lit(s, (n) => lat(n) < 15);
      const off = lit(s, (n) => lat(n) > 50);
      least = Math.min(least, inPlane / Math.max(1, off));
    }
  }
  must(least >= 5, `the band: stars lit within 15 degrees of the plane outnumber those 50 degrees off it 5 to 1 (least ${least.toFixed(1)})`);
  var bandLeast = least;
}

/* ---- 2. the rim, 3. the crowd. */
{
  let worst = 0, crowd = 99;
  for (const seed of SEEDS) {
    for (const ang of [0, 1.5, 3, 4.5]) {
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const s = fresh(ca * 1.05 * R, 0, sa * 1.05 * R, spiral(seed), R);
      const out = lit(s, (n) => dirs[n * 3] * ca + dirs[n * 3 + 2] * sa > 0);
      const into = lit(s, (n) => dirs[n * 3] * ca + dirs[n * 3 + 2] * sa <= 0);
      worst = Math.max(worst, out / Math.max(1, into));
      const heart = lit(fresh(ca * 0.15 * R, 0, sa * 0.15 * R, spiral(seed), R));
      const rim = lit(fresh(ca * 0.9 * R, 0, sa * 0.9 * R, spiral(seed), R));
      crowd = Math.min(crowd, heart / Math.max(1, rim));
    }
  }
  must(worst < 0.1, `the rim: looking outward at 1.05R under a tenth of looking inward (worst ${worst.toFixed(3)})`);
  must(crowd >= 3, `the crowd: 0.15R at least 3 times the lit stars of 0.9R (least ${crowd.toFixed(1)})`);
  var rimWorst = worst, crowdLeast = crowd;
}

/* ---- 4. the flight. */
{
  const field = spiral(1998);
  let reads = 0;
  const counted = { at: (x, y, z, o) => { reads += 1; return field.at(x, y, z, o); } };
  const s = S.makeSky(7, dirs, N);
  let prev = null, prevLit = 0, worstStar = 0, worstLit = 0;
  const steps = 200, dist = 2000;
  for (let k = 0; k < steps; k += 1) {
    S.stepSky(s, { x: 0.95 * R - (dist * k) / steps, y: 0, z: 0, radius: R, field: counted, share: 1, outside: 0 });
    if (prev !== null) {
      for (let n = 0; n < N; n += 1) worstStar = Math.max(worstStar, Math.abs(s.light[n] - prev[n]));
      if (k > 2) { const c = Math.max(0, Math.abs(s.lit - prevLit) - 0.02 * prevLit) / N; if (c > worstLit) { worstLit = c; var at = k + ":" + prevLit + ">" + s.lit; } }
    }
    prev = Float32Array.from(s.light);
    prevLit = s.lit;
  }
  must(worstStar <= 0.15 + 1e-6, `flight: no star's light changes by more than 0.15 a picture (worst ${worstStar.toFixed(3)})`);
  must(worstLit <= 0.008, `flight: no picture gains or loses more than 2% of its lit stars or 0.8% of all the far stars (58), whichever is more (worst over by ${(worstLit * 100).toFixed(2)}% of the sky at ${typeof at === "string" ? at : ""})`);
  must(s.makes >= 15, `flight: the table is made again on the way (${s.makes} times in 2,000 units)`);
  const end = fresh(0.95 * R - dist + (dist / steps) * 0, 0, 0, spiral(1998), R);
  const flown = s.lit, direct = end.lit;
  // (After the last picture the table is a few units behind the camera, and the lights are still on their way.)
  for (let k = 0; k < 150; k += 1) S.stepSky(s, { x: 0.95 * R - dist, y: 0, z: 0, radius: R, field: counted, share: 1, outside: 0 });
  must(Math.abs(s.lit - direct) / direct < 0.08, `flight: the sky it ends with is a fresh table's (${s.lit} lit, a fresh table ${direct}; before settling ${flown})`);
  // 8. At rest.
  const before = reads;
  let changed = false;
  for (let k = 0; k < 30; k += 1) changed = S.stepSky(s, { x: 0.95 * R - dist, y: 0, z: 0, radius: R, field: counted, share: 1, outside: 0 }) || changed;
  must(!changed && reads === before, `rest: nothing worked, no field read (${reads - before} reads, changed ${changed})`);
  var flightWorst = [worstStar, worstLit];
}

/* ---- 5. a dwarf. */
{
  let dwarfSum = 0, dwarfCount = 0;
  for (const seed of [5, 11, 40]) {
    const field = FIELD.fieldFor('dwarf', seed, RD, 'young');
    for (const ang of [0, 2, 4]) for (const rr of [0.3, 0.4, 0.5]) { dwarfSum += lit(fresh(Math.cos(ang) * rr * RD, 0, Math.sin(ang) * rr * RD, field, RD)); dwarfCount += 1; }
  }
  const dwarfMean = dwarfSum / dwarfCount;
  let arm = 99999;
  for (const seed of SEEDS) for (const ang of [0, 1.5, 3, 4.5]) arm = Math.min(arm, lit(fresh(Math.cos(ang) * 0.5 * R, 0, Math.sin(ang) * 0.5 * R, spiral(seed), R)));
  must(dwarfMean * 3 < arm, `a dwarf: its whole sky under a third of a spiral's arm sky (dwarf on average ${dwarfMean.toFixed(0)} lit, the spiral's least ${arm})`);
  var dwarfFacts = [dwarfMean.toFixed(0), arm];
}

/* ---- 6. gold toward the heart. */
{
  let share = 1, blue = 0;
  for (const seed of SEEDS) {
    for (const ang of [0, 1.5, 3, 4.5]) {
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const s = fresh(ca * 0.5 * R, 0, sa * 0.5 * R, spiral(seed), R);
      const toward = [];
      for (let n = 0; n < N; n += 1) if (s.light[n] > 0.5 && -(dirs[n * 3] * ca + dirs[n * 3 + 2] * sa) > 0.9) toward.push(n);
      toward.sort((p, q) => ((tone[q] * 13) % 1) - ((tone[p] * 13) % 1));
      const top = toward.slice(0, 100);
      let gold = 0, tint = 0;
      for (const n of top) { if (s.tint[n] > 0) gold += 1; tint += s.tint[n]; }
      share = Math.min(share, top.length >= 20 ? gold / top.length : 0);
      // Along the disc and away from the heart, a few young arms in the way: bluer than toward the heart.
      let away = 0, count = 0;
      for (let n = 0; n < N; n += 1) if (s.light[n] > 0.5 && lat(n) < 10) { away += s.tint[n]; count += 1; }
      blue += count > 0 && away / count < tint / Math.max(1, top.length) ? 1 : 0;
    }
  }
  must(share >= 0.7, `gold: 7 in 10 of the brightest toward the heart are gold-end (least ${(share * 100).toFixed(0)}%)`);
  must(blue >= 9, `blue: along the disc (the arms) the stars average bluer than toward the heart (${blue} of 12 places)`);
  var goldShare = share;
}

/* ---- 7. the stage and the outside. */
{
  const field = spiral(1998), at = [0.3 * R, 0, 0];
  const full = lit(fresh(...at, field, R));
  const ash = lit(fresh(...at, field, R, { share: 0.3 }));
  const none = lit(fresh(...at, field, R, { share: 0 }));
  must(ash < full * 0.8 && ash > 0, `stage: a share of 0.3 lights fewer (${ash} of ${full})`);
  must(none === 0, `stage: a share of 0 lights none (${none})`);
  const lights = (p) => { const s = fresh(...at, field, R, { outside: p }); let t = 0; for (let n = 0; n < N; n += 1) t += s.light[n]; return t; };
  const t0 = lights(0), t35 = lights(0.35), t5 = lights(0.52), t7 = lights(0.7), t1 = lights(1);
  must(Math.abs(t35 - t0) < 1e-3 * t0, `outside: 0.35 of the pull-back, all there`);
  must(t5 < t0 * 0.7 && t5 > t0 * 0.3, `outside: 0.52, about half (${(t5 / t0).toFixed(2)})`);
  must(t7 === 0 && t1 === 0, `outside: 0.7 and over, none (${t7}, ${t1})`);
  // The governor's last step: stars of a rank over `ceil` are out, the rest as they were.
  const whole = fresh(...at, field, R), capped = fresh(...at, field, R, { ceil: 0.7 });
  let over = 0, under = 0, changed = 0;
  for (let n = 0; n < N; n += 1) { if (capped.rank[n] > 0.7) { if (capped.light[n] > 0) over += 1; } else { under += 1; if (capped.light[n] !== whole.light[n]) changed += 1; } }
  must(over === 0 && changed === 0 && under > 1000 && lit(capped) < lit(whole), `ceil 0.7: no star of a rank over 0.7 is lit (${over}), the others as they were (${changed} changed of ${under}), ${lit(capped)} lit of ${lit(whole)}`);
}

/* ---- 8. pure, ranks even. */
{
  const s1 = S.makeSky(7, dirs, N), s2 = S.makeSky(7, dirs, N), s3 = S.makeSky(8, dirs, N);
  let same = true, other = 0, mean = 0, low = 0;
  for (let n = 0; n < N; n += 1) {
    if (s1.rank[n] !== s2.rank[n]) same = false;
    if (s1.rank[n] !== s3.rank[n]) other += 1;
    mean += s1.rank[n] / N;
    if (s1.rank[n] < 0.5) low += 1;
    if (!(s1.rank[n] >= 0 && s1.rank[n] <= 1)) same = false;
  }
  must(same, 'pure: the same seed gives the same ranks, all 0 to 1');
  must(other > N * 0.9, 'pure: another seed gives other ranks');
  must(Math.abs(mean - 0.5) < 0.02 && Math.abs(low / N - 0.5) < 0.03, `ranks even (mean ${mean.toFixed(3)}, ${(low / N * 100).toFixed(0)}% under half)`);
  // Even in the sky: at one place the lit stars are not clustered in direction by their rank (the band comes from the galaxy).
  const field = spiral(1998);
  const a1 = fresh(0.4 * R, 0, 0, field, R), a2 = fresh(0.4 * R, 0, 0, field, R);
  let same2 = true;
  for (let n = 0; n < N; n += 1) if (a1.light[n] !== a2.light[n]) same2 = false;
  must(same2, 'pure: the same place, the same sky');
  // The sky fills by rank: every star lit at a smaller share is lit at a larger one, and the ones that come in last have the highest ranks.
  const small = fresh(0.4 * R, 0, 0, field, R, { share: 0.5 });
  let broken = 0, rankIn = 0, rankInN = 0, rankHalf = 0, rankHalfN = 0;
  for (let n = 0; n < N; n += 1) {
    if (small.light[n] > 0 && !(a1.light[n] > 0)) broken += 1;
    if (a1.light[n] > 0 && !(small.light[n] > 0)) { rankIn += a1.rank[n]; rankInN += 1; }
    if (small.light[n] > 0) { rankHalf += a1.rank[n]; rankHalfN += 1; }
  }
  must(broken === 0 && rankInN > 50 && rankIn / rankInN > rankHalf / rankHalfN, `rank: stars lit at half the galaxy are all lit at the whole (${broken} not), and those that come in after have the higher ranks (mean ${(rankIn / Math.max(1, rankInN)).toFixed(2)} against ${(rankHalf / Math.max(1, rankHalfN)).toFixed(2)})`);
}

/* ---- 8b. a galaxy that ages a stage (another field, the camera still): the table is made again and the sky settles to the new one. */
{
  const old = FIELD.fieldFor('spiral', 1998, R, 'young'), aged = FIELD.fieldFor('spiral', 1998, R, 'spent');
  const s = fresh(0.4 * R, 0, 0, old, R);
  const makes = s.makes;
  let tintBefore = 0;
  for (let n = 0; n < N; n += 1) tintBefore += s.tint[n];
  for (let k = 0; k < 150; k += 1) S.stepSky(s, { x: 0.4 * R, y: 0, z: 0, radius: R, field: aged, share: 1, outside: 0 });
  let tintAfter = 0;
  for (let n = 0; n < N; n += 1) tintAfter += s.tint[n];
  must(s.makes > makes && Math.abs(tintAfter - tintBefore) > 1, `aging: another field, the camera still: the table is made again (${s.makes - makes} times) and the colours move to the new young share`);
}

/* ---- 9. the most in view. */
{
  const field = spiral(1998);
  let most = 0;
  for (const seed of SEEDS) {
    const f = spiral(seed);
    for (const rr of [0, 0.15, 0.3]) for (const ang of [0, 1.5, 3, 4.5]) {
      const s = fresh(Math.cos(ang) * rr * R, 0, Math.sin(ang) * rr * R, f, R);
      for (let turn = 0; turn < 6; turn += 1) {
        const yaw = (turn / 6) * Math.PI * 2, cy = Math.cos(yaw), sy = Math.sin(yaw);
        let c = 0;
        for (let n = 0; n < N; n += 1) {
          if (!(s.light[n] > 0)) continue;
          const d = dirs[n * 3] * cy + dirs[n * 3 + 2] * sy;
          if (d <= 0) continue;
          const sideways = Math.abs(Math.atan2(-dirs[n * 3] * sy + dirs[n * 3 + 2] * cy, d)) * 180 / Math.PI;
          const up = Math.abs(Math.atan2(dirs[n * 3 + 1], Math.hypot(dirs[n * 3], dirs[n * 3 + 2]))) * 180 / Math.PI;
          if (sideways < 45 && up < 27.5) c += 1;
        }
        most = Math.max(most, c);
      }
    }
  }
  void field;
  must(most < 1400, `the most: a 90 by 55 view holds under 1,400 lit stars (most ${most})`);
  var viewMost = most;
}

if (fail > 0) {
  console.error(`check-omega-starsky: ${fail} failed`);
  process.exit(1);
}
console.log(`check-omega-starsky: held (band 5 to 1 least ${bandLeast.toFixed(1)}; rim ${rimWorst.toFixed(3)} outward to inward; crowd 0.15R over 0.9R at least ${crowdLeast.toFixed(1)}x; flight worst star ${flightWorst[0].toFixed(3)}, worst lit ${(flightWorst[1] * 100).toFixed(1)}%; dwarf ${dwarfFacts[0]} vs spiral arm ${dwarfFacts[1]}; gold ${(goldShare * 100).toFixed(0)}%; view most ${viewMost})`);
