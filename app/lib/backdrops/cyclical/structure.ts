import { grainLumpSteps } from '../starfieldplus/in-view';
import { RICH_SUNS, setCore } from '../starfieldplus/skydial';
import { seeded, UNIVERSE_SEED, universeSteps, type Hole, type StarSystem } from '../starfieldplus/universe';
import { COUNTS, heartRadius, layoutSteps, LY_PER_UNIT, RADIUS, SPAN, type Kind } from './layout';
import { skeletonOf } from './skeleton';
import { seatPlaces } from './seats';
import { chartSteps, type Chart } from './chart';
import { anchorPlaces, sortSystems } from './sorts';
import { fieldFor } from './field';
import { formedField } from './form-field';
import type { Form } from './form-look';
import { RED_AGE } from './phase-layer';
import { varietySteps } from './variety';
import { HOLE_FAR } from '../starfieldplus/hole-far';
import { darkOfSuns, KIND_IDS, patchIndexOf, type Cast, type Heart } from './places';
import { CYCLICAL_SEED, H, hash, W } from './rails';
import type { Cloud } from '../starfieldplus/nebulae';
import type { SkyField } from '../starfieldplus/starsky';
import { cloudSteps, makeClouds, makeMoreClouds, moreCloudSteps } from './clouds';
import { grainSteps, lightSteps, makeGrains, type Grains } from './grains';
import { longOf, SMUDGE, smudgeRadius, ZOOM } from './sim';

/**
 * CYCLICAL OMEGA's structure hook-up (OMEGA-STRUCTURE design, part 8): what a galaxy hands STARFIELDPLUS's `newStars` (systems,
 * holes, span), and what the galaxy tells the corner label (kind, width, heart, how far from it). PORTABLE: pure, seeded, no
 * clock, no browser; it knows no engine (the state it reads from is passed in as plain numbers).
 *
 * A galaxy's systems are `makeUniverse(seed)`'s, copied and placed by `layout.ts`; the galaxy's black holes are the layout's
 * (the heart first, marked `giant`, then the small ones in the gaps). HOME's are THE universe's own 320, in order, so every
 * name, planet and find is the same and only where each sits changes, and only here: STARFIELDPLUS the background is untouched.
 */

/** One switch (the design's `HOME_ISLANDS`): on, HOME gets the islands and a 4-million-sun heart; off, it is STARFIELDPLUS's packed layout dot for dot. */
export const HOME_ISLANDS = { on: true };

/** What a galaxy is: its kind and heart (null for a dwarf), from `places.ts`. `home` keeps all 320 of THE universe's systems. `tilt` and `size`: its dot's, as the cosmos draws it (`tiltOf`, `sizeStepOf`). */
export type GalaxySpec = { kind: Kind; heart: Heart | null; home?: boolean; tilt?: number; size?: number; /** GALAXIES THAT LIVE: how it lies, the sine of its angle to the eye (`sim.ts` lieOf). */ lie?: number; cast?: Cast };

/**
 * A galaxy's portrait (GALAXY-VIEW V2): what the far view draws and where it ends, handed to `newStars` for the camera and the
 * grains. `radius`: the shape's radius as built, in the galaxy's units. The three `end` numbers are the oval the cosmos draws for
 * this galaxy at zoom 48 (the far end's size, flatness and tilt: so the two pictures agree): `endCells` the oval's long half in
 * cells, `endFlat` its short over its long (0 to 1), `endTilt` its angle in radians. `grains`: the galaxy's other suns.
 * They are read from what the cosmos draws with (`ovalOf`, `tiltOf`), so the two cannot come apart. `field`: its gas, dust and young stars by place (LIVING SKY, `field.ts`).
 */
export type Portrait = { radius: number; endCells: number; endFlat: number; endTilt: number; grains: Grains; clouds: Cloud[]; moreClouds?: () => readonly Cloud[]; skyField: (age: number | undefined, form?: Form | null) => SkyField; field?: ReturnType<typeof fieldFor> };

/** What the readings are read from. */
export type Structure = {
  kind: Kind;
  heart: Heart | null;
  /** Width in light-years as built, the gulf round the heart, the court's indexes (into the systems), the span. */
  acrossLy: number;
  gulf: number;
  court: number[];
  span: number;
  portrait: Portrait;
  /** The part of the colour wheel its suns keep to (`castOf`, places.ts); null where none is given. */
  cast: Cast | null;
  /** GALAXY MEANING M4: which suns are joined and how (`chart.ts`), made once with the galaxy from its skeleton and layout. Nothing draws it yet (`CHART.on`). */
  chart: Chart;
};

/**
 * The oval the cosmos draws at its nearest zoom for a galaxy of this kind (`sim.ts` `shapeAt`): its long half in cells, and
 * its short half over its long (only a spiral's is flat). `size`: its dot's step (`sizeStepOf`; 0 the kind's own size). `lie`: how it lies, its dot's (`lieOf`; 0 as they all did).
 */
export function ovalOf(kind: Kind, size = 0, lie = 0): { cells: number; flat: number } {
  const r = smudgeRadius(ZOOM.most, KIND_IDS.indexOf(kind) | (size << 8));
  const long = kind === 'spiral' ? longOf(ZOOM.most) : 1;
  return { cells: r * long, flat: kind === 'spiral' ? lie || SMUDGE.flat / long : 1 };
}

/** How far the cosmos turns the oval of the galaxy in patch `patch` (`sim.ts` `traitsOf`), clockwise from level. */
export function tiltOf(patch: number): number {
  return ((hash(CYCLICAL_SEED, 32, patch) & 31) * Math.PI) / 32;
}

/** Galaxy `seed`'s portrait: the radius as built, the oval's end numbers (`tilt`: its dot's; by the seed where no dot is known; a round one has none), the grains. */
export function portraitOf(kind: Kind, seed: number, radius: number, heartR: number, tilt = seeded((seed ^ 0x7a3c19d5) >>> 0)() * Math.PI, size = 0, grains = makeGrains(kind, seed, radius, heartR), clouds = makeClouds(kind, seed, radius, heartR), extra?: readonly Cloud[], lie = 0): Portrait {
  const end = ovalOf(kind, size, lie);
  // (LIVING SKY part 3: the far stars read the galaxy's field at the stage its age is at: `young` to 0.25, `burning` to 0.6, `fading` to 1, then `spent`.
  // The age asked with is its suns', which stops at RED_AGE of that (`phase-layer.ts`); an age moves in small steps, so the last may stop just short.)
  const skyField = (age: number | undefined, form?: Form | null): SkyField => {
    const lived = age === undefined ? 0 : age / RED_AGE;
    return formedField(kind, seed, radius, lived < 0.25 ? 'young' : lived < 0.6 ? 'burning' : lived < 0.99 ? 'fading' : 'spent', form);
  };
  // (The SKY dial's extra ones: made ahead with the galaxy, `extra`; else dealt when it is first turned past 50.)
  let more = extra;
  const moreClouds = (): readonly Cloud[] => (more ??= makeMoreClouds(kind, seed, radius, heartR, clouds.length));
  return { radius, endCells: end.cells, endFlat: end.flat, endTilt: end.flat < 1 ? tilt : 0, grains, clouds, moreClouds, field: fieldFor(kind, seed, radius, 'young'), skyField };
}

export type Built = { systems: StarSystem[]; holes: Hole[]; span: number; structure: Structure; portrait: Portrait };

/** Galaxy `seed` as `newStars` takes it. */
export function buildGalaxy(seed: number, spec: GalaxySpec): Built {
  return finishBuild(buildSteps(seed, spec));
}

/** A galaxy being made, a small piece at a time: the last piece hands it over. */
export type Building = Generator<void, Built, void>;

/** The rest of a galaxy being made, all at once. */
export function finishBuild(steps: Building): Built {
  for (;;) {
    const step = steps.next();
    if (step.done === true) return step.value;
  }
}

/** Galaxy `seed` made a system at a time, then its layout, then its portrait (`galaxies.ts` makes one ahead over frames). */
export function* buildSteps(seed: number, spec: GalaxySpec): Building {
  const input = yield* universeSteps(spec.home === true ? UNIVERSE_SEED : seed);
  // A spiral's suns follow its field (LIVING SKY part 5): knots where the arm is rich, loners out in the dark.
  yield;
  const field = spec.kind === 'spiral' ? fieldFor('spiral', seed, RADIUS.spiral, 'young') : undefined;
  // GALAXY MEANING M2: the skeleton (from the kind, seed and heart alone), and the sun that sits on each of its seats (fixed list places).
  const heartR = spec.kind === 'dwarf' ? 0 : (spec.heart?.r ?? heartRadius(spec.kind, seed));
  const skeleton = skeletonOf(spec.kind, seed, RADIUS[spec.kind], heartR);
  yield;
  const count = spec.home === true ? input.length : Math.min(input.length, COUNTS[spec.kind]);
  const seated = { skeleton, places: seatPlaces(skeleton, count) };
  // GALAXY MEANING M3 hook-up: the sorts (most suns poor, a few rich, the richest on the anchor seats), between the universe's
  // systems and the layout. HOME is not sorted: it is THE universe's own systems, worlds and all (the coordinator, 2026-12-13).
  // The first `count` come back as copies in the places the layout fills; a swapped one carries `from` (its place as made).
  let sortedInput: StarSystem[] = input;
  if (spec.home !== true) {
    const hidden = skeleton.anchors.filter((i) => skeleton.seats[i].hidden).length;
    const unknown = new Set<number>();
    seated.places.forEach((place, i) => {
      const s = skeleton.seats[i];
      if (place >= 0 && skeleton.roughAt(s.x, s.y, s.z) >= 0.5) unknown.add(place);
    });
    const sorted = sortSystems(input, { seed, count, wealth: skeleton.wealth, anchors: anchorPlaces(skeleton.anchors.length, hidden), unknown });
    sortedInput = [...sorted.systems.map((s, place) => (sorted.from[place] !== place ? { ...s, from: sorted.from[place] } : s)), ...input.slice(count)];
  }
  const placed = yield* layoutSteps(spec.kind, seed, sortedInput, { heartR: spec.heart?.r, count: spec.home === true ? input.length : undefined, field, rich: spec.home === true ? undefined : RICH_SUNS[spec.kind], seated });
  // SCALE STRETCH V1: the galaxy's born variety (pairs, triples, many moons, tight cold systems), dealt on the placed copies:
  // the same order, places and count; the odd places untouched (CYCLICAL's terms, 2026-12-12). HOME is not dealt: it is THE
  // universe's own systems, worlds and all, the same with its islands on or off (the coordinator, 2026-12-13). A piece of its
  // own (about 1 to 6 ms a galaxy), so a galaxy made ahead over frames doesn't add it to the layout's frame.
  yield;
  const lay = spec.home === true ? placed : { ...placed, systems: (yield* varietySteps(placed.systems, { seed, count: placed.core })).systems };
  setCore(lay.systems, lay.core); // SKY: the first `core` are the galaxy's own
  yield;
  // GALAXY MEANING M4 hook-up: the chart, from the layout (the galaxy's own suns, the sun on each seat, which are charted) and the
  // skeleton (its seats, every link of it as a run of two seats (M4b: a giant has links only), the uncharted part). About 2 ms for a spiral: a piece of its own.
  const chart = yield* chartSteps(
    { kind: spec.kind, systems: lay.systems, holes: lay.holes, seats: lay.seats, charted: lay.charted, core: lay.core },
    { seats: skeleton.seats, trunks: skeleton.edges.map(([a, b]) => [a, b]), roughAt: skeleton.roughAt },
  );
  yield;
  const grains = yield* lightSteps(yield* grainSteps(spec.kind, seed, lay.radius, lay.heart?.r ?? 0, spec.heart?.suns), lay.systems.slice(0, lay.core));
  yield* grainLumpSteps(grains);
  yield;
  const clouds = yield* cloudSteps(spec.kind, seed, lay.radius, lay.heart?.r ?? 0);
  yield;
  const extra = yield* moreCloudSteps(spec.kind, seed, lay.radius, lay.heart?.r ?? 0, clouds.length);
  yield;
  const portrait = portraitOf(spec.kind, seed, lay.radius, lay.heart?.r ?? 0, spec.tilt, spec.size, grains, clouds, extra, spec.lie);
  return {
    systems: lay.systems,
    // THE HOLE IS FAR: the great one at the size its mass gives it.
    holes: HOLE_FAR.on && spec.heart !== null ? lay.holes.map((hole) => (hole.giant === true ? { ...hole, truly: { dark: darkOfSuns((spec.heart as Heart).suns, LY_PER_UNIT), gulf: lay.gulf } } : hole)) : lay.holes,
    span: lay.span,
    structure: { kind: spec.kind, heart: spec.heart, acrossLy: lay.acrossLy, gulf: lay.gulf, court: lay.court, span: lay.span, portrait, cast: spec.cast ?? null, chart },
    portrait,
  };
}

let HOME_BUILT: Built | null = null;
const homeSpec = (heart: Heart): GalaxySpec => ({ kind: 'spiral', heart, home: true, tilt: tiltOf(patchIndexOf(W / 2, H / 2)) });

/** HOME with its islands and heart, made once for the page; null when `HOME_ISLANDS` is off. */
export function homeBuilt(heart: Heart): Built | null {
  if (!HOME_ISLANDS.on) return null;
  HOME_BUILT ??= finishBuild((homeSteps ??= buildSteps(UNIVERSE_SEED, homeSpec(heart))));
  homeSteps = null;
  return HOME_BUILT;
}

/** HOME being made ahead, until it is made. */
let homeSteps: Building | null = null;

/** HOME made a piece further, to be there when it is dived into: true when there was nothing left of it to make (or `HOME_ISLANDS` is off). */
export function homeAhead(heart: Heart): boolean {
  if (!HOME_ISLANDS.on || HOME_BUILT !== null) return true;
  const step = (homeSteps ??= buildSteps(UNIVERSE_SEED, homeSpec(heart))).next();
  if (step.done !== true) return false;
  HOME_BUILT = step.value;
  homeSteps = null;
  return false;
}

/** The structure of the galaxy a sky state was made for (the state is STARFIELDPLUS's; what it is, is ours). */
export const STRUCTURE_OF = new WeakMap<object, Structure>();

/** The action id of OMEGA's TO THE HEART key (def.ts spells it the same; the dive check holds that). */
export const TO_HEART = 'toheart';

export const KIND_CODES: readonly Kind[] = ['dwarf', 'spiral', 'giant'];

/** A planet's orbit in AU from its size in the universe's units (`edit-model.ts` UNITS.auPerUnit: the nearest planets sit about 1 AU out). */
const AU_PER_UNIT = 0.25;

export type Reading = { id: string; label: string; value: number; most: number; quiet: true };

const NEXT = { system: -1, shown: -1, systems: null as readonly StarSystem[] | null, ly: 0 };

/** The distance in light-years from a system to the nearest other of the first `shown` (kept for the one asked last: the label asks every frame). */
function nextSunLy(systems: readonly StarSystem[], k: number, shown: number): number {
  if (NEXT.systems === systems && NEXT.system === k && NEXT.shown === shown) return NEXT.ly;
  const a = systems[k];
  let best = Infinity;
  const n = Math.min(shown, systems.length);
  for (let j = 0; j < n; j += 1) {
    if (j === k) continue;
    best = Math.min(best, Math.hypot(systems[j].x - a.x, systems[j].y - a.y, systems[j].z - a.z));
  }
  NEXT.systems = systems;
  NEXT.system = k;
  NEXT.shown = shown;
  NEXT.ly = Number.isFinite(best) ? best * LY_PER_UNIT : Number.NaN;
  return NEXT.ly;
}

/**
 * The quiet readings the corner label's distance line reads (`readout.ts` `whereLine`): the galaxy's kind, width and heart; with
 * a system visited, light-years from the heart (a dwarf's: from the middle) and to the next sun; at a planet, its AU.
 */
export function structureReadings(s: Structure, systems: readonly StarSystem[], visit: { system: number; planet: number; heart?: unknown } | null, shown: number, heartLy = 0): Reading[] {
  const quiet = true as const;
  const out: Reading[] = [
    { id: 'kind', label: 'KIND', value: KIND_CODES.indexOf(s.kind), most: 2, quiet },
    { id: 'galaxy-ly', label: 'WIDTH', value: s.acrossLy, most: s.acrossLy, quiet },
    { id: 'heart-suns', label: 'HEART', value: s.heart?.suns ?? 0, most: Math.max(1, s.heart?.suns ?? 0), quiet },
  ];
  const sun = visit === null ? undefined : systems[visit.system];
  if (visit === null || sun === undefined) return out;
  // TO THE HEART looks at the hole itself, whatever system it counts as a visit to.
  if (visit.heart !== undefined) return [...out, { id: 'heart-ly', label: 'FROM HEART', value: heartLy, most: Math.max(1, s.acrossLy), quiet }];
  const fromHeart = Math.hypot(sun.x, sun.y, sun.z) * LY_PER_UNIT;
  out.push({ id: 'heart-ly', label: 'FROM HEART', value: fromHeart, most: Math.max(1, s.acrossLy), quiet });
  const next = nextSunLy(systems, visit.system, shown);
  if (Number.isFinite(next)) out.push({ id: 'next-ly', label: 'NEXT SUN', value: next, most: Math.max(1, s.acrossLy), quiet });
  const planet = visit.planet >= 0 ? sun.planets[visit.planet] : undefined;
  if (planet !== undefined) out.push({ id: 'sun-au', label: 'FROM SUN', value: planet.a * AU_PER_UNIT, most: 30, quiet });
  return out;
}

/**
 * TO THE HEART: the court system to fly to (the first court system the galaxy shows), and the way to look so the heart is in
 * view past it: null in a dwarf (nothing to fly to), and when no court system is shown. `yaw` is the camera's way to the system,
 * as `goTo` keeps it, turned a little aside so the heart is not hidden behind the sun.
 */
export function heartVisit(s: Structure, systems: readonly StarSystem[], shown: number): { system: number; yaw: number; pitch: number } | null {
  if (s.heart === null) return null;
  const k = s.court.find((i) => i < shown && systems[i] !== undefined);
  if (k === undefined) return null;
  const at = systems[k];
  return { system: k, yaw: Math.atan2(-at.x, -at.z) + 0.6, pitch: -0.2 };
}

export { SPAN };
