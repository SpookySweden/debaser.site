import { seeded } from '../starfieldplus/universe';
import { armAngle, armsOf, BAR, LY_PER_UNIT, RADIUS, type Arms, type Kind } from './layout';
import type { Form } from './form-look';
import type { Stage } from './phase-layer';

/**
 * LIVING SKY part 1 (OMEGA-STRUCTURE's LIVING-SKY.md; Luke, 2026-12-11: "nebula should be a variable controlled by the
 * surroundings, rather than a setting ... i think the same should honestly go for sytem density and far stars"): the one hidden
 * map of a galaxy. `fieldOf(kind, seed, radius, arms, stage)` gives `at(x, y, z)`: how thick the old STARS lie there, how much lit
 * GAS, how much dark DUST, and how much of the gas is YOUNG (suns being born), each 0 to 1, with the arm's own bump (`arm`) for
 * the place words. The clouds, the suns and the far stars all read this one map, so they agree everywhere and none of them
 * needs a slider.
 *
 * PORTABLE: pure and seeded, no clock, no browser, no DOM: the same numbers on every machine for the same kind, seed, radius,
 * arms and stage. It never writes its inputs. It reads only `layout.ts`'s `armAngle` / `spurAngle` (the one winding the
 * systems, the grains and the clouds already share), so the map's arms ARE the galaxy's arms.
 *
 * Units are the galaxy's own, as `layout.ts`: x and z the disc's plane, y up, the middle at the origin, `radius` the radius
 * as built (a kind's own `RADIUS` at scale 1). Cost: nothing a frame (the later parts read it while building, or a few
 * hundred times a picture); one read is about one `atan2`, a `log` and a few `exp` for each arm.
 *
 * What is here is the design's starting values: they are TUNED ON THE MAP SHEET (`scripts/omega-field-sheet.cjs`) before any
 * later part reads them. Where this differs from the design text, the line says why.
 */

/** One read: four numbers 0 to 1, and the arm's bump (0 between arms, 1 on an arm's line; always 0 for a dwarf or a giant). */
export type FieldAt = { stars: number; gas: number; dust: number; young: number; arm: number };

/** What of a read is wanted: `gas` alone, or what the `sky`'s stars ask (stars, gas, young). The rest of `out` is then left as it was. None given: all of it. */
export type FieldAsked = 'gas' | 'sky';

/** A galaxy's field. `radius` and `kind` as given; `at` writes into `out` when one is handed in (no garbage in a hot loop). */
export type Field = {
  kind: Kind;
  seed: number;
  radius: number;
  stage: Stage;
  at: (x: number, y: number, z: number, out?: FieldAt, only?: FieldAsked) => FieldAt;
  /** Arm `arm`'s lump 0.15 to 1 at radius `r` (a spiral's: where along the arm the gas is rich or poor; 1 for a dwarf or a giant, which have none). */
  lump: (arm: number, r: number) => number;
  /** No place in it has more gas than this. */
  gasMost: number;
  /** GALAXIES THAT LIVE: the shape it is read through (`form-field.ts`; none: what it grows to). */
  form?: Form;
};

/** The numbers the map is built from. Widths are shares of the radius, lengths in units. */
export const FIELD = {
  /** The old stars' arm bump, and the gas's: stars lie in a wide band, gas in a narrow one (so gas is several times denser in an arm, stars a third). */
  armWide: 0.09,
  armNarrow: 0.05,
  /** How much of the disc's stars is the arm's: stars are wide and gentle, a gap holds half of an arm's (the gas's gap holds an eighth). */
  starsLift: 0.5,
  /** Where the stars end: whole to this share of the radius, none at the next (a galaxy has an edge; a giant's is round). */
  starsEdge: 1.05,
  starsOut: 1.6,
  /** The gas left between the arms (the rest, up to 1, is the arm's). */
  flat: 0.12,
  /** Dust sits on the arm's INNER edge and the young gas on its OUTER: how far sideways from the gas's line, as shares of the radius (the design's 0.06 and 0.04 radians of the arm's angle, which `clouds.ts` turns its dark ones by, is 20 or so units: too little to tell apart from the gas). */
  dustShift: 0.035,
  youngShift: -0.03,
  /** How far along an arm one stretch of lump lasts, as a share of the radius (the arm's length, not its radius), and the least a lump leaves. */
  lumpLength: 0.15,
  lumpLeast: 0.15,
  /** How quickly the sky's stars thin with height (units), and the gas's. */
  starsHeight: 260,
  gasHeight: 90,
  /** Where the middle's gas has gone, as shares of the radius: none inside the first, whole by the second. */
  clearFrom: 0.1,
  clearTo: 0.24,
  /** The disc's stars fall as `exp(-r / this R)`; the gas's as `exp(-(r / this R)^2)` (flatter than the stars: gas is a thinner sheet reaching out). */
  starsScale: 0.3,
  gasScale: 0.9,
  /** Where the gas is gone: from R, whole at R times this. */
  gasEdge: 1.15,
  /** The giant's stars fall as `exp(-d / this R)` in every direction. */
  giantScale: 0.35,
  /** A dwarf's: how thick its smear of stars, and of gas, is across (units at scale 1), how many of the stars a dwarf has against a spiral's. */
  dwarfStars: 330,
  dwarfGas: 230,
  dwarfShare: 0.35,
} as const;

/** What the kind does to the gas, and what the stage does (a spiral young is the whole; spent a twelfth). */
export const KIND_GAS: Readonly<Record<Kind, number>> = { spiral: 1, dwarf: 1.2, giant: 0.12 };
export const STAGE_GAS: Readonly<Record<Stage, number>> = { unlit: 1, young: 1, burning: 0.8, fading: 0.4, spent: 0.12, swallowed: 0 };
/** Young gas: suns being born. Gone from fading on. */
export const STAGE_YOUNG: Readonly<Record<Stage, number>> = { unlit: 0, young: 1, burning: 0.5, fading: 0, spent: 0, swallowed: 0 };
/** Dust outlasts the stage: never under this share of its young self. */
export const DUST_KEEPS = 0.5;

/**
 * LIVING SKY part 2: how much of its young gas, and of its young (blue) gas, a galaxy has along its life, eased from stage to
 * stage through `STAGE_GAS` and `STAGE_YOUNG` (each held at the middle of its stage's age band), so no cloud pops at a stage's
 * turn. Points: [age, share], the age as `fate.ts` gives it (young to 0.25, burning to 0.6, fading to 1, spent 1).
 */
const GAS_LINE: ReadonlyArray<readonly [number, number]> = [[0, 1], [0.125, 1], [0.425, STAGE_GAS.burning], [0.8, STAGE_GAS.fading], [1, STAGE_GAS.spent]];
const YOUNG_LINE: ReadonlyArray<readonly [number, number]> = [[0, 1], [0.125, 1], [0.425, STAGE_YOUNG.burning], [0.6, STAGE_YOUNG.fading], [1, 0]];
const along = (line: ReadonlyArray<readonly [number, number]>, p: number): number => {
  for (let n = 1; n < line.length; n += 1) {
    const [p1, s1] = line[n];
    if (p <= p1) {
      const [p0, s0] = line[n - 1];
      return s0 + (s1 - s0) * clamp01((p - p0) / Math.max(1e-9, p1 - p0));
    }
  }
  return line[line.length - 1][1];
};
/** The gas and young gas left at this stage and `age` (0 to 1 along the lit life; an odd number reads as its stage's start). */
export function gasShares(stage: Stage, age: number): { gas: number; young: number } {
  if (stage === 'unlit') return { gas: STAGE_GAS.unlit, young: STAGE_YOUNG.unlit };
  if (stage === 'swallowed') return { gas: STAGE_GAS.swallowed, young: STAGE_YOUNG.swallowed };
  const start = stage === 'burning' ? 0.25 : stage === 'fading' ? 0.6 : stage === 'spent' ? 1 : 0;
  const p = Number.isFinite(age) ? clamp01(age) : start;
  return { gas: along(GAS_LINE, p), young: along(YOUNG_LINE, p) };
}
/**
 * The same as values the galaxy's knobs carry to STARFIELDPLUS's drawing (`gasShare`, `youngShare`; not knobs: no row shows
 * them, and a galaxy with none has all its gas). `nebulae.ts`'s `cloudsAt` reads them.
 */
export function gasValues(stage: Stage, age: number): { gasShare: number; youngShare: number } {
  // (An unlit galaxy has all its gas, but no sun yet to light it: no cloud is seen, as the phase layer has it.)
  if (stage === 'unlit') return { gasShare: 0, youngShare: 0 };
  const { gas, young } = gasShares(stage, age);
  return { gasShare: gas, youngShare: young };
}

/** How close a sun is to be counted in the readout's `N SUNS NEAR` (units). */
export const SUNS_NEAR_WITHIN = 700;

const TAU = Math.PI * 2;
const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const wrap = (d: number): number => d - TAU * Math.round(d / TAU);
/** A bump this far down (a power of e, times 1 at the most) is under half the last place of the least it is ever added to (0.00055). */
const NOTHING = -46;
/** Counted for the check (`Temp/check-omega-flight.cjs`): how often any field was read. */
export const FIELD_READS = { is: 0 };

/** One arm (or spur) as the map reads it. */
type Line = {
  /** `armAngle`'s arm index, and the spur it is (undefined for an arm). */
  arm: number;
  spur: number;
  tan: number;
  sin: number;
  from: number;
  to: number;
  bright: number;
  /** The along-the-arm lumps: seeded smooth numbers 0 to 1, one at each stretch. */
  lumps: Float32Array;
  /** Its angle (`armAngle`, `spurAngle`), the parts that are the same everywhere: where it starts, how fast it winds, how it wanders; a spur's root. */
  start: number;
  winds: number;
  wander: number;
  root: number;
};

/** The lumps of one arm: seeded, one at each knot, read smoothly between. */
function lumpsFor(seed: number, arm: number, count: number): Float32Array {
  const random = seeded((seed ^ 0x2c1b3c6d ^ Math.imul(arm + 1, 0x9e3779b1)) >>> 0);
  const out = new Float32Array(count);
  // In blocks of four, each knot in its own quarter of 0 to 1 (shuffled): an arm cannot be all poor or all rich by luck, only by stretches.
  for (let n = 0; n < count; n += 4) {
    const quarter = [0, 1, 2, 3];
    for (let i = 3; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [quarter[i], quarter[j]] = [quarter[j], quarter[i]];
    }
    for (let i = 0; i < 4 && n + i < count; i += 1) out[n + i] = (quarter[i] + random()) / 4;
  }
  return out;
}

/** A lump value 0 to 1 at stretch position `s` of table `t`, smooth between the knots, then spread so a third of an arm is poor. */
function lumpAt(t: Float32Array, s: number): number {
  const i = Math.min(t.length - 2, Math.max(0, Math.floor(s)));
  const f = smooth(0, 1, Math.min(1, Math.max(0, s - i)));
  const u = t[i] + (t[i + 1] - t[i]) * f;
  return FIELD.lumpLeast + (1 - FIELD.lumpLeast) * smooth(0.25, 0.65, u);
}

/** The dwarf's smear and the dwarf's seed draw: `layout.ts` turns it by its first draw of `seed ^ 0x51ed270b` (the same draw here). */
function smearTurnOf(seed: number): number {
  return seeded((seed ^ 0x51ed270b) >>> 0)() * TAU;
}

/** A smooth ragged number 0.15 to 1 over the plane for a dwarf's or a giant's gas (they have no arms to lump along). */
function raggedOf(seed: number, radius: number): (x: number, z: number) => number {
  const random = seeded((seed ^ 0x7a31c5e9) >>> 0);
  const wave = 1 / (0.5 * radius);
  const p = [0, 1, 2, 3].map(() => (0.6 + random()) * wave);
  const turn = [0, 1, 2, 3].map(() => random() * TAU);
  const angle = [random() * TAU, random() * TAU];
  const [c0, s0, c1, s1] = [Math.cos(angle[0]), Math.sin(angle[0]), Math.cos(angle[1]), Math.sin(angle[1])];
  return (x, z) => {
    const a = Math.sin(p[0] * (x * c0 + z * s0) + turn[0]) * Math.sin(p[1] * (z * c0 - x * s0) + turn[1]);
    const b = Math.sin(p[2] * (x * c1 + z * s1) + turn[2]) * Math.sin(p[3] * (z * c1 - x * s1) + turn[3]);
    return FIELD.lumpLeast + (1 - FIELD.lumpLeast) * smooth(-0.5, 0.3, (a + b) * 0.5);
  };
}

/**
 * Galaxy `seed`'s field. `radius` as built, `arms` from `armsOf(kind, seed)`, `stage` the galaxy's stage in the cycle (an odd
 * one is read as the first, `young`: the whole).
 */
export function fieldOf(kind: Kind, seed: number, radius: number, arms: Arms, stage: Stage): Field {
  const R = radius;
  const g = radius / RADIUS[kind];
  const stageGas = STAGE_GAS[stage] ?? 1;
  const stageYoung = STAGE_YOUNG[stage] ?? 0;
  const gasKind = KIND_GAS[kind];
  const wideW = FIELD.armWide * R;
  const narrowW = FIELD.armNarrow * R;
  const lumpW = 0.15 * R;
  const bulgeW = 0.12 * R;
  const stretch = arms.bar > 0 ? BAR.stretch : 1;
  const barCos = Math.cos(arms.turn);
  const barSin = Math.sin(arms.turn);

  // The arms and the spurs, as lines the map reads.
  const lines: Line[] = [];
  if (kind === 'spiral') {
    const sections = 40;
    for (let k = 0; k < arms.arms; k += 1) {
      const look = arms.each[k];
      const pitch = ((look?.pitch ?? arms.pitch) * Math.PI) / 180;
      const from = (arms.bar > 0 ? arms.bar * RADIUS.spiral : 400) * g;
      lines.push({ arm: k, spur: -1, tan: Math.tan(pitch), sin: Math.sin(pitch), from, to: (look?.reach ?? 1) * R, bright: look?.bright ?? 1, lumps: lumpsFor(seed, k, sections), start: arms.turn + (k * Math.PI * 2) / arms.arms, winds: Math.tan(((look === undefined ? arms.pitch : look.pitch) * Math.PI) / 180), wander: look?.wander ?? 0, root: 0 });
    }
    arms.spurs.forEach((s, n) => {
      const pitch = (s.pitch * Math.PI) / 180;
      const parent = lines[s.arm];
      lines.push({ arm: s.arm, spur: n, tan: Math.tan(pitch), sin: Math.sin(pitch), from: s.from * g, to: (s.from + s.length) * g, bright: 0.6 * (parent?.bright ?? 1), lumps: parent?.lumps ?? lumpsFor(seed, s.arm, sections), start: armAngle(arms, s.arm, s.from * g, g), winds: Math.tan((s.pitch * Math.PI) / 180), wander: 0, root: s.from * g });
    });
  }
  const ragged = kind === 'spiral' ? null : raggedOf(seed, R);
  const smear = smearTurnOf(seed);
  const smearCos = Math.cos(smear);
  const smearSin = Math.sin(smear);

  /** A dwarf's smear of stars or gas at (x, z): thick at one end (as the layout's `t` runs), a bend in it, width `w`. */
  const smearAt = (x: number, z: number, w: number): number => {
    const u = x * smearCos + z * smearSin;
    const v = z * smearCos - x * smearSin;
    const t = u / (1100 * g);
    const tc = Math.max(-1, Math.min(1, t));
    const across = (v - 300 * tc * tc * g) / (w * g);
    const end = Math.max(0, Math.abs(t) - 1) / 0.35;
    return Math.exp(-across * across - end * end) * (0.35 + 0.65 * smooth(-1, 1, tc));
  };

  // (Where every arm is measured from: `armAngle`'s own.)
  const armFrom = arms.bar > 0 ? arms.bar * RADIUS.spiral * g : 400 * g;
  const [wide2, narrow2, lump2] = [wideW * wideW, narrowW * narrowW, lumpW * lumpW];
  const [dustOff, youngOff] = [FIELD.dustShift * R, FIELD.youngShift * R];

  const at = (x: number, y: number, z: number, out?: FieldAt, only?: FieldAsked): FieldAt => {
    const o = out ?? { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
    FIELD_READS.is += 1;
    const [starry, dusty] = [only !== 'gas', only === undefined];
    const r = Math.hypot(x, z);
    const ay = Math.abs(y);
    const vertical = Math.exp(-ay / FIELD.gasHeight);
    const outer = 1 - smooth(R, FIELD.gasEdge * R, r);
    let stars = 0;
    let armBump = 0;
    // The three gas lines (gas, dust, young): their arm part, and the lumps along the arms.
    let nGas = 0;
    let nDust = 0;
    let nYoung = 0;
    let lump = 1;
    let sky = 1;
    let bulge = 0;

    if (kind === 'spiral') {
      const u = x * barCos + z * barSin;
      const v = z * barCos - x * barSin;
      bulge = Math.exp(-((u / stretch) * (u / stretch) + v * v + 4 * y * y) / (bulgeW * bulgeW));
      const th = Math.atan2(z, x);
      let wide = 0;
      // The lump here is the arms' lumps blended by how near each arm is (smooth between two arms); far from every arm, a middling 0.55.
      let wLump = 0.55e-3;
      let wSum = 1e-3;
      let logged = false;
      let log = 0;
      for (let n = 0; n < lines.length; n += 1) {
        const l = lines[n];
        if (r < l.from * 0.85 || r > l.to + 0.1 * R) continue;
        // The arm's own brightness thins its stars as `layout.ts` does; its gas only a little (a dim arm's gas is still an arm's, 4 times the gap's).
        const alive = smooth(0.85 * l.from, 1.15 * l.from, r) * (1 - smooth(l.to, l.to + 0.1 * R, r));
        if (alive === 0) continue;
        // (`armAngle` and `spurAngle`, with what is the same everywhere worked out once, and every arm's one logarithm.)
        let a: number;
        if (l.spur < 0) {
          if (!logged) [logged, log] = [true, Math.log(r / armFrom)];
          a = l.start + log / l.winds + l.wander * Math.sin(2.6 * log);
        } else a = l.start + Math.log(Math.max(r, l.from) / l.root) / l.winds;
        const d = wrap(th - a);
        // How far to the side of the arm this point is: a turn of the angle at this radius times the sine of the arm's pitch.
        const side = r * l.sin * d;
        const gas = alive * (0.6 + 0.4 * l.bright);
        const side2 = -(side * side);
        if (starry) {
          const w0 = alive * l.bright * Math.exp(side2 / wide2);
          if (w0 > wide) wide = w0;
        }
        // (Under `NOTHING` a bump is lost in the last place of what it is added to: not worked out.)
        if (side2 / narrow2 > NOTHING) {
          const g0 = gas * Math.exp(side2 / narrow2);
          if (g0 > nGas) nGas = g0;
        }
        if (dusty) {
          const e = side - dustOff;
          const d0 = gas * Math.exp(-(e * e) / narrow2);
          if (d0 > nDust) nDust = d0;
        }
        if (starry) {
          const e = -((side - youngOff) * (side - youngOff)) / narrow2;
          if (e > NOTHING) {
            const y0 = gas * Math.exp(e);
            if (y0 > nYoung) nYoung = y0;
          }
        }
        if (side2 / lump2 <= NOTHING) continue;
        const weight = alive * Math.exp(side2 / lump2);
        wLump += weight * lumpAt(l.lumps, (Math.max(0, r - l.from) / l.sin) / (FIELD.lumpLength * R));
        wSum += weight;
      }
      lump = wLump / wSum;
      armBump = wide;
      if (starry) {
        const disc = Math.exp(-r / (FIELD.starsScale * R));
        stars = bulge + disc * (1 - FIELD.starsLift + FIELD.starsLift * wide);
        sky = Math.exp(-ay / FIELD.starsHeight);
      }
    } else if (kind === 'giant') {
      if (starry) stars = Math.exp(-Math.hypot(x, y, z) / (FIELD.giantScale * R));
      lump = (ragged as (x: number, z: number) => number)(x, z);
      nGas = 0.3;
      nDust = 0.3;
      nYoung = 0.3;
      bulge = Math.exp(-(x * x + z * z + 4 * y * y) / (bulgeW * bulgeW));
    } else {
      if (starry) {
        const along = smearAt(x, z, FIELD.dwarfStars);
        stars = FIELD.dwarfShare * along;
        sky = Math.exp(-ay / 180);
      }
      lump = (ragged as (x: number, z: number) => number)(x, z);
      const body = smearAt(x, z, FIELD.dwarfGas);
      nGas = body;
      nDust = body;
      nYoung = body;
    }

    // The gas sheet: thin, flat, reaching out, none in the middle (burnt or blown away), gone past the edge.
    const sheet = Math.exp(-((r / (FIELD.gasScale * R)) ** 2)) * outer * vertical * gasKind;
    const centre = kind === 'dwarf' ? 1 : smooth(FIELD.clearFrom * R, FIELD.clearTo * R, r) * (1 - bulge);
    const body = sheet * centre * lump;
    const flat = kind === 'dwarf' ? 0 : FIELD.flat;
    const arm = (n: number): number => (kind === 'dwarf' ? n : flat + (1 - flat) * n);
    o.gas = clamp01(body * arm(nGas) * stageGas);
    if (!starry) return o;
    const edge = 1 - smooth(FIELD.starsEdge * R, FIELD.starsOut * R, kind === 'giant' ? Math.hypot(x, y, z) : r);
    o.stars = clamp01(stars * sky * edge);
    o.young = clamp01(body * arm(nYoung) * stageYoung);
    if (!dusty) return o;
    o.dust = clamp01(body * arm(nDust) * Math.max(stageGas, DUST_KEEPS));
    o.arm = clamp01(armBump);
    return o;
  };

  const lump = (arm: number, r: number): number => {
    const l = lines[arm];
    return l === undefined || l.spur >= 0 ? 1 : lumpAt(l.lumps, Math.max(0, r - l.from) / l.sin / (FIELD.lumpLength * R));
  };

  // (A giant's gas has no arms: `at`'s 0.3 of the way from the gaps' to an arm's.)
  const gasMost = clamp01(gasKind * stageGas * (kind === 'giant' ? FIELD.flat + (1 - FIELD.flat) * 0.3 : 1) * 1.0001);
  return { kind, seed, radius, stage, at, lump, gasMost };
}

/** A field per galaxy, kept (building one is the lumps' tables and a few arrays: cheap, but not for every sun of a loop). */
const KEPT = new Map<string, Field>();
/** The field of galaxy `seed` of `kind` as built (radius as built; its own arms from `armsOf`), at `stage`: kept, so asking again is a lookup. */
export function fieldFor(kind: Kind, seed: number, radius: number, stage: Stage): Field {
  const key = `${kind}|${seed}|${radius}|${stage}`;
  let f = KEPT.get(key);
  if (f === undefined) {
    if (KEPT.size >= 48) KEPT.delete(KEPT.keys().next().value as string);
    f = fieldOf(kind, seed, radius, armsOf(kind, seed), stage);
    KEPT.set(key, f);
  }
  return f;
}

const SCRATCH: FieldAt = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
/** How thick the old stars lie at a point, 0 to 1: a sun's crowding (what CRASH MARKS reads at a system's sun). Pure; allocates nothing. */
export function starsAt(field: Field, x: number, y: number, z: number): number {
  return field.at(x, y, z, SCRATCH).stars;
}

/** The galaxy's systems near a point: how many within `SUNS_NEAR_WITHIN`, and the nearest one's distance in light-years (null: no systems). */
export function sunsNear(systems: readonly { x: number; y: number; z: number }[], x: number, y: number, z: number): { suns: number; nearestLy: number | null } {
  let suns = 0;
  let best = Infinity;
  for (const s of systems) {
    const d = Math.hypot(s.x - x, s.y - y, s.z - z);
    if (d < 1e-6) continue; // the sun you are at is not near you
    if (d <= SUNS_NEAR_WITHIN) suns += 1;
    if (d < best) best = d;
  }
  return { suns, nearestLy: Number.isFinite(best) ? best * LY_PER_UNIT : null };
}

/** A distance in light-years for the place words: whole under 1,000, two figures with commas from there (`61 LY`, `1,400 LY`). */
function lightYears(ly: number): string {
  if (ly < 1000) return `${Math.round(ly)} LY`;
  const step = 10 ** (Math.floor(Math.log10(ly)) - 1);
  return `${(Math.round(ly / step) * step).toLocaleString('en-US')} LY`;
}

/** What the gas is, in a word: from none to thick. The edges are the sheet's own (gas tops out near 0.8 in a rich arm). */
export const GAS_WORDS: ReadonlyArray<readonly [number, string]> = [
  [0.04, 'NO GAS'],
  [0.18, 'THIN GAS'],
  [0.42, 'GAS'],
  [Infinity, 'THICK GAS'],
];

/**
 * The place, in words, for the readout while resting: `IN AN ARM · THICK GAS · 9 SUNS NEAR`, `BETWEEN ARMS · THIN GAS · 2 SUNS
 * NEAR`, `THE HEART'S COURT · NO GAS · SKY FULL`, `OUTSKIRTS · ALONE · NEAREST SUN 61 LY`. Plain words, no art. `near` is
 * `sunsNear`'s answer (leave it out and the line has the place and the gas only).
 */
export function placeWords(field: Field, x: number, y: number, z: number, near?: { suns: number; nearestLy: number | null }): string {
  const R = field.radius;
  const here = field.at(x, y, z);
  const rel = Math.hypot(x, z) / R;
  const out = field.kind === 'dwarf' ? here.stars < 0.01 && here.gas < 0.01 : rel > 1.05 || Math.abs(y) > 0.35 * R;
  const heart = field.kind !== 'dwarf' && rel < 0.1 && Math.abs(y) < 0.1 * R;
  const parts: string[] = [];
  let place: string;
  if (out) place = 'OUTSKIRTS';
  else if (heart) place = "THE HEART'S COURT";
  else if (field.kind === 'dwarf') place = 'IN A DWARF';
  else if (field.kind === 'giant') place = 'IN A GIANT';
  else place = here.arm >= 0.5 ? 'IN AN ARM' : here.arm < 0.2 ? 'BETWEEN ARMS' : "ON AN ARM'S EDGE";
  parts.push(place);
  parts.push((GAS_WORDS.find(([top]) => here.gas < top) as readonly [number, string])[1]);
  if (heart && here.stars >= 0.7) parts.push('SKY FULL');
  else if (near) {
    if (near.suns > 0) parts.push(`${near.suns} ${near.suns === 1 ? 'SUN' : 'SUNS'} NEAR`);
    else {
      parts.push('ALONE');
      if (near.nearestLy !== null) parts.push(`NEAREST SUN ${lightYears(near.nearestLy)}`);
    }
  }
  return parts.join(' · ');
}
