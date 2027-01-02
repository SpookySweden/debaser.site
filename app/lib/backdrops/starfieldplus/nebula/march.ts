/**
 * NEBULAE, LOOKED AT (`./volume.ts` made them): what one line of sight goes through in one nebula, from anywhere, outside it or in
 * it: WHAT IS THERE, in slabs from the nearest to the farthest, in the words every layer reads (`../../seeing/matter.ts`). No colour
 * is chosen here and no layer is asked for: `seeing/layers.ts` does the looking (Luke, 2026-12-22: "switchable layers to view
 * everything through").
 *
 * What is told, and why it is there:
 * - `glow`: gas the front has torn apart, joining up again; as the square of how thick it is, so its lumps and threads stand out:
 *   thickest where it streams off the skin, and all through the hollow it has spread into (`volume.ts` `torn`), till a sun's wind has
 *   blown it away; only with a sun near that strips gas, or in a blast's sheet;
 * - `hard`: which gas shows: oxygen near a very hot sun (round a dying one it outshines hydrogen, in a star-birth cloud hardly ever) or at the front of a blast, hydrogen further off, sulphur at the skin;
 * - `dust`: what is still cold, and a little in the torn gas; `lit` and `by`: the starlight that reaches it through the dust before it
 *   (its threads bright on the side that faces the sun), and how hot it looks by then: dust takes the blue out;
 * - `hot`: inside a young blast.
 *
 * NEAR GAS IS THIN (`NEAR`; Luke's rule: what would a person truly see from that spot): a cloud's light and its dust add up along the line of
 * sight, and what lies close before your eye counts for little. So from outside all of it counts, and in it you see its far walls, faintly,
 * through next to nothing. One law of how far off each bit of gas is: no switch as you fly in.
 */
import { nothing, type Stuff } from '../../seeing/matter';
import { foldsAt, foldsBySlices, foldsTable } from './folds';
import { lookedMany, tell, type Looked } from './looking';
import { HOT } from './makers';
import { coldOf, CUBE, FRONT_BY, GAS_BY, LEAST_GAS, LEAST_TORN, sample, type SkyLight, type Volume } from './volume';

/** The most slabs a line is told in; and as many as that of a cloud that fills the picture or is round you (`Phase`), where one line goes by many small shapes. */
export const SLABS = 14;
export const SLABS_NEAR = 48;
/** What a line goes through: `n` slabs, the nearest first. */
export type Told = { n: number; slab: Stuff[]; /** How far off the middle of each is, along the line (the block's own measure). */ at: Float64Array; /** How much of each one's light is what the whole sky throws on it, and no sun's (0 to 1). */ own: Float64Array; /** What no guest lends, for `relit`: how much of what its dust throws back, how warm that part is (as `Stuff.by`, by its share), and how much of all its light. */ stays: Float64Array; warm: Float64Array; rest: Float64Array };
export const newTold = (): Told => ({ n: 0, slab: Array.from({ length: SLABS_NEAR }, nothing), at: new Float64Array(SLABS_NEAR), own: new Float64Array(SLABS_NEAR).fill(1), stays: new Float64Array(SLABS_NEAR).fill(1), warm: new Float64Array(SLABS_NEAR), rest: new Float64Array(SLABS_NEAR).fill(1) });
/**
 * The same line at another hour, its guests' light `times` as strong: in a dark cloud with a dead sun by it and no hot sun of its own (all that glows there is lent), where nothing else changes. What the sky and its own suns throw on it stays.
 * (Its light and its glow go up and down with the lamp; that its hard light also reaches less far is left to the next look.)
 */
export function relit(t: Told, times: number): void {
  for (let k = 0; k < t.n; k += 1) {
    const s = t.slab[k];
    const sum = t.stays[k] + times * (1 - t.stays[k]);
    s.by = sum > 0 ? (t.warm[k] + times * (s.by - t.warm[k])) / sum : 0;
    s.lit *= sum;
    s.glow *= times;
    const rest = t.rest[k] + times * (1 - t.rest[k]);
    t.own[k] = rest > 0 ? t.own[k] / rest : 1;
  }
}

export const LOOK = {
  /** Steps through a whole block. */
  steps: 96,
  /** How bright torn gas is, the skin being eaten, a blast's sheet, and a dying sun's shell. */
  glow: 4.6,
  skin: 0.9,
  /** ...and what fills the hollows: torn gas that has not blown away yet. It glows as the square of how thick it is, so its folds stand out (`folds`: how much thicker a thread is than what lies between). */
  hollow: 0.2,
  folds: 7,
  /** How much harder the light is that glows where a sun strips oxygen too, against where it strips hydrogen alone. */
  oxygen: 0.42,
  /** ...which is so much of it: plain hydrogen's (`matter.ts` `hard`: 0 deep red, 0.4 rose). */
  plain: 0.38,
  /** How much of a cloud's grain is in its great folds. */
  great: 0.6,
  /** ...and how strong the smallest threads are to one right before them; and how far off (half blocks) they are too small to see. */
  close: 0.32,
  far: 0.8,
  /** How far the small eddies push a wall to and fro along the light that ate it (half blocks, for a whole fold): a front eats unevenly, and what it leaves stands out in fingers toward its sun. */
  fingers: 0.2,
  /** Dust that is left in torn gas, against cold. */
  haze: 0.005,
  /** How much thicker cold gas is in its threads than between them, in the same way. */
  threads: 4.2,
  /** How much later than now (a share of the cloud's gas) the front must be due at a place for its dust to lie there whole: nearer its turn the gas is warmed through already and drifts off, so a wall's edge and a small lump are smoke. */
  smoke: 0.06,
  /**
   * A FRONT SWEEPS UP what lies before it into a dense wall, and only the wall is black: so far on from the front (`swept`, a share of the cloud's gas) its dust is by so much thinner (the power of e), down to `left` of it, and there the cloud is as thin and veiled as any
   * dark one. (Till 2026-12-24 all of it was as thick as the wall: from outside a star-birth cloud was a solid brown ball with a glow let into it, and at its rim the ball it is worked out in showed.) As seen from outside; from within all of it stays: those are the walls round you.
   */
  swept: 0.1,
  left: 0.09,
  /** ...and of a cloud that is met from near (`Phase` `met`) so much: of a tenth the dark half was crumbs of lit rims with nothing between them; of a third it stands before its light in lanes, one torn shape (2027-01-02). */
  lanes: 0.3,
  sheet: 0.012,
  shell: 3,
  /** How a dying sun's puffs are folded, and a blast's sheet: how far its threads stand off it, and how much brighter they are. */
  puffs: 8,
  torn: 0.3,
  strands: 2.4,
  /** How much a thread of cold gas is brighter on the side that faces its sun than on the other. */
  faces: 6,
  /** ...and how much of the light a wall has whichever way it faces, thrown about in the cloud. */
  thrown: 0.52,
  /** How warm the light is that a side in the sun throws back (a share of how hot the sun looks from there), and how much bluer it is in the shade. */
  warm: 0.5,
  shade: 0.4,
  /** Starlight on a place half a block from a sun of full power (`matter.ts`: 1 is an ordinary place in a disc). */
  light: 600,
};
/**
 * A BLAST SWEEPS UP what it runs through: its sheet is the thicker the farther it has come (`grows`, by the power of e, from the age `from`), till it has spent itself (`tired`) and goes out (`out`: nothing is left).
 */
const SWEPT = { from: 0.29, grows: 5.6, tired: 0.58, out: 0.95 };
const sweptAt = (age: number): number => Math.exp(SWEPT.grows * Math.max(0, Math.min(SWEPT.tired, age) - SWEPT.from)) * (1 - smooth(SWEPT.tired, SWEPT.out, age));
/**
 * A DARK CLOUD IS SOMETHING IN FRONT OF LIGHT, not a hole in it: the starlight of the whole galaxy falls on its dust from every side, faint (`much`, in the measure of `LOOK.light`), and creeps round its thin rim and through its veils, while
 * its heart keeps `heart` of it (by all the dust on a line: from `rim` magnitudes on, `thick`: how soon), and its thick lumps less than what lies between them (`lumps`); where suns are born all of it has `born`. More on the side most of it comes from (`side`), and reddened by what it came through, but for what blue suns near by give it
 * (`warm`, and `blue` from 7500 to 11500 kelvin). From far off (`far`, in its own sizes: from the one on, from the other altogether) all its dust has the same light, `plain`, and more of it the farther it lies toward where most of the starlight comes from (`sided`), never less: on a small one the bright rim was a pale line drawn round a flat patch, and with one light for all of it (till 2026-12-24) a flat patch still.
 */
export const SKYLIT = { /** (In a dark cloud, met: how strongly its dust throws the galaxy's light on the way it was going.) */ on: 0.62, /** ...how much of the light its heart keeps goes as it comes before you, and so much sooner into it, so it is black against the galaxy's but for its rim; and how much bluer the light is that is thrown aside. */ core: 0.8, sooner: 2.5, aside: 0.45, much: 2000, heart: 0.28, born: 0.34, rim: 0.7, thick: 0.8, lumps: 1.1, side: 0.45, warm: 0.3, blue: 0.66, far: [2.5, 5.5], plain: 0.38, sided: 1.6 };
/** How dark a dark cloud is, by how far off you are (its own sizes): what you stand close to you see into, so a large near one is paler than a small far one. */
export const paleAt = (off: number): number => {
  const t = Math.max(0, Math.min(1, (off - 1) / 4));
  return 0.62 + 0.38 * t * t * (3 - 2 * t);
};
/** A dark one's own light is its dust's and goes with it as you come near, more than the dust does: by this power of it. */
export const OWN = 2.6;
/** ...but what a dead sun beside it throws on that dust goes only as the dust itself does. How much of a cloud's light can be so: none without a guest, all by a strong one. */
export const lentBy = (guests: readonly { readonly power: number }[] | undefined, times = 1): number => Math.min(1, ((guests ?? []).reduce((sum, g) => sum + g.power, 0) * times) / 0.5);
/** The power a picture of it is laid with (`live.ts`); its own light is taken down by the rest dot by dot (`kept.ts` `sight`), for one power goes for all of a picture. */
export const strengthOf = (lent: number): number => OWN - (OWN - 1) * lent;
/** Gas this far off (half a cloud's block) counts for half of what it does from afar; nearer, less, as the square of how near. */
export const NEAR = 0.62;
/** How far the front's fine grain (finer than the block is kept) moves it. */
export const GRAIN = 0.2;
/** A slab is closed when this much dust is in it (magnitudes), so what is behind it is dimmed by it. */
export const CLOSE = 0.6;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ------------------------------------------------------------------ one body, met in three ways */

/**
 * A CLOUD IS MET IN THREE WAYS, and one number decides which: how much of the SKY it takes (`skyOf`). `near`: 0 for a thing in the sky, 1 once it is a landscape before you, its walls and threads broken into ever finer shapes, down to a cell. `inside`: 1 once it is
 * round you: what lies right before the eye counts, and thin gas lies between the threads. At 0 and 0 not one number of the look from afar is another. `pixel`: how wide a dot of the picture is (its tangent): threads finer than that are left out; `cell`: the same of the SCREEN (left out: the dot's), which alone decides how small a tower may be: a rough picture has the good one's outline, and only less sharp; `to`: how far the line goes at the most.
 */
export type Phase = { readonly near: number; readonly inside: number; readonly pixel: number; readonly cell?: number; readonly to: number; /** How much of the gas round the eye (`BALL_ROUND`) is left out: the page looks through that itself (`air.ts`). */ readonly open?: number; /** A knot of a cloud's air: all gas counts whole, however near, and thin dust throws light every way alike. */ readonly whole?: true; /** It is one that can be come to and gone into: its cold dust is there from outside too (`LOOK.lanes`). */ readonly met?: true };
/** How much of its dust lies behind its front, seen from outside. */
export const leftOf = (how: Phase): number => (how.met === true ? LOOK.lanes : LOOK.left);
/** The ball of gas round the place an open sky is looked at from that is left out of it: all of it up to `from`, none from `to` on (half blocks). */
export const BALL_ROUND = { from: 0.22, to: 0.39 };
/** Of the starlight on the dust of the line last looked along: all of it, and what thin gas has. */
export const thinly = new Float64Array(2);
export const AFAR: Phase = { near: 0, inside: 0, pixel: 1, to: Infinity };
/** How much of the sky a cloud takes from so far off its middle (its own sizes): next to nothing far off, a half at its edge, all of it in its middle. */
export const skyOf = (off: number): number => (off > 0.98 ? (1 - Math.sqrt(1 - (0.98 / off) * (0.98 / off))) / 2 : 1 - off / 1.96);
export const nearAt = (off: number): number => smooth(0.045, 0.19, skyOf(off));
/** (From its edge on, a half of the sky, and not sooner: in the last hundredth before the edge a ball goes from 43 to 50 in 100 of the sky, and what came in there came as a cut.) */
export const insideAt = (off: number): number => smooth(0.5, 0.72, skyOf(off));
/** Its numbers (chosen by eye on one cloud at one age). */
export const NEARER = {
  /** How far fresh shapes stand out of a wall (half blocks), by size: great towers, spurs, crumbs; and how far each is drawn out along the light (the crumbs hardly: drawn out like the towers they were a comb). */
  towers: [0.1, 0.024, 0.005] as readonly number[],
  drawn: [0.72, 0.6, 0.35] as readonly number[],
  /** Inside: near gas counts from here on (in place of `NEAR`); the thin gas between the threads, as a share of what fills the hollow, where that is all but empty, and how uneven; how much weaker the threads stand out against it. */
  close: 0.05,
  between: 0.06,
  least: 0.008,
  drifts: 2.4,
  /** ...and how unevenly light falls on a wall of dust you stand before, by its small folds, where no sun faces it: a wall in the shade was a flat sheet of one colour (`even`: a fold as thick as that is as bright as without). */
  sheets: 3,
  even: 0.1,
  /** A WALL OF DUST RIGHT BEFORE YOU (whole up to the first of `wall`, none from the second on: half blocks) was an even brown: you thought the cloud was gone. Its folds stand out in what light there is (`relief`), more so toward the suns (`turned`), and on the whole it is no lighter (`sinks`); and it is thin between them (`thins`: how strongly; `clears`: on the whole), so stars stand in it, reddened. */
  wall: [0.25, 0.9] as readonly number[],
  relief: 6,
  turned: 18,
  sinks: 0.8,
  /** ...and by so many times more light in all falls on it there, what its suns throw round into the shade: with none its folds were there and nobody saw them, three seconds of an empty brown. (By how far inside one is: all at once as one came into the wall it was a cut.) */
  lifts: 1.2,
  thins: 3,
  clears: 0.8,
  calm: 0,
  /** ...and how much of the light the folds' own strength adds is taken back (the logarithm of it, for what fills the hollow): folds stand in an exponent, so sharper ones are brighter ones on the whole; they are to give shape and no more light. ONE number for the law (`Temp/nebula-near/folds.cjs mean`). */
  spent: 0.556,
  /** LIGHT GOES THROUGH A WALL WHERE IT IS THIN, and what streams off it frays (`rims` 0: none of it; a wall is one skin with a hard outline, a cave): its rim, the front so near (`rim`, times `LOOK.smoke`), thins out to `lets` of its dust with no step at the front, its own threads stronger by `frays`, and throws its sun's light on toward you as thin gas does, warmer for what it came through (`warmer`: so much less blue). */
  rims: 1,
  rim: 4,
  share: 0.4,
  behind: [0.06, 0.15, 0.3] as readonly number[],
  lets: 0.15,
  frays: 1.1,
  warmer: 0.3,
  /** ...its skin is so much of what it was (`skins`), as bright edge on as from afar, and light comes round its small bumps (`round`): no face cut up by black lines; and the gas streaming off it goes `far` times as far, gathered into threads (`strands`: how strongly; `dims`: the light that adds, taken back, by its logarithm). */
  skins: 0.5,
  round: 0.35,
  far: 1.6,
  strands: 9,
  dims: 3.4,
  /** The dust in it, how strongly its threads show, how strongly it throws light on the way it was going (0: every way alike), how much of it against a wall's, and how much bluer than it came. */
  dust: 0.035,
  veils: 9,
  /** (At 0.62 the thin dust round a star threw its light straight at the eye: a smooth blue ball, a lamp in fog. So folds and lanes stand in it: 2027-01-02.) */
  forward: 0.35,
  shine: 0.4,
  blue: 1.35,
  /** A wall's skin is mist right before the eye, and whole from so far off (half blocks); how much brighter it is seen edge on, at the most. */
  skin: 0.3,
  edge: 2.4,
  /** WITHIN, its dust has so many times the starlight, and what glows so much of its light: the brown, blue and grey of the dust beside the red of the gas, which alone was seen there. (All of it once you are in; from outside nothing.) */
  lit: 1.9,
  glows: 0.61,
};
/** How strongly dust in starlight shows, and torn gas glows, to one so far within. */
export const litAt = (inside: number): number => LOOK.light * (1 + (NEARER.lit - 1) * inside);
export const glowAt = (inside: number): number => LOOK.glow * (1 + (NEARER.glows - 1) * inside);
/** e to the x by sums alone, the same to the last digit in every browser (the built-in one is not). */
const DOUBLES = Float64Array.from({ length: 129 }, (_, n) => { let v = 1; for (let k = 64; k < n; k += 1) v *= 2; for (let k = n; k < 64; k += 1) v /= 2; return v; });
export function expOf(x: number): number {
  const k = Math.max(-64, Math.min(64, Math.round(x * 1.4426950408889634)));
  const r = x - k * 0.6931471805599453;
  return (1 + r * (1 + r * (1 / 2 + r * (1 / 6 + r * (1 / 24 + r * (1 / 120 + r * (1 / 720 + r / 5040))))))) * DOUBLES[k + 64];
}
/** The way in which the line now looked along meets its cloud, and how far along it we are. */
let phase: Phase = AFAR;
let along = 1;
/* The folds its gas lies in (`folds.ts`), read twice: threads as long as half the cloud, and those a fourth as long, turned, hanging in them. */
let folded: Uint8Array | null = null;
/** The folds made (once: the helper makes them before they are needed). */
export const grainTable = (): Uint8Array => (folded ??= foldsTable());
/** ...the same, a piece at a time. */
export function* grainBySlices(): Generator<void, void, void> {
  folded ??= yield* foldsBySlices();
}
/** Its great folds alone, at the place `grainAt` was last asked for. (The small ones are lost in a wall's outline: a line of sight goes by many of them, and what is left is as smooth as if there were none.) */
const greatest = new Float64Array(1);
/** The gas's own grain at a place, about -0.5 to 0.5; `all`: with its small threads (0 to 1: a cloud so far off that they are smaller than a dot has none); `close`: and with the smallest, a fourth of those again, which only one near by sees (0 to 1). */
function grainAt(x: number, y: number, z: number, all: number, close = 0): number {
  const t = folded ?? grainTable();
  const great = foldsAt(t, x * 0.52 + 0.31, y * 0.52 + 0.77, z * 0.52 + 0.13) - 0.5;
  greatest[0] = great;
  if (all <= 0) return great * LOOK.great;
  const small = foldsAt(t, (0.36 * x + 0.48 * y - 0.8 * z) * 2.1, (-0.8 * x + 0.6 * y) * 2.1 + 0.4, (0.48 * x + 0.64 * y + 0.6 * z) * 2.1 + 0.2) - 0.5;
  if (close <= 0) return great * LOOK.great + small * (1 - LOOK.great) * all;
  const least = foldsAt(t, (0.6 * x + 0.8 * z) * 7.7 + 0.5, y * 7.7 + 0.1, (0.6 * z - 0.8 * x) * 7.7 + 0.8) - 0.5;
  return great * LOOK.great + small * (1 - LOOK.great) * all + least * LOOK.close * close;
}

/** The finer grain at a place `s` off: ever smaller threads, each coming in as it grows as large as a dot is there. */
function finerAt(x: number, y: number, z: number, s: number): number {
  const t = folded ?? grainTable();
  const cell = phase.pixel * Math.max(0.02, s);
  const [a, b, c] = [smooth(0.7, 1.8, 0.0081 / cell), smooth(0.7, 1.8, 0.0022 / cell), smooth(0.7, 1.8, 0.0007 / cell)];
  let sum = 0;
  if (a > 0) sum += 0.3 * a * (foldsAt(t, (0.6 * x + 0.8 * z) * 7.7 + 0.5, y * 7.7 + 0.1, (0.6 * z - 0.8 * x) * 7.7 + 0.8) - 0.5);
  if (b > 0) sum += 0.2 * b * (foldsAt(t, (0.8 * x - 0.6 * y) * 27 + 0.2, (0.6 * x + 0.8 * y) * 27 + 0.6, z * 27 + 0.4) - 0.5);
  if (c > 0) sum += 0.12 * c * (foldsAt(t, x * 88 + 0.9, (0.28 * y - 0.96 * z) * 88 + 0.3, (0.96 * y + 0.28 * z) * 88 + 0.7) - 0.5);
  return sum;
}
/** How far a wall stands out toward its suns at a place `s` off (half blocks; after `fingerAt`): the front eats round what is thicker, and what is left stands in its own shadow, so it is drawn out along the light, towers on towers. */
function towersAt(x: number, y: number, z: number, s: number): number {
  const t = folded ?? grainTable();
  const { towers, drawn } = NEARER;
  const on = x * finger[0] + y * finger[1] + z * finger[2];
  const cell = (phase.cell ?? phase.pixel) * Math.max(0.02, s);
  const [a, b, c] = [smooth(0.7, 2, 0.05 / cell), smooth(0.7, 2, 0.014 / cell), smooth(0.7, 2, 0.004 / cell)];
  let sum = 0;
  if (a > 0) {
    const o = on * drawn[0];
    sum += towers[0] * a * (foldsAt(t, (x - finger[0] * o) * 1.3 + 0.2, (y - finger[1] * o) * 1.3 + 0.7, (z - finger[2] * o) * 1.3 + 0.4) - 0.5);
  }
  if (b > 0) {
    const o = on * drawn[1];
    const [p, q, r] = [x - finger[0] * o, y - finger[1] * o, z - finger[2] * o];
    sum += towers[1] * b * (foldsAt(t, (0.6 * p + 0.8 * r) * 4.6 + 0.1, q * 4.6 + 0.9, (0.6 * r - 0.8 * p) * 4.6 + 0.5) - 0.5);
  }
  if (c > 0) {
    const o = on * drawn[2];
    const [p, q, r] = [x - finger[0] * o, y - finger[1] * o, z - finger[2] * o];
    sum += towers[2] * c * (foldsAt(t, (0.8 * p - 0.6 * q) * 15 + 0.3, (0.6 * p + 0.8 * q) * 15 + 0.8, r * 15 + 0.6) - 0.5);
  }
  return 2 * sum * phase.near;
}
/** Thin dust throws light on mostly the way it was going, so toward a sun it is bright: how much of it comes to the eye here, against dust that throws every way alike. */
function thrownAt(v: Volume, on: readonly boolean[], x: number, y: number, z: number, dx: number, dy: number, dz: number): number {
  const g = NEARER.forward;
  let [sum, weights] = [0, 1e-9];
  for (let k = 0; k < v.lamps.length; k += 1) {
    if (!on[k]) continue;
    const l = v.lamps[k];
    const [a, b, c] = [l.x - x, l.y - y, l.z - z];
    const r2 = a * a + b * b + c * c + 1e-6;
    const much = l.power / (r2 + 0.06);
    const under = 1 + g * g - (2 * g * (a * dx + b * dy + c * dz)) / Math.sqrt(r2);
    sum += (much * (1 - g * g)) / (under * Math.sqrt(under));
    weights += much;
  }
  return sum / weights;
}

/**
 * What the light and the torn gas are at each place of a block, side by side, for a look asks for them together (`AIR` numbers a place, `m` places a side): the starlight that arrives, and
 * that times its suns' heat; how much of the gas hard light keeps stripped, and of its oxygen; how much torn gas has spread there; how much hard light falls there. All carried from each sun (`lightVolume`).
 */
export const AIR = 6;
const airs = new WeakMap<Volume, { word: string; air: Float32Array }>();
export function airOf(v: Volume, on: readonly boolean[]): Float32Array {
  // (And which lighting of it this is: its guests change its light at the same age.)
  const word = `${v.age}/${on.join()}/${v.lightings ?? 0}`;
  const known = airs.get(v);
  if (known !== undefined && known.word === word) return known.air;
  const { m, lit, torn, hard } = v;
  const air = known?.air ?? new Float32Array(m ** 3 * AIR);
  for (let at = 0, from = 0; from < m ** 3; from += 1, at += AIR) {
    air[at] = lit[from * 2];
    air[at + 1] = lit[from * 2 + 1];
    air[at + 2] = hard[from * 3];
    air[at + 3] = hard[from * 3 + 1];
    air[at + 4] = torn[from];
    air[at + 5] = hard[from * 3 + 2];
  }
  airs.set(v, { word, air });
  return air;
}
/**
 * INSIDE, AN EYE SETS ITSELF, by how bright the gas round that PLACE is: one number lit a bright cloud into fog, or left a faint one black (NEBULA FOLDS, 2026-12-26). For places `EYES` a side: the mean light from all round, by the looks themselves, a few and with long steps (`light`), and from it how far the eye closes: open
 * up to `from`, then as the root of how much brighter, never under `least` (so between a faint cloud and a bright one three to one, and a faint one stays a faint one). By the place alone, never by the picture: it goes over slowly as one goes, and does not pump as one turns.
 */
export const EYES = 6;
export const EYE_SETS = { from: 0.9, least: 0.34 };
const eyesOf = new WeakMap<Volume, { word: string; bright: Float32Array }>();
/** (To the corners, the sides and the edges of a cube, without a sine.) */
const ROUND_WAYS = ((): readonly (readonly [number, number, number])[] => {
  const all: [number, number, number][] = [];
  for (let k = -1; k <= 1; k += 1) for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) if (Math.abs(i) + Math.abs(j) + Math.abs(k) !== 2 && (i !== 0 || j !== 0 || k !== 0)) { const l = Math.sqrt(i * i + j * j + k * k); all.push([i / l, j / l, k / l]); }
  return all;
})();
export function brightRound(v: Volume, on: readonly boolean[]): Float32Array {
  const work = brightBySlices(v, on);
  for (;;) {
    const step = work.next();
    if (step.done === true) return step.value;
  }
}
/** ...a piece at a time: in one go it is some hundredths of a second. */
export function* brightBySlices(v: Volume, on: readonly boolean[]): Generator<void, Float32Array, void> {
  const word = `${v.age}/${on.join()}/${v.lightings ?? 0}`;
  const known = eyesOf.get(v);
  if (known !== undefined && known.word === word) return known.bright;
  const bright = new Float32Array(EYES ** 3);
  const told = newTold();
  const how: Phase = { near: 1, inside: 1, pixel: 0.03, cell: 0.03, to: Infinity };
  const lines = new Float64Array(ROUND_WAYS.length * 6);
  let had: Looked | null = null;
  for (let k = 0, to = 0; k < EYES; k += 1) for (let j = 0; j < EYES; j += 1) for (let i = 0; i < EYES; i += 1, to += 1) {
    const [x, y, z] = [((i + 0.5) / EYES) * 2 - 1, ((j + 0.5) / EYES) * 2 - 1, ((k + 0.5) / EYES) * 2 - 1];
    if (x * x + y * y + z * z > 1.3) continue;
    yield;
    let sum = 0;
    ROUND_WAYS.forEach((to_, nth) => lines.set([x, y, z, ...to_], nth * 6));
    const looked: Looked | null = lookedMany(v, on, lines, ROUND_WAYS.length, 0.5, 3, how, had);
    had = looked ?? had;
    for (let nth = 0; nth < ROUND_WAYS.length; nth += 1) {
      const [a, b, c] = ROUND_WAYS[nth];
      if (looked !== null) tell(looked, nth, told);
      else look(v, on, x, y, z, a, b, c, 0.5, told, 3, how);
      let light = 0;
      for (let q = told.n - 1; q >= 0; q -= 1) { const { dust, glow, lit } = told.slab[q]; light = light * expOf(-0.92 * dust) + glow + 0.0016 * lit * Math.min(1, dust); }
      // (As an eye has it: twice as bright is a step more, or one blazing line would close it to all the others.)
      sum += Math.sqrt(light);
    }
    bright[to] = (sum / ROUND_WAYS.length) * (sum / ROUND_WAYS.length);
  }
  eyesOf.set(v, { word, bright });
  return bright;
}
/** How far the eye is open at a place in the cloud that has such lights (1: whole). */
export function eyeSets(bright: Float32Array, x: number, y: number, z: number): number {
  const at = (q: number): number => Math.max(0, Math.min(EYES - 1.001, ((q + 1) / 2) * EYES - 0.5));
  const [gx, gy, gz] = [at(x), at(y), at(z)];
  const [ix, iy, iz] = [gx | 0, gy | 0, gz | 0];
  let sum = 0;
  for (let c = 0; c < 2; c += 1) for (let b = 0; b < 2; b += 1) for (let a = 0; a < 2; a += 1) sum += bright[((iz + c) * EYES + iy + b) * EYES + ix + a] * (a === 0 ? 1 - gx + ix : gx - ix) * (b === 0 ? 1 - gy + iy : gy - iy) * (c === 0 ? 1 - gz + iz : gz - iz);
  return sum <= EYE_SETS.from ? 1 : Math.max(EYE_SETS.least, Math.sqrt(EYE_SETS.from / sum));
}
/** The way the starlight goes at a place, into `way`: a unit way from the sun, and how much of one mind the suns are there (0: from every side alike). */
const way = new Float64Array(4);
function wayAt(v: Volume, x: number, y: number, z: number): void {
  const { m, ways } = v;
  const i = Math.max(0, Math.min(m - 1, ((x + 1) * 0.5 * m) | 0));
  const j = Math.max(0, Math.min(m - 1, ((y + 1) * 0.5 * m) | 0));
  const k = Math.max(0, Math.min(m - 1, ((z + 1) * 0.5 * m) | 0));
  const o = ((k * m + j) * m + i) * 3;
  const [a, b, c] = [ways[o], ways[o + 1], ways[o + 2]];
  const long = Math.sqrt(a * a + b * b + c * c);
  way[3] = long;
  const by = long > 1e-9 ? 1 / long : 0;
  way[0] = a * by;
  way[1] = b * by;
  way[2] = c * by;
}
/** What `airAt` last read: its `AIR` numbers, in their order. (An array and not names of their own: those would be made anew at every step.) */
const here = new Float64Array(AIR);
function airAt(air: Float32Array, n: number, x: number, y: number, z: number): void {
  const most = n - 1.001;
  let gx = (x + 1) * 0.5 * n - 0.5;
  let gy = (y + 1) * 0.5 * n - 0.5;
  let gz = (z + 1) * 0.5 * n - 0.5;
  gx = gx < 0 ? 0 : gx > most ? most : gx;
  gy = gy < 0 ? 0 : gy > most ? most : gy;
  gz = gz < 0 ? 0 : gz > most ? most : gz;
  const ix = gx | 0;
  const iy = gy | 0;
  const iz = gz | 0;
  const fx = gx - ix;
  const fy = gy - iy;
  const fz = gz - iz;
  const o = ((iz * n + iy) * n + ix) * AIR;
  const q = o + n * AIR;
  const p = o + n * n * AIR;
  const r = p + n * AIR;
  const wa = (1 - fx) * (1 - fy) * (1 - fz);
  const wb = fx * (1 - fy) * (1 - fz);
  const wc = (1 - fx) * fy * (1 - fz);
  const wd = fx * fy * (1 - fz);
  const we = (1 - fx) * (1 - fy) * fz;
  const wf = fx * (1 - fy) * fz;
  const wg = (1 - fx) * fy * fz;
  const wh = fx * fy * fz;
  for (let c = 0; c < AIR; c += 1) here[c] = air[o + c] * wa + air[o + c + AIR] * wb + air[q + c] * wc + air[q + c + AIR] * wd + air[p + c] * we + air[p + c + AIR] * wf + air[r + c] * wg + air[r + c + AIR] * wh;
}
/** The suns that ate a cloud's hollows, whether or not they burn now: where a wall stands is what they left, and does not move when one goes out. */
export const eatersOf = (v: Volume): Volume['lamps'] => {
  let mine = eaters.get(v);
  if (mine === undefined) eaters.set(v, (mine = v.lamps.filter((l) => l.heat >= HOT)));
  return mine;
};
const eaters = new WeakMap<Volume, Volume['lamps']>();
/** The way a wall at a place was eaten, into `finger`: from its suns, the nearer and the stronger the more; less than a whole way where they ate it from two sides at once, and none in a cloud no sun has eaten. */
const finger = new Float64Array(3);
function fingerAt(v: Volume, x: number, y: number, z: number): void {
  const mine = eatersOf(v);
  let [a, b, c] = [0, 0, 0];
  for (let k = 0; k < mine.length; k += 1) {
    const l = mine[k];
    const [p, q, r] = [x - l.x, y - l.y, z - l.z];
    const r2 = p * p + q * q + r * r + 0.02;
    const much = l.power / (r2 * Math.sqrt(r2));
    a += p * much;
    b += q * much;
    c += r * much;
  }
  const by = 1 / Math.sqrt(a * a + b * b + c * c + 0.1);
  finger[0] = a * by;
  finger[1] = b * by;
  finger[2] = c * by;
}
/** Two curves asked for at every step, kept in tables: how fast the stream off the skin thins, and how lumps stand out. */
export const THINS = Float32Array.from({ length: 1025 }, (_, n) => Math.exp(-n / 128));
export const STANDS = Float32Array.from({ length: 1025 }, (_, n) => ((n / 1024) * 1.5) ** 1.35);

/**
 * Looks from (ox, oy, oz) along the unit way (dx, dy, dz), all in the block's own places; `on`: which of its lamps burn; `aside`:
 * 0 to 1, how far into its first step this line begins (each cell its own, so no steps show); `long`: how
 * many times longer its steps are than they need be (a picture whose dots are wider than a cell); `how`: in which way the cloud is met (`Phase`).
 */
export function look(v: Volume, on: readonly boolean[], ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, aside: number, out: Told, long = 1, how: Phase = AFAR): Told {
  out.n = 0;
  phase = how;
  thinly[0] = thinly[1] = 0;
  const open = how.open ?? 0;
  const whole = how.whole === true;
  const { near: nears, inside } = how;
  const rims = inside * NEARER.rims;
  const [light, glow, left] = [litAt(inside), glowAt(inside), leftOf(how)];
  const slabs = SLABS + Math.round((SLABS_NEAR - SLABS) * nears);
  // Where the line goes in and out of the ball the gas is in.
  const b = ox * dx + oy * dy + oz * dz;
  const c = ox * ox + oy * oy + oz * oz - 0.96;
  const root = b * b - c;
  if (root <= 0) return out;
  const half = Math.sqrt(root);
  const from = Math.max(0, -b - half);
  const to = Math.min(how.to, -b + half);
  if (to <= from) return out;
  const { n, cells, m: side, age, dust, kind, bare, cubes, sky } = v;
  const air = airOf(v, on);
  // (A cloud made from so few numbers is far off: its small threads would be finer than a dot.)
  const threads = n > 40 ? 1 : 0;
  // (A blast's sheet is thin: it takes shorter steps not to be stepped over.)
  const short = ((kind === 'remnant' ? 1.3 : 2) / LOOK.steps) * long;
  let ds = short;
  // (Little cubes across the block, a step.)
  const wide = n / CUBE / 2;
  // (A finger may stand this many cubes out from where its gas lay.)
  const reach = 1 + Math.floor((LOOK.fingers * 0.5 + (nears > 0 ? nears * (NEARER.towers[0] + NEARER.towers[1] + NEARER.towers[2]) : 0)) * wide);
  const strides = (CUBE * 2) / n / short;
  const blast = kind === 'remnant';
  const swept = blast ? LOOK.sheet * sweptAt(age) : 0;
  const ember = kind === 'planetary';
  // (How far outside you are: 0 in it, 1 from here on.)
  const outside = kind !== 'birth' ? 0 : smooth(0.98, 1.4, Math.sqrt(ox * ox + oy * oy + oz * oz));
  // (A dark one so far off that it is small: 0 near, 1 from there on; and the way to most of the starlight, as long as one over its own length.)
  const small = kind === 'dark' && sky !== undefined ? smooth(SKYLIT.far[0], SKYLIT.far[1], Math.sqrt(ox * ox + oy * oy + oz * oz)) : 0;
  const leans = small > 0 && sky !== undefined ? (small * SKYLIT.sided) / Math.max(0.05, Math.sqrt(sky[0] * sky[0] + sky[1] * sky[1] + sky[2] * sky[2])) : 0;
  // (In a dark one its dust throws the galaxy's light mostly on: brighter toward where most of it comes from, by how much more comes from there than from the other sides.)
  let onward = 1;
  if (kind === 'dark' && inside > 0 && sky !== undefined && !whole) onward = 1 + inside * (thrownOn(sky, dx, dy, dz) - 1);
  for (const s of out.slab) s.rich = ember ? 1 : 0;
  let before = -1;
  let deep = 0;
  // The slab being filled: sums, made into shares as it is closed.
  let [sDust, sGlow, sHard, sLit, sBy, sHot] = [0, 0, 0, 0, 0, 0];
  let [sAt, sMuch, now] = [0, 0, 0];
  // (And how much of its light is what the whole sky throws on it: the rest is some sun's.)
  let [sSky, sStays, sWarm] = [0, 0, 0];
  const { lent } = v;
  const close = (): void => {
    if (sDust < 0.004 && sGlow < 0.0008) return;
    const s = out.slab[Math.min(out.n, slabs - 1)];
    if (out.n < slabs) out.n += 1;
    else return;
    s.dust = sDust;
    s.glow = sGlow;
    s.hard = sGlow > 0 ? sHard / sGlow : 0;
    s.lit = sDust > 0 ? sLit / sDust : 0;
    s.by = sLit > 0 ? sBy / sLit : 0;
    s.hot = sHot;
    out.at[out.n - 1] = sMuch > 0 ? sAt / sMuch : now;
    out.own[out.n - 1] = sLit + sGlow > 0 ? sSky / (sLit + sGlow) : 1;
    out.stays[out.n - 1] = sLit > 0 ? sStays / sLit : 1;
    out.rest[out.n - 1] = sLit + sGlow > 0 ? sStays / (sLit + sGlow) : 1;
    out.warm[out.n - 1] = sLit > 0 ? sWarm / sLit : 0;
    sAt = sMuch = sSky = sStays = sWarm = 0;
    [sDust, sGlow, sHard, sLit, sBy, sHot] = [0, 0, 0, 0, 0, 0];
  };
  /** How much the gas at this step counts for, by how far off it is (`NEAR`). */
  let counts = 1;
  const glows = (much: number, hard: number): void => {
    sGlow += much * counts;
    sAt += much * counts * now;
    sMuch += much * counts;
    sHard += much * counts * hard;
  };
  for (let s = from + aside * ds; s < to; s += ds) {
    now = s;
    const x = ox + dx * s;
    const y = oy + dy * s;
    const z = oz + dz * s;
    const cx = ((x + 1) * wide) | 0;
    const cy = ((y + 1) * wide) | 0;
    const cz = ((z + 1) * wide) | 0;
    if (cx >= 0 && cy >= 0 && cz >= 0 && cx < cubes && cy < cubes && cz < cubes) {
      // (Nothing here: on, in whole steps, to where there might be something.)
      const off = bare[(cz * cubes + cy) * cubes + cx];
      // (Next to gas a finger of it may stand here.)
      // (Inside, thin gas lies between the threads: nothing is empty.)
      if (off > reach && inside <= 0) {
        before = -1;
        ds = short;
        s += ds * Math.floor((off - 1 - reach) * strides);
        continue;
      }
    }
    airAt(air, side, x, y, z);
    const fine = blast && gasHere(cells, n, x, y, z) < LEAST_GAS ? 0 : grainAt(x, y, z, blast ? threads * 0.25 : threads);
    let g = 0;
    if (blast || ember) g = gasHere(cells, n, x, y, z);
    else {
      fingerAt(v, x, y, z);
      const out = LOOK.fingers * greatest[0] + (nears > 0 ? towersAt(x, y, z, s) : 0);
      g = gasHere(cells, n, x + finger[0] * out, y + finger[1] * out, z + finger[2] * out);
    }
    const spread = blast || ember ? 0 : here[4];
    if (g < LEAST_GAS && spread < LEAST_TORN && inside <= 0) {
      before = -1;
      continue;
    }
    const close_ = inside > 0 ? NEAR + (NEARER.close - NEAR) * inside : NEAR;
    counts = whole ? 1 : (s * s) / (s * s + close_ * close_);
    if (open > 0) counts *= 1 - open * (1 - smooth(BALL_ROUND.from, BALL_ROUND.to, s));
    let f = there[0];
    if (blast) {
      f += LOOK.torn * fine;
      if (before >= 0) {
        // The sheet is thin: what it adds goes by how slowly the line crosses it.
        const at = (f + before) / 2 - age;
        const wide = 0.017;
        const thin = Math.min(3.4, wide / (Math.abs(f - before) + 0.004)) ** 2.3 * swept * smooth(0.05, 0.8, g) * Math.exp(LOOK.strands * fine);
        glows(thin * Math.exp(-((at / wide) ** 2)), 1);
        glows(thin * (1.2 * Math.exp(-(((at + 0.045) / (wide * 1.4)) ** 2)) + (at < -0.05 ? 0.22 * Math.exp((at + 0.05) * 14) : 0)), 0.38);
        if (at < -0.03) sHot = Math.max(sHot, 8 * Math.exp(-age * 6));
      }
      before = f;
      continue;
    }
    f += GRAIN * fine;
    const cold = coldOf(f, age);
    let dusty = cold > 0 && !ember ? cold * (0.12 + 0.88 * smooth(0, LOOK.smoke, f - age)) : cold;
    // (How much this is a wall's thin rim: 1 at its front, 0 a little way in.)
    // (A RIM IS THIN AGAINST ITS OWN WALL: no more than so much of how far in the densest of it lies (`share`), asked for a little way on along the light that eats it. With one depth for all a small dark lump was all rim, and melted into a pale wash.)
    let thinRim = 0;
    if (rims > 0 && cold > 0 && !ember && f - age < LOOK.smoke * NEARER.rim) {
      let deepest = f - age;
      for (const on_ of NEARER.behind) if (gasHere(cells, n, x + finger[0] * on_, y + finger[1] * on_, z + finger[2] * on_) > LEAST_GAS) deepest = Math.max(deepest, there[0] - age);
      thinRim = rims * (1 - smooth(0, Math.min(LOOK.smoke * NEARER.rim, NEARER.share * deepest), f - age));
    }
    // (And there its dust thins out to nothing, with no step at the front.)
    if (thinRim > 0) { const left = 1 - thinRim; dusty *= NEARER.lets + (1 - NEARER.lets) * left * left; }
    if (outside > 0 && dusty > 0) dusty *= 1 - outside * (1 - left) * (1 - Math.exp(-Math.max(0, f - age) / LOOK.swept));
    // (The smallest threads only on a wall right before you: what glows is seen through and through, and of so many so small nothing would be left but grain.)
    const beside = cold > 0.2 && s < LOOK.far && !ember ? threads * (1 - s / LOOK.far) : 0;
    const walled = beside > 0 ? grainAt(x, y, z, threads, beside) : fine;
    const finer = nears > 0 && !ember ? nears * finerAt(x, y, z, s) : 0;
    const great = greatest[0];
    // (A wall of dust right before you: how much of one it is here.)
    const before_ = nears > 0 && !whole && cold > 0 && !ember && kind === 'birth' ? nears * cold * (1 - smooth(NEARER.wall[0], NEARER.wall[1], s)) : 0;
    const thick = (before_ > 0 ? expOf(before_ * (NEARER.thins * (walled + 0.5 * finer) - NEARER.clears)) : 1) * g * (nears > 0 ? expOf(LOOK.threads * (1 + NEARER.frays * thinRim) * (walled + finer) - NEARER.frays * thinRim) : Math.exp(LOOK.threads * walled));
    // (It ends where the cloud does.)
    const rim = inside > 0 && !ember ? inside * smooth(0.95, 0.55, Math.sqrt(x * x + y * y + z * z)) : 0;
    if (ds > short * 0.35 && thick * dusty * ds * counts * dust > 0.35 && !ember) {
      // (Into a wall it goes by short steps, from the last place that was clear: all that is seen of it is its skin, and one long step would come down in it now here, now there: grain.)
      s -= ds;
      ds = short * 0.3;
      continue;
    }
    let haze = 0;
    if (cold < 1) {
      const near = Math.max(0, Math.min(1, here[2]));
      const pale = Math.max(0, Math.min(1, here[3]));
      if (near > 0 && ember) {
        // (Its fast thin wind has swept the middle clear: what glows is the shell between, in the order of its heat: the hardest light is spent first, so oxygen's blue inside, then hydrogen, and deep red at the rim.)
        const way = f / age;
        glows(LOOK.shell * (0.22 + 0.78 * smooth(0.3, 0.62, way)) * (1 - cold) * near * Math.sqrt(g) * Math.exp(LOOK.puffs * fine) * ds, 0.14 + 0.86 * (1 - smooth(0.5, 1, way)) * (0.4 + 0.6 * pale));
      } else if (near > 0) {
        const stream = f >= age ? 1 : THINS[Math.min(1024, ((age - f) * (128 / (0.06 * (1 + rims * (NEARER.far - 1))))) | 0)];
        const lumps = STANDS[Math.min(1024, (thick * (1024 / 1.5)) | 0)];
        const share = (1 - cold) * ds;
        // (Eaten a moment ago it still stands off the skin, thick; then it spreads and fills the hollow, till it is blown away.)
        // (Inside, between them, lies what they came out of: thin, soft, everywhere.)
        const hollow = nears > 0 ? spread * expOf(LOOK.folds * (1 - NEARER.calm * inside) * (fine + 0.55 * finer) - NEARER.spent * inside) + (rim > 0 ? rim * (NEARER.least + (NEARER.between * Math.min(0.6, spread)) / 0.3) * expOf(NEARER.drifts * great) : 0) : spread * Math.exp(LOOK.folds * fine);
        // (What streams off the skin and the skin itself share what light is left there; the hollow's own glow is the light it spends.)
        const [skins, fills] = [glow * stream * lumps * share * here[5] * (rims > 0 ? expOf(rims * (NEARER.strands * (fine + finer) - NEARER.dims)) : 1), LOOK.hollow * hollow * hollow * share * near];
        glows(skins, 0.32 + 0.1 * pale);
        glows(fills, LOOK.plain + LOOK.oxygen * pale);
        haze = LOOK.haze * hollow * (1 - cold);
      }
      // (And dust in it, whether or not it glows: it is what is seen where nothing does.)
      if (rim > 0) haze += (rim * NEARER.dust * (0.45 + 1.3 * Math.min(0.6, spread)) * expOf(NEARER.veils * (0.6 * great + 0.7 * fine + 0.5 * finer)) * (1 - cold) * 0.921) / dust;
    }
    // The skin being eaten: the line goes through it at one place between two steps, worked out.
    if (before >= 0 && before > age !== f > age) {
      const back = ds * (1 - (age - before) / (f - before));
      along = s;
      const skin = LOOK.skin * (ember ? 0.3 : 1) * (1 - rims * (1 - NEARER.skins)) * skinAt(v, air, x - dx * back, y - dy * back, z - dz * back, g, dx, dy, dz) * (inside > 0 ? 1 - inside * (1 - smooth(0.02, NEARER.skin, s)) : 1);
      // (Seen from the open side the skin is before the dust, from behind after it.)
      if (f > age) {
        glows(skin, 0.16);
        close();
      } else {
        close();
        glows(skin, 0.16);
      }
    }
    before = f;
    const stops = ((thick * dusty + haze) * (ember ? 0.05 : dust) * ds * counts) / 0.921;
    // How far the next step goes. (Long since eaten, the gas changes only as slowly as its folds do: the farther. Close by, where a dot is small: less far.)
    const stepped = ds;
    // (Inside, evenly longer, and no thread of thin gas makes it shorter, below: threads are thinner than a step, and where one line's steps fell otherwise than its neighbour's they met other ones: the gas was cut up straight, like broken glass, 2026-12-26.)
    ds = cold === 0 && (inside > 0 || age - f > 0.25) ? short * (inside > 0 ? 1 + 0.6 * smooth(0.1, 0.5, age - f) : 1.6) : short;
    if (s < 0.4) ds *= 0.4 + 1.5 * s;
    if (stops > 0) {
      let all = here[0];
      if (cold > 0.3 && all > 0.004) {
        // (The side of a thread that faces the sun has the light, and its back is in its own shade: less gas a little way toward the sun is more light here.)
        wayAt(v, x, y, z);
        const by = 0.025 - 0.014 * beside;
        const less = walled - grainAt(x - way[0] * by, y - way[1] * by, z - way[2] * by, threads, beside);
        // (By how much of it comes from that way, and not by the way alone: so each sun lights its own side, and one put out takes only its own with it.)
        // (No sun takes more away than it gives: or putting one out would brighten a wall.)
        all = Math.max(0.03 * all, Math.min(all, LOOK.thrown * all + Math.max(-LOOK.thrown, LOOK.faces * less) * way[3]));
      }
      let [thrown, blue] = [1, 1];
      // (Its colour stays: only how much light there is.)
      if (inside > 0 && cold >= 0.5 && kind !== 'dark' && !whole) thrown = Math.max(0.3, Math.min(1.1, expOf(inside * (2 * cold - 1) * NEARER.sheets * (walled - LOOK.great * great - NEARER.even + 0.8 * finer))));
      if (inside > 0 && cold < 0.5 && all > 0) {
        // (It goes over into a wall's as it goes over into a wall.)
        const thin = inside * (1 - 2 * cold);
        thrown += thin * (NEARER.shine * (whole ? 1 : thrownAt(v, on, x, y, z, dx, dy, dz)) - 1);
        blue += thin * (NEARER.blue / LOOK.warm - 1);
      }
      if (thinRim > 0 && cold >= 0.5 && kind !== 'dark' && !whole && all > 0) {
        const through = thrownAt(v, on, x, y, z, dx, dy, dz);
        thrown += thinRim * NEARER.shine * through;
        blue *= 1 - thinRim * NEARER.warmer;
      }
      sDust += stops;
      sAt += stops * s;
      sMuch += stops;
      sLit += stops * all * light * thrown;
      if (whole) {
        thinly[0] += stops * all;
        if (cold < 0.5) thinly[1] += stops * all * (1 - 2 * cold);
      }
      // (Not by how much of it faces the sun: what gets to a thread's shaded side was thrown there by other dust, and blue light is thrown the most. So the side in the sun is warm and the shade is blue, as on the ground.)
      const byWas = sBy;
      if (here[0] > 0) sBy += (LOOK.warm + LOOK.shade * (1 - all / here[0])) * stops * all * (here[1] / here[0]) * light * thrown * blue;
      // (Its own suns' part, where a guest shines beside them.)
      if (lent != null) {
        const edge = 1 - 1.001 / side;
        const own = 1 - sample(lent, side, Math.max(-edge, Math.min(edge, x)), Math.max(-edge, Math.min(edge, y)), Math.max(-edge, Math.min(edge, z)));
        sStays += own * stops * all * light * thrown;
        sWarm += own * (sBy - byWas);
      }
      if (sky !== undefined) {
        // (In a cloud where suns are born only on what is cold still, and as faint as in a dark one's heart: what they light and what glows has its own. In both its thick lumps have less than what lies between them, so it has folds and is no flat patch.)
        const falls = stops * SKYLIT.much * sky[4] * (0.55 + 0.9 * Math.exp(-SKYLIT.lumps * thick)) * (kind === 'dark' ? 1 : SKYLIT.born * cold) * (1 + SKYLIT.side * (x * sky[0] + y * sky[1] + z * sky[2]) + leans * Math.max(0, x * sky[0] + y * sky[1] + z * sky[2])) * onward * (before_ > 0 ? foldedBy(before_, walled, finer, x, y, z, threads, beside) : 1);
        sLit += falls;
        sSky += falls;
        sStays += falls;
        const warm = falls * sky[3] * (SKYLIT.warm + (SKYLIT.blue - SKYLIT.warm) * Math.max(smooth(7500, 11500, sky[3]), kind === 'dark' ? inside * SKYLIT.aside * Math.max(0, 1 - onward) : 0));
        sBy += warm;
        sWarm += warm;
      }
      deep += stops;
      if (sDust > CLOSE) close();
      if (deep > 5) break;
      if (cold > 0 || inside <= 0) ds = Math.max(short * 0.3, Math.min(ds, (0.35 * stepped) / stops));
    }
  }
  close();
  if (sky !== undefined && kind === 'dark') {
    const before = nears * (1 - inside) * (1 - inside);
    const heart = SKYLIT.heart * (1 - SKYLIT.core * before);
    const near = heart + (1 - heart) * Math.exp(-SKYLIT.thick * (1 + (SKYLIT.sooner - 1) * before) * Math.max(0, deep - SKYLIT.rim));
    const left = near + (SKYLIT.plain - near) * small;
    for (let k = 0; k < out.n; k += 1) out.slab[k].lit *= left;
  }
  return out;
}

/** A WALL IN THE SHADE HAS FOLDS OF ITS OWN: by how much brighter than on the whole one of them is, by how it stands out and by whether it turns toward the suns that ate the cloud (`finger`, as last asked for): their light, thrown about, comes from there. */
function foldedBy(much: number, walled: number, finer: number, x: number, y: number, z: number, threads: number, beside: number): number {
  const by = 0.03;
  const [a, b, c] = finger;
  const turned = walled - grainAt(x - a * by, y - b * by, z - c * by, threads, beside);
  return (1 + NEARER.lifts * phase.inside * much) * Math.max(0.12, Math.min(3, expOf(much * (NEARER.relief * (walled + 0.7 * finer) + NEARER.turned * turned - NEARER.sinks))));
}
/** How much of the galaxy's light the dust of a dark cloud throws toward one who looks along a unit way, against as much every way alike. (`sky`: the way most of it comes from, as long as the share that does.) */
export function thrownOn(sky: SkyLight, dx: number, dy: number, dz: number): number {
  const share = Math.sqrt(sky[0] * sky[0] + sky[1] * sky[1] + sky[2] * sky[2]);
  if (share < 1e-6) return 1;
  const g = SKYLIT.on;
  const under = 1 + g * g - (2 * g * (dx * sky[0] + dy * sky[1] + dz * sky[2])) / share;
  return 1 - Math.min(1, share) + (Math.min(1, share) * (1 - g * g)) / (under * Math.sqrt(under));
}
/** How bright the skin is at a place on it: the hard light that is left when it gets there, by how squarely its bumps face the way it comes, and how much of it is on the line. */
function skinAt(v: Volume, air: Float32Array, x: number, y: number, z: number, g: number, dx: number, dy: number, dz: number): number {
  const { n, cells, m } = v;
  fingerAt(v, x, y, z);
  const [ux, uy, uz] = finger;
  const grain = (px: number, py: number, pz: number): number => {
    const fine = grainAt(px, py, pz, 1);
    const out = v.kind === 'planetary' ? 0 : LOOK.fingers * greatest[0] + (phase.near > 0 ? towersAt(px, py, pz, along) : 0);
    gasHere(cells, n, px + ux * out, py + uy * out, pz + uz * out);
    return there[0] + GRAIN * fine;
  };
  // Which way it faces, by its own bumps: toward where the front came from.
  const by = phase.near > 0 ? 0.007 + (Math.max(0.0012, phase.pixel * along * 1.5) - 0.007) * phase.near : 0.007;
  const own = grain(x, y, z);
  let [ax, ay, az] = [own - grain(x + by, y, z), own - grain(x, y + by, z), own - grain(x, y, z + by)];
  const long = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
  [ax, ay, az] = [ax / long, ay / long, az / long];
  // (The light is asked for a little before the wall, where none of it is spent yet.)
  const off = 0.045;
  airAt(air, m, x + ax * off, y + ay * off, z + az * off);
  if (here[5] <= 0) return 0;
  // (Each sun by itself: two that light a thin wall from both sides must not undo each other.)
  let falls = 0;
  const round = NEARER.round * NEARER.rims * phase.inside;
  for (let k = 0; k < v.strong.length; k += 1) {
    const l = v.lamps[v.strong[k]];
    const [tx, ty, tz] = [l.x - x, l.y - y, l.z - z];
    const faces = (ax * tx + ay * ty + az * tz) / Math.sqrt(tx * tx + ty * ty + tz * tz + 1e-6);
    const lit = round > 0 ? (faces + round) / (1 + round) : faces;
    if (lit > 0) falls += lit * sampleOf(v.falls, k * m ** 3, m, x + ax * off, y + ay * off, z + az * off);
  }
  // (It is thin and clear: seen edge on there is more of it on the line, so ridges burn and broad faces are dim.)
  const edge = Math.min(6 + (NEARER.edge - 6) * phase.inside * (1 - NEARER.rims), 1 / (Math.abs(ax * dx + ay * dy + az * dz) + 0.1));
  return falls * edge * smooth(0, 0.35, g);
}

/** What lies between the samples round a place, in the block that begins at `from`. */
function sampleOf(field: Float32Array, from: number, n: number, x: number, y: number, z: number): number {
  const most = n - 1.001;
  const gx = Math.max(0, Math.min(most, (x + 1) * 0.5 * n - 0.5));
  const gy = Math.max(0, Math.min(most, (y + 1) * 0.5 * n - 0.5));
  const gz = Math.max(0, Math.min(most, (z + 1) * 0.5 * n - 0.5));
  const [ix, iy, iz] = [gx | 0, gy | 0, gz | 0];
  const [fx, fy, fz] = [gx - ix, gy - iy, gz - iz];
  const o = from + (iz * n + iy) * n + ix;
  const row = (at: number): number => (field[at] * (1 - fx) + field[at + 1] * fx) * (1 - fy) + (field[at + n] * (1 - fx) + field[at + n + 1] * fx) * fy;
  return row(o) * (1 - fz) + row(o + n * n) * fz;
}

/** The gas at a place, and (`there`) when the front reaches it: the two lie side by side, so they are read as one. */
const there = new Float64Array(1);
function gasHere(cells: Uint16Array, n: number, x: number, y: number, z: number): number {
  const gx = (x + 1) * 0.5 * n - 0.5;
  const gy = (y + 1) * 0.5 * n - 0.5;
  const gz = (z + 1) * 0.5 * n - 0.5;
  if (gx < 0 || gy < 0 || gz < 0 || gx >= n - 1 || gy >= n - 1 || gz >= n - 1) {
    there[0] = 0;
    return 0;
  }
  const ix = gx | 0;
  const iy = gy | 0;
  const iz = gz | 0;
  const fx = gx - ix;
  const fy = gy - iy;
  const fz = gz - iz;
  const o = ((iz * n + iy) * n + ix) * 2;
  const q = o + n * 2;
  const p = o + n * n * 2;
  const r = p + n * 2;
  const wa = (1 - fx) * (1 - fy) * (1 - fz);
  const wb = fx * (1 - fy) * (1 - fz);
  const wc = (1 - fx) * fy * (1 - fz);
  const wd = fx * fy * (1 - fz);
  const we = (1 - fx) * (1 - fy) * fz;
  const wf = fx * (1 - fy) * fz;
  const wg = (1 - fx) * fy * fz;
  const wh = fx * fy * fz;
  there[0] = (cells[o + 1] * wa + cells[o + 3] * wb + cells[q + 1] * wc + cells[q + 3] * wd + cells[p + 1] * we + cells[p + 3] * wf + cells[r + 1] * wg + cells[r + 3] * wh) * FRONT_BY;
  return (cells[o] * wa + cells[o + 2] * wb + cells[q] * wc + cells[q + 2] * wd + cells[p] * we + cells[p + 2] * wf + cells[r] * wg + cells[r + 2] * wh) * GAS_BY;
}
