/**
 * CLIMATE FIRST (docs/lanes/climate-first): a world's climate comes of causes, and its name is read off at the end. Its switches, each part by itself; the kept worlds (`kept.ts`) stay as they
 * were with any of them on.
 *
 * THE ORDER OF CAUSES: its sun's light where it goes round · how hard it pulls and how warm it is inside (size, years, its sun's kneading) · how much water it was given (THE ONE DIE, thrown once
 * from its seed; more far out, less close in, boiled off where it gets too warm) · its air · its turning and its lean. Of them: how much of it is sea, its warmth, its ice, its fire. No name, no limit
 * set for one. Two feedbacks keep many worlds mild and tip some over, as they do in truth:
 * - THE ROCK'S THERMOSTAT: rain on bare rock washes the air's carbon into the sea, faster the warmer it is; fire mountains give it back (Walker, Hays, Kasting 1981). It wants sea AND land above it
 *   (Abbot, Cowan, Ciesla 2012: a world all sea has none), and as much fire as it takes to keep up.
 * - ICE BREEDS ICE: white ground throws the light back (Budyko 1969, Sellers 1969): past a certain ice edge the whole world freezes.
 * Only `+ - * /` and square roots in what decides the land (how much is sea, how much fire); the warmth may use more, as it always did.
 */
import { hash32, stream } from './noise';
import type { WorldKind } from './planet';

export const CLIMATE_FIRST = {
  /** The weather knows each world's own seas (`../climate.ts`): water comes off where the ball shows water. ON by itself: it moves no land (`check-climate-first` LAND_WEATHER). */
  seas: true,
  /** Cloud lies as the winds blow (`terrain/globe.ts` `detailRows`, `cloudOver`): drawn out along them, as large as the world's turning makes weather; as much of it as its warmth and its sea give; a sky may be shut. ON; but how much cloud a world's warmth gives, and a shut sky, come only with `on` (`climate.ts` `seaSteps`). */
  winds: true,
  /** One great storm on a world whose sea, warmth, light and turning keep one alive (`greatOf`); asks for `seas` and `on`. */
  storm: false,
  /** A world's sea, warmth, ice and fire by cause, its name read off at the end. */
  on: false,
  /** What one sees of its ice (`sea-ice.ts`, `biome.ts`): old ice blue, dusty ice dark, new snow white, each where wind and sun make it so; a frozen sea cracks where it is kneaded. Asks for `on`. */
  ice: false,
  /** ...and its air too (`airByCause`), instead of the throw that leaves four in ten without any. Waits for the word. */
  air: false,
};

/** An Earth's radius, in the sky's own units. */
const EARTH = 0.08;

/** THE ONE DIE: how much water a body was given among those born where it was, 0 to 1, from its seed (the second throw of it, which said a kind's share of sea before). */
export function givenOf(id: string, galaxySeed: number): number {
  let idHash = 0;
  for (let n = 0; n < id.length; n += 1) idHash = hash32(idHash, id.charCodeAt(n), n);
  const random = stream(hash32(galaxySeed, idHash, 0x7e44a1));
  random();
  return random();
}

/** What a world's climate is made of. */
export type Causes = {
  /** Sunlight where it goes round (1: the Earth's), and how hot its sun is (0 red .. 1 blue). */
  light: number;
  sunHeat: number;
  radius: number;
  /** How far out it goes round (the sky's units): how hard its sun kneads it. */
  far: number;
  /** How thick its air is, 0 to 1; its turning; its lean; its years (hue.ts `hueAge`, 0 to 1). */
  thick: number;
  spin: number;
  axis: number;
  age: number;
  /** The one die: how much water it was given among worlds born where it was, 0 to 1. */
  given: number;
};

/** What comes of them. */
export type First = {
  /** Its sea, as a share of its ground. */
  water: number;
  /** Its mean warmth at the sea's height, and between the equator's and the poles' sunshine (degrees; `biome.ts` `heatAt`). */
  global: number;
  spread: number;
  /** How warm it is inside (about 1 for a middling world), and how much of its ground is open fire's: 0 none .. 1 all of it. */
  inside: number;
  fire: number;
  /** What it came of (its turning and lean may be edited since: `biome.ts` asks again). */
  causes: Causes;
  /** Shares of the finished ball, as near as the causes say: ice and snow of the whole; dry ground of the land. */
  ice: number;
  dry: number;
};

const clamp = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
const fourth = (x: number): number => Math.sqrt(Math.sqrt(x));

/** Its pull (the Earth's 1): rock squeezed by its own weight, mass as the 3.7th power of its width (Zeng, Sasselov, Jacobsen 2016). */
export const pullOf = (radius: number): number => {
  const r = radius / EARTH;
  return r * Math.sqrt(r * Math.sqrt(r));
};

/**
 * How warm inside: heat made in all of its rock leaves through its skin, so the larger the more (as its pull goes); the rock's own fires die down with the years; and a near sun kneads it. NOT its sunlight.
 * (No neighbour is known here, only its sun: a giant next door kneads too, and that is missing.)
 */
export function insideOf(c: Pick<Causes, 'radius' | 'age' | 'far'>): number {
  const near = 3.4 / c.far;
  return (pullOf(c.radius) / 7) * (1.9 - 1.6 * c.age) + near * near * near * near * near * near;
}

/** How much of the ground is open fire's: none up to this warm inside, all of it from that. */
const FIRE_FROM = 1.2;
const FIRE_ALL = 3.2;

/**
 * Light at which a wet world's sea boils off for good (Kopparapu and others 2014: 1.11 of the Earth's for an Earth, 1.19 for one five times as heavy, as ours are), and a nearly dry one's (Abe and
 * others 2011: rain only at the poles; 415 watts a square metre taken in against the Earth's 240). Between the two a world loses sea until it is dry enough to bear its light (Kodama and others 2015).
 */
const WET_BOILS = 1.19;
const DRY_BOILS = 1.73;
/** The most sea that light leaves. */
function seaLeft(light: number): number {
  if (light <= WET_BOILS) return 1;
  if (light >= DRY_BOILS) return 0;
  const t = (DRY_BOILS - light) / (DRY_BOILS - WET_BOILS);
  return 0.03 + 0.27 * t * t + 0.7 * t * t * t * t * t * t * t * t * t * t * t * t;
}
/** Water enough for the sea to cover half the ground, of the Earth's (which has 0.71); heavier worlds hide more of theirs in the rock, so it goes by share of mass, whatever the size (Cowan and Abbot 2014). */
const HALF_SEA = 0.42;

/** The dark: warmth of a ball that throws nothing back at the Earth's distance (kelvin). */
const BARE = 278.6;
const ZERO = 273.15;
/** Light thrown back: by ground and cloud of a wet world, of a dry one; by ice under a yellow sun and under a red one (Shields and others 2013: a red sun's warmth sinks into ice). */
const BACK_WET = 0.3;
const BACK_DRY = 0.25;
const BACK_ICE = 0.6;
const BACK_ICE_RED = 0.42;
/** How much of the ground's warmth air holds (a grey air's depth): all of it at full thickness; the sea's vapour at 15 degrees, and how fast that grows with warmth; the Earth's carbon. Together the Earth's 15 degrees. */
const HOLDS_AIR = 0.55;
const HOLDS_VAPOUR = 0.35;
const VAPOUR_BY = 22;
/** ...and the most of it (a small sea gives less). */
const VAPOUR_MOST = 1.1;
const HOLDS_CARBON = 0.235;
const HOLDS_PILED = 1.2;
/** The most carbon can hold before it falls as snow: a sea open down to 0.356 of the Earth's light (Kopparapu 2014, "maximum greenhouse"), and less below. */
const CARBON_MOST = 3.2;
const CARBON_SNOWS = 0.356;
/** Seas freeze over a year whose mean is under this (Budyko, North); give or take. */
const FREEZES = -10;
const FREEZES_BY = 4;

/** Degrees between the equator's and the poles' year (biome.ts): more under thin air and on a world that turns fast (its winds go round, not to the poles). */
const spreadOf = (thick: number, spin: number): number => 50 * (0.9 + 0.55 * (1 - thick)) * (0.85 + 0.15 * Math.min(2, Math.abs(spin) / 0.08));

/** The share of a ball that is under the freezing line, of sixteen even belts (as `biome.ts` `heatAt` has their warmth). */
function iceOf(global: number, spread: number, axis: number, line = FREEZES): number {
  const sa = Math.sin(axis);
  const k = 0.6 - 0.75 * sa * sa;
  let sum = 0;
  for (let n = 0; n < 16; n += 1) {
    const s = (n + 0.5) / 16;
    const s2 = s * s;
    const t = global - spread * k * 0.5 * (3 * s2 - 1) - 6 * s2 * s2 * s2;
    sum += clamp((line + FREEZES_BY - t) / (2 * FREEZES_BY), 0, 1);
  }
  return sum / 16;
}

/** A world's climate, of its causes. The same causes, the same climate. */
export function climateOf(c: Causes): First {
  const inside = insideOf(c);
  const fire = clamp((inside - FIRE_FROM) / (FIRE_ALL - FIRE_FROM), 0, 1);
  // Water: the die, more far out where ice was, and what the light leaves of it; none without air to hold it down.
  const much = (HALF_SEA * c.given) / Math.max(0.02, 1 - c.given) / c.light;
  const water = c.thick <= 0 ? 0 : Math.min(much / (much + HALF_SEA), seaLeft(c.light));
  const land = 1 - water;
  const spread = spreadOf(c.thick, c.spin);
  const wet = Math.sqrt(water);
  const ground = BACK_DRY + (BACK_WET - BACK_DRY) * Math.min(1, water * 2);
  const white = BACK_ICE_RED + (BACK_ICE - BACK_ICE_RED) * Math.min(1, c.sunHeat / 0.3);
  // The thermostat: none without a sea, none without land; the warmth it holds a world at (warmer the more carbon its fires give, a little colder the less light), and how much carbon they can keep up.
  const washes = Math.min(1, water / 0.05) * Math.min(1, land / 0.1);
  const held = ZERO + 15 + 14 * (c.light - 1) + 9 * Math.log(inside);
  const most = CARBON_MOST * Math.min(1, inside * 1.2) * Math.min(1, (c.light / CARBON_SNOWS) * (c.light / CARBON_SNOWS));
  // (Where no sea is left to wash it out, what the fires give stays and piles up, as on Venus.)
  const free = Math.min(most, HOLDS_CARBON * inside + HOLDS_PILED * (1 - Math.min(1, water / 0.05)));
  const vapour = (t: number): number => Math.min(VAPOUR_MOST * Math.min(1, water / 0.2), HOLDS_VAPOUR * wet * Math.exp((t - ZERO - 15) / VAPOUR_BY));
  // (Begun warm: a world freezes over only if it can't help it.)
  let t = Math.max(held, ZERO + 15);
  let ice = 0;
  for (let n = 0; n < 60; n += 1) {
    ice += (iceOf(t - ZERO, spread, c.axis) * Math.min(1, water / 0.03) - ice) * 0.5;
    const bare = BARE * fourth(c.light * (1 - ground - (white - ground) * ice));
    const dry = HOLDS_AIR * c.thick;
    const asked = ((held / bare) ** 4 - 1) / 0.75 - dry - vapour(held);
    const carbon = c.thick <= 0 ? 0 : free + (clamp(asked, 0, most) - free) * washes;
    t += (bare * fourth(1 + 0.75 * (dry + carbon + vapour(t))) - t) * 0.5;
  }
  const global = t - ZERO;
  return { causes: c, water, global, spread, inside, fire, ice: iceOf(global, spread, c.axis) * Math.min(1, water / 0.03), dry: dryOf(water, fire) };
}

/** Dry ground, as a share of the land: the less sea, the farther inland its rain has to come (read off finished balls, `Temp/climate-first/ball.cjs`); what fire has is not counted. */
const dryOf = (water: number, fire: number): number => 0.95 * (1 - water) * (1 - fire);

/** THE NAME, read off at the end from the shares of the ball: ice over 60 of 100, open fire over half the ground, sea over 80, dry over 70 of the land; else temperate. */
export function nameOf(f: Pick<First, 'water' | 'ice' | 'dry' | 'fire'>): WorldKind {
  if (f.ice > 0.6) return 'ice';
  if (f.fire > 0.5) return 'volcanic';
  if (f.water > 0.8) return 'ocean';
  return f.dry > 0.7 ? 'desert' : 'temperate';
}

/** Air as thick as any, as a share of a world's width (`planet.ts`, `../climate.ts` `AIR_FULL`). */
export const AIR_HIGH = 0.017;
/** What air by cause gave each planet of the sky (`../bodies.ts` writes it; `../edits.ts` `skyAir` reads it), so that near and far say one thing of it. */
export const ownAir = new WeakMap<object, number>();
/** Its sunlight (as `planet.ts` `lightOf` has it). */
export const lightAt = (sunHeat: number, far: number): number => {
  const r = 6 / far;
  return clamp((0.45 + 1.1 * sunHeat) * r * r, 0.08, 3);
};

/** What one sees on the ball, as shares of the whole: open sea, ice, dry sand, open fire, green land. */
export function sharesOf(f: Pick<First, 'water' | 'ice' | 'dry' | 'fire'>): { sea: number; ice: number; sand: number; fire: number; green: number } {
  const land = (1 - f.water) * (1 - f.ice);
  return { sea: f.water * (1 - f.ice), ice: f.ice, sand: land * f.dry, fire: land * f.fire, green: land * Math.max(0, 1 - f.dry - f.fire) };
}
const SEEN: Readonly<Record<keyof ReturnType<typeof sharesOf>, string>> = { sea: 'SEA', ice: 'ICE', sand: 'SAND', fire: 'FIRE', green: 'GREEN LAND' };
/** So much of the ball, and the second largest thing on it is named too. */
export const MIXED_FROM = 0.25;
/** THE NAME OF A MIXED WORLD, out of its two largest shares: `WORLD OF SEA AND ICE`; null for one that is mostly one thing (its plain name does). */
export function mixedWords(f: Pick<First, 'water' | 'ice' | 'dry' | 'fire'>): string | null {
  const shares = sharesOf(f);
  const [one, two] = (Object.keys(SEEN) as (keyof typeof SEEN)[]).sort((a, b) => shares[b] - shares[a]);
  return shares[two] < MIXED_FROM ? null : `WORLD OF ${SEEN[one]} AND ${SEEN[two]}`;
}

/**
 * THE AIR a world keeps, of its causes (0 to 1; `CLIMATE_FIRST.air`). What it was given with its water comes out of its rock, the more rock the more, though not by the whole of its weight (a heavy
 * world's own weight holds it in: Dorn, Noack, Rozel 2018); then its pull holds it, or its sun takes it: the line between worlds with and without air goes as the fourth power of the speed that leaves
 * them (Zahnle and Catling 2017), drawn here through Mars, which stands on it (0.43 of our light, 5 kilometres a second); a red sun's hard light counts for more. At one bar it is as thick as air was dealt.
 */
export function airByCause(c: Pick<Causes, 'radius' | 'light' | 'sunHeat' | 'given'>): number {
  const r = c.radius / EARTH;
  // (The speed squared goes as mass over width.)
  const leaves = 11.2 * 11.2 * r * r * Math.sqrt(r * Math.sqrt(r));
  const line = 0.43 * (leaves / 25) * (leaves / 25);
  const hard = c.light * (1 + 4 * Math.max(0, 0.3 - c.sunHeat));
  if (hard >= line) return 0;
  const bars = (c.given / Math.max(0.02, 1 - c.given)) * r * Math.min(1, (line / hard - 1) * 2);
  return bars / (bars + 1.13);
}

/* ------------------------------------------------------------------ its clouds */

/** How much cloud there is for the weather to make, beside a middling world's (1): water in the air doubles with every ten degrees or so (Clausius, Clapeyron), as far as there is a sea to give it. */
export const cloudsGiven = (f: Pick<First, 'global' | 'water'>): number => clamp((0.24 + 1.2 * Math.sqrt(f.water)) * Math.exp((clamp(f.global, -200, 32) - 14) / 35), 0.05, 1.7);
/** How far its sky is shut for good: a warm sea nearly all round, under air enough to hold up the cloud. */
export const skyShut = (f: Pick<First, 'global' | 'water'>, thick: number): number => ramp(24, 40, f.global) * ramp(0.6, 0.85, f.water) * ramp(0.2, 0.45, thick);
const ramp = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** A world's one great storm: where it stands (its latitude, north over 0, and longitude on the ground), how wide (radians, middle to rim), how strong, how far it wanders and which way it goes round on the sphere (radians a second; 0: it only sways). */
export type Great = { north: number; lon: number; wide: number; power: number; goes: number };

/**
 * Whether a world keeps one great storm, and where. Two ways to keep one alive: A WARM WIDE SEA under much light on a world that turns enough to wind it up (on the Earth: over 26 degrees at the sea, 5 or more
 * from the equator, or it doesn't turn: Gray 1968); or FOR GOOD between two belts of wind that go opposite ways, where no land breaks it (Jupiter's red spot). `seaAt`: 1 where the 16 x 32 cells are sea, the first row north.
 */
export function greatOf(f: Pick<First, 'global' | 'spread' | 'water'>, c: { light: number; spin: number; thick: number; belts: number }, seaAt: (row: number, col: number) => boolean): Great | undefined {
  const turns = Math.abs(c.spin) / 0.08;
  if (c.thick < 0.2 || turns < 0.5) return undefined;
  const wide = clamp(0.42 / Math.sqrt(turns), 0.26, 0.5);
  // Between two belts: a whole row of open sea there, on a world that turns fast.
  if (c.belts >= 4 && f.global > 0) {
    for (const row of [Math.floor(8 - 16 / c.belts / 2 - 0.01), Math.floor(8 + 16 / c.belts / 2)]) {
      let sea = 0;
      for (let i = 0; i < 32; i += 1) sea += (seaAt(row - 1, i) ? 1 : 0) + (seaAt(row, i) ? 1 : 0) + (seaAt(row + 1, i) ? 1 : 0);
      if (sea >= 90) return { north: ((7.5 - row) * Math.PI) / 16, lon: 0, wide: wide * 0.85, power: 0.9, goes: -0.004 };
    }
  }
  // The middle of the widest warm sea.
  if (c.light < 0.8) return undefined;
  let best = 0;
  let at: Great | undefined;
  for (let row = 3; row < 13; row += 1) {
    const north = ((7.5 - row) * Math.PI) / 16;
    if (Math.abs(north) < 0.12 || Math.abs(north) > 0.7) continue;
    // (Its yearly warmth, as `biome.ts` has it for a middling lean; summer adds some ten.)
    if (f.global - f.spread * 0.24 * (3 * Math.sin(north) ** 2 - 1) + 8 < 26) continue;
    for (let i = 0; i < 32; i += 1) {
      let room = 0;
      while (room < 6 && openSea(seaAt, row, i, room + 1)) room += 1;
      if (room > best) [best, at] = [room, { north, lon: ((i + 0.5) * Math.PI) / 16, wide: Math.min(wide, 0.12 + room * 0.1), power: 0.75, goes: 0 }];
    }
  }
  return best >= 2 ? at : undefined;
}
/** Whether all round a cell, `far` cells off, is sea. */
function openSea(seaAt: (row: number, col: number) => boolean, row: number, col: number, far: number): boolean {
  for (let n = 0; n < 12; n += 1) {
    const [a, b] = [Math.round(far * Math.sin((n * Math.PI) / 6)), Math.round(far * Math.cos((n * Math.PI) / 6))];
    const j = row + a;
    if (j < 0 || j > 15 || !seaAt(j, (col + b + 32) % 32)) return false;
  }
  return true;
}
