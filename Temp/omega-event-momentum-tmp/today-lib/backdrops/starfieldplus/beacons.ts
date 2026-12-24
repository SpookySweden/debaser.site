/**
 * SCALE STRETCH L1, THE BEACONS (OMEGA-STRUCTURE's SCALE-STRETCH.md sections 17.2 and 20, card 4; Luke, 2026-12-12: "the
 * gear but also implementations that make it better for us ... we need some layers on top that cooperate with the lods
 * too"). Pure numbers, not wired yet: the tiers' weights and the GLARE's cross, for the sky to read once G0's rulers
 * (`stretch.ts`) land.
 *
 * Three new tiers on the far stages' ladder (`stages.ts`), each handed over by the stages' own kind of cross-fade (smooth in
 * size on the screen, each system's own small offset, so nothing pops and a crowd does not switch together):
 * - GLARE, a sun while you fall toward it: still one cell, but its cross of light lengthens and brightens with every roll,
 *   by its own light (a hot giant's long, a cool dwarf's short) and how near you are. It fills the stretch the STARS ratio
 *   adds between the SPARK and the HALO; with STARS at 1 (today) it is never shown and the ladder is today's exactly.
 * - BEACON, a world or moon too small to draw: one cell in its own ink, never fainter than `BEACON_FLOOR`, so nothing
 *   vanishes when small. It hands over to the DISC as the world grows on the screen.
 * - MOON HALO, a world's moons as cells round it: in as their orbits open on the screen, as a system's HALO comes in.
 * Every weight is smooth in size on the screen: there is no switch to flicker.
 */
import { offsetOf, SPARK_AT, sparkWeight } from './stages';

/**
 * The BEACON and the MOON HALO drawn in OMEGA's sky (`sim.ts`); off, a small world is drawn as before L1 (a check's before and
 * after). The GLARE (`glareFor`) is built (TRUE BODIES, 2026-12-18) but its call in `sim.ts` waits for G1: with STARS at 1 it is
 * never shown anyway.
 */
export const BEACONS = { on: true };

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Smooth 0 to 1 across [a, b] (zero slope at both ends, so a hand-over has no corner either). */
const ease = (a: number, b: number, v: number): number => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** A sun's look, the weights of its tiers by its system's size on the screen: they always sum to 1. */
export type SunTiers = { spark: number; glare: number; open: number };

/**
 * The weights of a sun's tiers at reach `r` (cells) on the screen, system `k`, with the system drawn `stars` times smaller in
 * the galaxy (SCALE-STRETCH's STARS ratio; 1 today). OPEN is the HALO and WHOLE (`stages.ts`'s `haloWeight` and the planets).
 * The SPARK hands over to the GLARE where the system would have opened without the gulf (its reach times `stars` at the
 * stages' middle), and the GLARE to the HALO where the stages always open it.
 */
export function sunTiers(r: number, k: number, stars = 1): SunTiers {
  const before = sparkWeight(r, k);
  const spark = stars <= 1 ? before : sparkWeight(r * stars, k);
  return { spark, glare: before - spark, open: 1 - before };
}

/**
 * How far through the fall a sun is (0: where its GLARE starts, 1: where it opens), in rolls, the same at any STARS: the
 * share of the gulf's logarithm crossed.
 */
export function fallOf(r: number, k: number, stars: number): number {
  if (stars <= 1) return 1;
  const middle = SPARK_AT * (1 + offsetOf(k));
  return clamp01(Math.log((r * stars) / middle) / Math.log(stars));
}

/** The Sun's surface, for a sun's light. */
const SUN_KELVIN = 5772;
/** A sun's light in Suns from its size in the Sun's and its surface in kelvin. */
export const lightOfSun = (radius: number, kelvin: number): number => radius * radius * (kelvin / SUN_KELVIN) ** 4;

/** The GLARE's cross: each arm `ARM_LEAST` cells at the start of a fall for the faintest sun, up to `ARM_MOST`. */
export const ARM_LEAST = 1;
export const ARM_MOST = 7;
/** The span of light the arms tell apart: a hundredth of the Sun's to ten thousand Suns (a cool dwarf to a hot giant). */
const LIGHT_LEAST = 0.01;
const LIGHT_MOST = 10_000;
/** How bright the GLARE's cell is at the start of the fall and where the sun opens (of its colour). */
export const GLARE_LIGHT_FROM = 0.45;
export const GLARE_LIGHT_TO = 1;

/** A sun's glare now: the length of each arm of its cross in cells, and the light of its cell and arms (of its colour). */
export type Glare = { arm: number; light: number };

/**
 * The GLARE of a sun of `radius` (the Sun's) at `kelvin`, `fall` of the way through the fall (`fallOf`). By its light, never
 * its disc: two suns of equal light have equal glare whatever their sizes. Longer and brighter with every roll nearer.
 * NEARNESS LEADS (SCALE-STRETCH 23.4 rule 1, as re-ruled 2026-12-19): the arm's length is a tenth of its end length at the start of the fall and
 * rises as ten to the power of (near - 1) to the whole at the end, times 0.45 to 1 for its light; the cell's light goes by nearness alone. A near
 * faint sun has a longer cross and a brighter cell than a far bright one ("a blue star behind a red star may look closer"): the one at least a third
 * further through its fall has both, whatever their lights; of two suns equally near the brighter has the longer cross and the cells are equal.
 */
export function glareOf(radius: number, kelvin: number, fall: number): Glare {
  const light = lightOfSun(radius, kelvin);
  // The faintest sun still has a little cross to grow, so every sun's glare lengthens as you near it.
  const own = 0.1 + 0.9 * clamp01(Math.log(light / LIGHT_LEAST) / Math.log(LIGHT_MOST / LIGHT_LEAST));
  const near = clamp01(fall);
  return {
    arm: ARM_LEAST + (ARM_MOST - ARM_LEAST) * 10 ** (near - 1) * (0.45 + 0.55 * own),
    light: GLARE_LIGHT_FROM + (GLARE_LIGHT_TO - GLARE_LIGHT_FROM) * near,
  };
}

/**
 * The cells of a GLARE's cross (SCALE-STRETCH 17.2, drawn by TRUE BODIES): `dx`, `dy` the offset of each from the sun's own cell
 * (never (0, 0): the sun's cell is the sun's), `w` how much of the sun's colour it shows (0 to 1). Kept by the caller, filled in
 * place, so nothing is made a frame.
 */
export type GlareCells = { dx: Int32Array; dy: Int32Array; w: Float32Array };
/** Four arms of at most `ARM_MOST` cells. */
export const GLARE_MOST = 4 * Math.ceil(ARM_MOST);
export const newGlareCells = (): GlareCells => ({ dx: new Int32Array(GLARE_MOST), dy: new Int32Array(GLARE_MOST), w: new Float32Array(GLARE_MOST) });
/** The cross the sky draws (one at a time: `glareFor` fills it, the caller draws it at once). */
export const GLARE_CELLS: GlareCells = newGlareCells();
const ARM_WAYS: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * A cross of `arm` cells on each of its four arms, with `strength` (0 to 1) of the sun's colour at its brightest, written into
 * `out`; the number of cells. An arm's last cell is lit by the part of it the arm reaches (so a growing arm brightens that cell
 * in, never switches it on), and the light falls along the arm, strongest next to the sun's cell, a little left at the tip.
 */
export function glareCross(out: GlareCells, arm: number, strength: number): number {
  let n = 0;
  if (!(arm > 0) || !(strength > 0)) return 0;
  const reach = Math.min(Math.ceil(arm), Math.ceil(ARM_MOST));
  for (const [ax, ay] of ARM_WAYS) {
    for (let s = 1; s <= reach; s += 1) {
      const cover = Math.min(1, arm - (s - 1));
      if (cover <= 0) break;
      out.dx[n] = ax * s;
      out.dy[n] = ay * s;
      out.w[n] = strength * cover * (1 - (s - 0.5) / (arm + 0.5));
      n += 1;
    }
  }
  return n;
}

/**
 * The GLARE of the sun of system `k` of `radius` (the Sun's) and `kelvin`, whose system is `r` cells across on the screen, drawn
 * `stars` times smaller in its galaxy: its cross written into `out`, the number of cells. None while STARS is 1 (the ladder is
 * today's exactly) and none while the sun is wholly a SPARK or wholly open (`sunTiers`: the cross comes in as the SPARK goes and
 * goes as the HALO opens, so no cell switches).
 */
export function glareFor(r: number, k: number, stars: number, radius: number, kelvin: number, out: GlareCells): number {
  if (stars <= 1) return 0;
  const tiers = sunTiers(r, k, stars);
  if (tiers.glare <= 0) return 0;
  const g = glareOf(radius, kelvin, fallOf(r, k, stars));
  return glareCross(out, g.arm, tiers.glare * g.light);
}

/**
 * THE SUN KEEPS ITS CROSS INSIDE ITS OWN SYSTEM (SCALE-STRETCH 23.4 rule 2). At true size the sun of the system you are in is under a cell
 * wide from the system's view, so a cross is what shows it. The cross is not given up when the system opens: it hands over to the sun's disc,
 * full while the disc is under `OWN_FULL` cells in radius, gone by `OWN_GONE`, smooth between. Its arms are the sun's own at the end of its fall.
 */
export const OWN_FULL = 2;
export const OWN_GONE = 6;
/** How much of its cross the sun you are in shows, by its disc's radius on the screen (cells). */
export const ownCrossWeight = (disc: number): number => 1 - ease(OWN_FULL, OWN_GONE, disc);
/**
 * The cross of the sun you are in, written into `out`; the number of cells (none once its disc is over `OWN_GONE`). Pulled back out of its system it goes down the ladder every
 * other sun's does: `fall` how far through its fall it is (`fallOf`: 1 in its system) and `shown` its share (1 - its SPARK: none left once it is a SPARK, so from its galaxy's far
 * end it is a dot like the rest).
 */
export function ownCrossFor(radius: number, kelvin: number, disc: number, out: GlareCells, fall = 1, shown = 1): number {
  const weight = ownCrossWeight(disc) * shown;
  if (weight <= 0) return 0;
  const g = glareOf(radius, kelvin, fall);
  return glareCross(out, g.arm, weight * g.light);
}

/** A world's or moon's look: one cell in its own ink (BEACON) or its drawn disc (DISC); they sum to 1. */
export type WorldTiers = { beacon: number; disc: number };

/** The BEACON hands over to the DISC across this radius on the screen (cells), each world's middle its own. */
export const DISC_FROM = 0.5;
export const DISC_FULL = 1.5;
/** A BEACON's cell is never fainter than this (of the world's ink), however small the world is on the screen. */
export const BEACON_FLOOR = 0.55;

/** The weights of world `id`'s tiers at radius `rho` (cells) on the screen. */
export function worldTiers(rho: number, id: number): WorldTiers {
  const shift = 1 + offsetOf(id) * 0.5;
  const disc = ease(DISC_FROM * shift, DISC_FULL * shift, rho);
  return { beacon: 1 - disc, disc };
}

/** The light of a BEACON's cell (of the world's ink) at radius `rho` on the screen: whole at a cell, never under the floor. */
export function beaconLight(rho: number): number {
  return BEACON_FLOOR + (1 - BEACON_FLOOR) * clamp01(rho / DISC_FROM);
}

/**
 * A BEACON IS A CELL OF ITS OWN (SCALE-STRETCH 23.4 rule 3). A world or moon whose disc is under half a cell (`DISC_FROM`, each its own a little more
 * or less: `worldTiers`) is drawn as exactly one cell at its centre in its own ink, over whatever the sky has there, at `beaconLight` (never under
 * `BEACON_FLOOR`); it hands over to the disc by `worldTiers`, as designed, so the two never leave a world lit by neither. This is that cell's light
 * (of the world's ink) at disc radius `rho` cells, world `id`; the dark side's lift (`beaconed`) stays for the discs between half a cell and one
 * and a half and is not this cell. Today a body under half a cell lights nothing: there is no disc to lift.
 */
export function beaconCell(rho: number, id: number): number {
  return worldTiers(rho, id).beacon * beaconLight(rho);
}

/**
 * THE WAKE (SCALE-STRETCH 23.4 rule 4). A star and a small world are both one cell; what tells them apart is that a world leaves a wake on its orbit:
 * the orbit's dotted line is brighter just behind the body, from `orbitLight` up to `WAKE_PEAK` of the body's own light at the body, falling back to
 * the orbit's own over the `WAKE_TURN` of a turn behind it, and nothing ahead of it (it is where the body has just been, so it is true). Only while the
 * body is a beacon or a small disc: it fades out as the disc grows from `WAKE_FULL` to `WAKE_GONE` cells in radius. `behind` is how far round the
 * orbit behind the body the dot is, in turns (0 at the body, 0.25 a quarter turn behind; negative ahead). Returns the dot's light.
 */
export const WAKE_PEAK = 0.8;
export const WAKE_TURN = 0.25;
export const WAKE_FULL = 1;
export const WAKE_GONE = 3;
export function wakeOf(behind: number, orbitLight: number, bodyLight: number, disc: number): number {
  if (!(behind >= 0) || behind >= WAKE_TURN) return orbitLight;
  const peak = Math.max(orbitLight, WAKE_PEAK * bodyLight);
  const wake = peak - (peak - orbitLight) * ease(0, WAKE_TURN, behind);
  const keep = 1 - ease(WAKE_FULL, WAKE_GONE, disc);
  return orbitLight + (wake - orbitLight) * keep;
}

/**
 * How far round its orbit, in turns of time, a dot is BEHIND the body (the wake's `behind`): `bodyM` the body's mean anomaly (what `placeOnOrbit` works
 * out as `m`, any whole number of turns), `dotE` the dot's eccentric anomaly (what `pointOnEllipse` takes as its angle), `e` the orbit's eccentricity. In
 * [0, 1): 0 at the body, 0.25 a quarter of the period behind it, near 1 just ahead of it (where the wake is none).
 */
export function behindOf(bodyM: number, dotE: number, e: number): number {
  const turn = Math.PI * 2;
  const gap = bodyM - (dotE - e * Math.sin(dotE));
  const behind = (((gap % turn) + turn) % turn) / turn;
  // The dot at the body itself, to rounding, is at the body (not a whole turn ahead of it).
  return behind > 1 - 1e-9 ? 0 : behind;
}

/**
 * THE NEAR ARC IS BRIGHTER (SCALE-STRETCH 23.4 rule 5). An orbit seen at a slant is an oval; its dots are lit by how near they are to you, the far half
 * at `ARC_FAR` of the near half, smooth between, so the oval reads as a ring lying in depth and a world on the bright arc is on your side of its sun.
 * `depth` the dot's depth, `near` and `far` the orbit's nearest and farthest dots'. Face-on (no depth between them) all are equal. A factor of the
 * dot's own light, 1 at the nearest.
 */
export const ARC_FAR = 0.5;
export function arcLight(depth: number, near: number, far: number): number {
  if (!(far - near > 1e-9)) return 1;
  return 1 - (1 - ARC_FAR) * ease(near, far, depth);
}

/**
 * How much of a world's MOON HALO shows, its moons' orbits `reach` cells across on the screen, world `id`: none while they
 * sit inside its BEACON, all of it once they open, as a system's HALO comes in (`stages.ts`).
 */
export function moonHaloWeight(reach: number, id: number): number {
  const middle = SPARK_AT * (1 + offsetOf(id));
  return ease(middle * 0.8, middle * 1.2, reach);
}
