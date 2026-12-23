/**
 * THE HUE RULE (TERRAIN-LOOK §13, THINK OMEGA-STRUCTURE 2026-12-12). Luke's Q5 answer: "a variaty depending on
 * cirmcstances some that are fully hued some gardually some not"; Q8: "By age, air and water (Recommended)"; the mix:
 * "More graded, about 3/4/3 (Recommended)"; the graded contrast: "Varies by world".
 *
 * A world is FULLY hued (every land biome a shade of its own colour), GRADED (natural in part, hued in part, along a
 * field: height, distance from water, or the angle to its sun) or NOT (natural colours, a lean of its colour only).
 * Pure: a world's numbers in, its look out.
 *
 *   sorted = air(thick) x (0.1 + 0.9 x young-to-settled(age))   (§13 softened, 2026-12-13: water no longer sorts a world
 *            on its own, and a young world with air is never wholly unsorted; dryness acts through the dust below)
 *   sky    = thick x the sun's tint (how far its sun is from white)
 *   dust   = age x thick x (1 - water)
 *   hue    = 1 - sorted x (1 - max(sky, dust))       FULLY >= 0.7, GRADED 0.25 .. 0.7, NOT below
 * Airless worlds (sorted 0) are always fully hued. A world with air locked to its sun is graded by the angle to it.
 * Measured over the 406 worlds a player can land on (air or water): 128 fully, 164 graded, 114 not (3.2 / 4.0 / 2.8 in 10;
 * Temp/terrain-q/tune5c.cjs, strip4.cjs).
 */
import { hash32 } from './noise';
import type { HueWorld } from './planet';

export type HueLook = 'fully' | 'graded' | 'not';
export type Hue = {
  look: HueLook;
  /** 0 natural .. 1 wholly its own colour. */
  hue: number;
  sorted: number;
  sky: number;
  dust: number;
  /** In words, for the sheets and the checks. */
  cause: string;
  /** What a graded world's change follows (null unless graded). */
  field: 'height' | 'water' | 'angle' | 'eye' | null;
  /** How loud a graded world's hued half is: 0 a soft tint .. 1 the dye furthest from its sea (from its seed). */
  loud: number;
  /** The age the rule used. */
  age: number;
};

export const FULLY = 0.7;
export const GRADED = 0.25;

const ease = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How far a sun is from white: 0 yellow-white (heat about 0.3, universe.ts's scale), 1 a deep red dwarf (0) or a blue giant (1). */
export const sunTintOf = (heat: number): number => (heat < 0.3 ? (0.3 - heat) / 0.3 : (heat - 0.3) / 0.7);

/**
 * The world's age for the rule. CYCLICAL OMEGA's age when it was given one (anything but makeWorld's 0.5, "as
 * STARFIELDPLUS makes it"); until then its system's own, from the system's part of its key: every world of one system
 * the same age, 0.05 young to 0.85 (short of spent, which freezes a world).
 */
export function hueAge(w: Pick<HueWorld, 'key' | 'age'>): number {
  if (w.age !== 0.5) return w.age;
  const at = /^(.*:s\d+)/.exec(w.key);
  const id = at === null ? w.key : at[1];
  let h = 2166136261;
  for (let n = 0; n < id.length; n += 1) h = Math.imul(h ^ id.charCodeAt(n), 16777619);
  return 0.05 + 0.8 * ((h >>> 0) / 4294967296);
}

const CACHE = new WeakMap<object, Hue>();

export function hueOf(w: HueWorld): Hue {
  const got = CACHE.get(w);
  if (got !== undefined) return got;
  const thick = w.thick ?? 0;
  const water = w.water ?? 0;
  const age = hueAge(w);
  const sorted = ease(0.15, 0.5, thick) * (0.1 + 0.9 * ease(0.15, 0.4, age));
  const sky = thick * sunTintOf(w.sunHeat ?? 0.3);
  const dust = age * thick * (1 - water);
  const hue = 1 - sorted * (1 - Math.max(sky, dust));
  let look: HueLook = hue >= FULLY ? 'fully' : hue >= GRADED ? 'graded' : 'not';
  let cause: string;
  let field: Hue['field'] = null;
  if (w.locked === true && thick >= 0.15 && look !== 'not') {
    look = 'graded';
    cause = 'locked to its sun';
    // (An EYE world's living ring is always its natural green, however strong the world's own colour.)
    field = w.kind === 'eye' ? 'eye' : 'angle';
  } else if (look === 'graded') {
    if (sky >= dust) {
      cause = 'thick air under a coloured sun';
      field = 'height';
    } else {
      cause = 'old and drying';
      field = 'water';
    }
  } else if (look === 'fully') {
    cause = thick < 0.15 ? 'no air to sort it' : age < 0.15 ? 'too young to be sorted' : sky >= dust ? 'very thick coloured air' : 'dust';
  } else cause = 'sorted by air and years under a white sun';
  const out: Hue = { look, hue, sorted, sky, dust, cause, field, loud: hash32(w.seed, 0x4e5d) / 4294967296, age };
  CACHE.set(w, out);
  return out;
}

/**
 * The hued share at a point (0 natural .. 1 hued), of height h (planet.ts units: the sea at 0, a temperate peak about 4)
 * and the sun's height there `mu` (cosine from overhead; only the angle field reads it). The world's strength sets where
 * the change falls. Never a line: the caller compares it with a ground-tied dither.
 */
export function shareAt(H: Hue, h: number, mu: number): number {
  if (H.look === 'fully') return 1;
  if (H.look === 'not') return 0;
  const m = (H.hue - GRADED) / (FULLY - GRADED);
  // Height: lowlands deep in the coloured air, peaks natural.
  if (H.field === 'height') return 1 - ease(0.3 + m * 1.2 - 0.35, 0.3 + m * 1.2 + 0.35, h);
  // Distance from water, with height above the sea standing in for it: coasts natural, the dry inland dust.
  if (H.field === 'water') return ease(0.6 - m * 0.5 - 0.25, 0.6 - m * 0.5 + 0.25, h);
  // An EYE world: its sand and burnt rock hued, from the ring's sunward edge in.
  if (H.field === 'eye') return ease(0.5, 0.75, mu);
  // Locked: the ground under its sun hued, the twilight ring natural.
  return ease(0.55 - m * 0.4, 0.85 - m * 0.4, mu);
}

/** Where a graded world's colour changes by height (`shareAt`'s half): the height, and whether its own colour lies below it. Null: it goes by its sun, not by height. */
export function changesAt(H: Hue): { at: number; below: boolean } | null {
  if (H.look !== 'graded' || (H.field !== 'height' && H.field !== 'water')) return null;
  const m = (H.hue - GRADED) / (FULLY - GRADED);
  return H.field === 'height' ? { at: 0.3 + m * 1.2, below: true } : { at: 0.6 - m * 0.5, below: false };
}

/** A colour's hue (degrees) and saturation (0..1). */
const hsv = (c: number): [number, number] => {
  const r = (c & 255) / 255;
  const g = ((c >>> 8) & 255) / 255;
  const b = ((c >>> 16) & 255) / 255;
  const mx = Math.max(r, g, b);
  const d = mx - Math.min(r, g, b);
  let h = 0;
  if (d > 0) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, mx > 0 ? d / mx : 0];
};
const apart = (x: number, y: number): number => {
  const d = Math.abs(x - y) % 360;
  return d > 180 ? 360 - d : d;
};
/** How far apart two colours' hues are, in degrees (HSV). */
export const huesApart = (a: number, b: number): number => apart(hsv(a)[0], hsv(b)[0]);
/** How far apart the inks must sit from the sea's hue, so a hued land never reads as more sea. */
export const FROM_SEA = 60;
/**
 * And how far at most, for a FULLY hued world's land beside its sea (TRUE COLOUR, Temp/check-cyclical-true-colour.cjs): its
 * dot from afar is its sea and land blended, and must stay within 48 degrees of the side it turns to us, all sea or all land;
 * land further than this from its sea turned the dot of a blue world with yellow-green land to green on its land side (140
 * degrees). A graded world's land is only part hued, and the further its ink the greyer the blend: it keeps the whole range.
 * 80, not 90: at 90 four planets' dots were still 49 to 54 degrees off (coordinator-1211: fix the land, not the limit).
 */
export const TO_SEA = 80;

/**
 * A graded world's ink for its hued half: from `soft` (its sun's or its own colour, when far enough from its sea) at loud 0
 * to the dye furthest from the sea at loud 1, always FROM_SEA to `most` degrees from the sea's hue.
 */
export function contrastInk(sea: number, softs: readonly number[], dyes: readonly number[], loud: number, most = 180): number {
  const seaH = hsv(sea)[0];
  const ok = (c: number) => {
    const [h, s] = hsv(c);
    const off = apart(h, seaH);
    return s >= 0.35 && off >= FROM_SEA && off <= most;
  };
  const list: number[] = [];
  for (const c of softs) if (ok(c) && !list.includes(c)) list.push(c);
  const far = dyes.filter((c) => ok(c) && !list.includes(c)).sort((a, b) => apart(hsv(a)[0], seaH) - apart(hsv(b)[0], seaH));
  list.push(...far);
  if (list.length === 0) return softs[0] ?? sea;
  return list[Math.min(list.length - 1, Math.round(loud * (list.length - 1)))];
}
