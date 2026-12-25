/**
 * WORLD PASTS (docs/lanes/world-pasts/BRIEF.md): what a world has gone through, as one list, oldest first, and what each thing left in its ground. Nothing here asks what a world is called: only how large and old it is, how
 * warm its sun, how thick its air, how it leans and who pulls at it. The seed says only what no cause can: where a thing fell, and when.
 *
 * The list is made once (`pastOf`). A height is then the ground's own with every happening that reaches there laid on it IN ORDER (`pastAt`): so a flood fills the craters before it and is pocked by those after it, a
 * scarp runs through both, and nobody has to say which covers which. Only `+ - * /`, `floor` and `sqrt` decide land here.
 *
 * Lengths are radians of the ball, heights planet.ts's (1: `RELIEF` radii), times thousands of millions of years since the world was made.
 */
import { GRAD, hash32, snoise, stream, type Noise } from './noise';

/** The switch. Off: every world as it was, to the last bit. `wet`, of its own and only beside `on`: worlds with water too, where their crust never moved. */
export const PASTS = { on: false as boolean, wet: false as boolean, /** Beside `on`: a world with air and not a drop has a past too, only worn; and whoever draws on paper may ask `noSea`. */ dry: false as boolean };
/**
 * Whether a world's crust stands still, so that its ground is old and keeps its past: water is what lets plates slide (m: Regenauer-Lieb, Yuen & Branlund 2001), and it has to be water, not ice. A crust that moves is made new
 * every few hundred million years: of an Earth's great basins none is left.
 */
export const standsStill = (water: number, light: number): boolean => water < 0.2 || light < 0.33;

/**
 * WHETHER A WORLD HAS NO SEA TO SPEAK OF, so that it belongs on paper, under any air (round/paper-dead.ts): `water` its share of sea, `global` how warm it is as a mean (degrees; unknown: not frozen).
 * - Under a tenth of the ball: too little for rain that would feed rivers, or for a coast that leads the eye. What there is of it is a lake in the lowest basin.
 * - Under a fifth, and frozen through: that ice is ground like any other, and its crust stands still (`standsStill`).
 */
export const noSea = (water: number, global = 0): boolean => water < 0.1 || (water < 0.2 && global < -40);

export type Cause = 'hit' | 'heat' | 'lid' | 'cooling' | 'pull' | 'cold';
export type What = 'basin' | 'flood' | 'mountain' | 'swell' | 'crack' | 'scarp' | 'frost';
/** One thing that happened. `share`: how many of all the hits this ground ever took had fallen before it (0 to 1): what tells small craters before it from those after. */
export type Happening = {
  what: What;
  cause: Cause;
  at: number;
  share: number;
  /** Its middle; for what runs along a line, the line's own pole too. */
  x: number;
  y: number;
  z: number;
  px: number;
  py: number;
  pz: number;
  /** How far out it reaches in itself (a basin's rim, a mountain's foot, half a line's length), and how far anything of it does. */
  size: number;
  reach: number;
  /** How deep or high; the ground's height before it; a number of its own. */
  deep: number;
  ground: number;
  own: number;
  /** A hit's: how far all that fell since has worn it (0 fresh .. 1 gone; `wornBy`). */
  soft: number;
};
export type Rays = { x: number; y: number; z: number; size: number; long: number; at: number; own: number };
export type Past = {
  /** Its age in thousands of millions of years, and when its crust stood. */
  age: number;
  crust: number;
  thick: number;
  /** Frost lies where the sun never warms it: at the poles from this cosine of the latitude down, or (`far`) on the side always turned away. */
  frost: number;
  far: boolean;
  /** No water on it: its ground is what happened to it and nothing else (round/paper-dead.ts). `iron`: made of metal. */
  dead: boolean;
  iron: boolean;
  /** Its wind, where it has any air: how many belts from equator to pole (0: no wind). */
  belts: number;
  /** How far its sea stands from where it stood before the first hit (heights): it has no more water than it was given, so it runs together in what is deepest now. */
  sea: number;
  /** How high half its ground lies (heights over its sea): what is called high there. A dead world's is 0, as its ground is counted from there. */
  mid: number;
  list: Happening[];
  /** The young hits whose rays still show, oldest first. */
  rays: Rays[];
  /** How many of the places for small craters are taken. */
  small: number;
  seed: number;
  /** Which of the list reach into each square of the ball: `from[c]` to `from[c + 1]` of `of`. */
  from: Int32Array;
  of: Uint16Array;
  lobes: Noise;
};
/** What is known of a world before its past. `tide`: how hard it is kneaded (0: not). */
export type Causes = { seed: number; radius: number; light: number; thick: number; age: number; axis: number; locked: boolean; tide: number; /** Its share of sea, whether it is of metal, and how fast it turns (unset: none, rock, slowly). */ water?: number; iron?: boolean; spin?: number };

/* ------------------------------------------------------------------ the numbers, and where they are from */
// Looked up on 2026-12-25: Neukum's first two numbers, Neumann's basins, how melting falls with a world's weight (Dorn et al. 2018), Mercury's 7 km (Byrne et al. 2014) and its 27 in 100 of smooth plains. The others are from
// memory with the names they go by, and nobody has held them against the papers yet: marked (m).

/** An Earth's radius in the universe's lengths (its worlds are 1.75 to 4.5 Earths wide). */
const EARTH = 0.08;
/** hue.ts's age of 1 is a sun like ours at its end: ten thousand million years. */
const YEARS = 10;
/**
 * HITS IN TIME: Neukum's curve for the Moon (Neukum, Ivanov & Hartmann 2001): craters over 1 km on a square km that is T old: 5.44e-14 (e^(6.93 T) - 1) + 8.38e-4 T. Told from the beginning (4.5) on it is 1.90 at first,
 * halving every hundred million years, and an even rain ever after.
 */
const STORM = 1.9;
const STORM_FALLS = 6.93;
const RAIN = 8.38e-4;
/** The Moon's crust stood some 0.15 after the beginning (m: Nemchin et al. 2009: its oldest crystals, 4.42 to 4.36). */
const MOON_CRUST = 0.15;
/** ...and has 43 basins over 300 km across (Neumann et al. 2015, from its pull; as counted in arXiv 2303.17736): on a ball of 1,737 km a rim 0.0864 from the middle. */
const MOON_BASINS = 43;
const MOON_FROM = 300 / 2 / 1737;
/** HOW SIZES FALL: over 64 km across, as many as are over D: D^-2.2 (m: Hartmann 1984, 2005): twice as wide, 4.6 times fewer. */
export const FALLS = 2.2;
/** The smallest hit the list holds; smaller ones are dealt by the lattice. */
export const LISTED = 0.05;
/** No basin wider than this: the Moon's South Pole-Aitken (2,500 km) is 0.72 of its radius, Mars' Borealis over 1. */
const WIDEST = 0.95;
/** Rays: Tycho's (85 km) are seen to 1,500 km and more: 35 of its radii. Copernicus' (0.8 old) just still are (m: Hawke et al. 2004). */
const RAY_REACH = 34;
const RAY_LASTS = 0.9;
/** The smallest hit whose rays one can see on a ball. */
const RAYED = 0.013;
/** Ice lasts thousands of millions of years under some 120 degrees over nothing (m: Vasavada, Paige & Wood 1999; under a little dust): ground that the sun stands over at light 1 has 394. */
const FROST = 3.141592653589793 * (120 / 394) * (120 / 394) * (120 / 394) * (120 / 394);
/** Half a gorge's width at its widest: the Valles Marineris are some 200 km from wall to wall in the middle, on a ball of 3,390 (m). */
const GORGE = 0.016;
/** A ball shrinks as it cools: Mercury by 5 to 7 km of its 2,440 (Byrne et al. 2014; older reckonings 1 to 2), and has some thousand scarps for it, of which a ball shows the greatest dozen. */
const SCARPS = 12;

const pow2 = (x: number, times: number): number => { let v = x; for (let n = 0; n < times; n += 1) v *= v; return v; };
/** e^-x for x of 0 to 60, by multiplying alone (the same on every machine). */
const fade = (x: number): number => pow2(1 - x / 4096 + (x * x) / 33554432, 12);
/** The natural logarithm by `+ - * /` alone. */
const log = (v: number): number => { let k = 0; let m = v; while (m > 1.5) { m /= 2; k += 1; } while (m < 0.75) { m *= 2; k -= 1; } const t = (m - 1) / (m + 1); const q = t * t; return k * 0.6931471805599453 + 2 * t * (1 + q * (1 / 3 + q * (1 / 5 + q * (1 / 7 + q / 9)))); };
/** v^p, the same way. */
const power = (v: number, p: number): number => { const e = p * log(v); return e > 0 ? 1 / fade(e) : fade(-e); };
/** Hits on a ground from `crust` to `at`, as Neukum counts them. */
const hitsTo = (crust: number, at: number): number => (at <= crust ? 0 : STORM * (fade(STORM_FALLS * crust) - fade(STORM_FALLS * at)) + RAIN * (at - crust));

const step = (a: number, b: number, x: number): number => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
const stepSlope = (a: number, b: number, x: number): number => { const t = (x - a) / (b - a); return t <= 0 || t >= 1 ? 0 : (6 * t * (1 - t)) / (b - a); };

/* ------------------------------------------------------------------ the list */

/** The squares each face of the cube round the ball is cut in, for finding what reaches a place. */
const NET = 12;
const cellOf = (x: number, y: number, z: number): number => {
  const ax = x < 0 ? -x : x;
  const ay = y < 0 ? -y : y;
  const az = z < 0 ? -z : z;
  let face = 0;
  let a = 0;
  let b = 0;
  if (ax >= ay && ax >= az) { face = x > 0 ? 0 : 1; a = y / ax; b = z / ax; } else if (ay >= az) { face = y > 0 ? 2 : 3; a = x / ay; b = z / ay; } else { face = z > 0 ? 4 : 5; a = x / az; b = y / az; }
  const i = Math.min(NET - 1, Math.floor((a + 1) * 0.5 * NET));
  const j = Math.min(NET - 1, Math.floor((b + 1) * 0.5 * NET));
  return (face * NET + j) * NET + i;
};
/** Each square's middle and how far its corners are from it. */
const NET_AT = new Float64Array(6 * NET * NET * 4);
for (let c = 0; c < 6 * NET * NET; c += 1) {
  const face = Math.floor(c / (NET * NET));
  const put = (a: number, b: number): [number, number, number] => { const s = face & 1 ? -1 : 1; const l = Math.sqrt(1 + a * a + b * b); return face < 2 ? [s / l, a / l, b / l] : face < 4 ? [a / l, s / l, b / l] : [a / l, b / l, s / l]; };
  const i = c % NET;
  const j = Math.floor(c / NET) % NET;
  const at = (u: number, v: number) => put(((i + u) / NET) * 2 - 1, ((j + v) / NET) * 2 - 1);
  const m = at(0.5, 0.5);
  let r = 0;
  for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const p = at(u, v); r = Math.max(r, Math.sqrt((p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2 + (p[2] - m[2]) ** 2)); }
  NET_AT.set([...m, r], c * 4);
}

function netOver(list: readonly Happening[], past: Past): void {
  const from = new Int32Array(6 * NET * NET + 1);
  const of: number[] = [];
  for (let c = 0; c < 6 * NET * NET; c += 1) {
    from[c] = of.length;
    for (let n = 0; n < list.length; n += 1) {
      const h = list[n];
      const dx = NET_AT[c * 4] - h.x;
      const dy = NET_AT[c * 4 + 1] - h.y;
      const dz = NET_AT[c * 4 + 2] - h.z;
      const far = h.reach + NET_AT[c * 4 + 3];
      if (dx * dx + dy * dy + dz * dz < far * far) of.push(n);
    }
  }
  from[6 * NET * NET] = of.length;
  past.from = from;
  past.of = Uint16Array.from(of);
}

/** Everywhere (the ball is 2 across). */
const ALL = 3;
/** So deep is a hit whose rim is this far out, on this world: Pike's law for the Moon (m: 1977: depth 1.044 D^0.301 km), kept in this land's own tall scale, and lower where a heavier world pulls more. */
export const deepOf = (size: number, earths: number): number => Math.min(0.95, 0.4 * power(size / 0.05, 0.301)) * power(1.75 / Math.max(1, earths), 0.35);
/**
 * HOW FAR A HIT IS WORN by those after it: they shake its walls down and throw their dust into it, so its rim goes first, then its steps, then its depth; the small ones soon, the great basins hardly (m: Soderblom 1970; Fassett & Thomson 2014:
 * it goes like heat spreading, by the hits since and the smaller the sooner). `since`: all hits since then, of as many as the Moon's oldest ground has taken.
 */
export const wornBy = (since: number, size: number): number => { const k = 2.4 * since * power(LISTED / size, 0.7); return k / (1 + k); };
/** Its rim over the ground round it: 0.236 D^0.399 of the same law, to its depth. */
export const RIM = 0.34;

/** (biome.ts's own law of the wind's belts, which asks this file and so can't be asked from it: `Temp/check-world-pasts.cjs` holds the two together.) */
export const beltsOf = (spin: number): number => Math.max(1, Math.min(6, Math.floor(3 * Math.sqrt(Math.max(0.01, spin) / 0.08) + 0.5)));
export const ageOf = (c: Causes): number => c.age * YEARS;
/** The larger a world, the longer till its crust stands: the Moon's 0.15, an Earth's first grains 0.1 to 0.15 (m: Wilde et al. 2001); four and a half Earths wide 0.28. */
const crustOf = (earths: number): number => 0.1 + 0.04 * earths;
/** The share of ground that lava floods when all of it is out: the Moon 17 in 100, Mercury 27, Venus 80 (m); so up to an Earth and a half the larger the more. Past that and a half less and less melts, for the weight on it (Dorn, Noack & Rozel 2018: most at two to three Earths' weight, nothing past seven). */
const floodAll = (earths: number): number => (earths < 1.5 ? Math.max(0.05, 0.17 + 0.31 * (earths - 0.27)) : 0.55 * power(1.5 / earths, 1.5));

/** Reads the ground before it had a past, seen with so wide a sample. */
type Ground = (x: number, y: number, z: number, footprint: number) => number;

/** A world's past, from its causes. `ground`: its own land, before anything fell on it. */
export function pastOf(c: Causes, ground: Ground): Past {
  const seed = hash32(c.seed, 0x9a57);
  const random = stream(seed);
  const age = ageOf(c);
  const earths = c.radius / EARTH;
  const crust = Math.min(crustOf(earths), age * 0.6);
  const all = hitsTo(crust, age);
  const past: Past = { age, crust, thick: c.thick, frost: 0, far: false, dead: !(c.water !== undefined && c.water > 0), iron: c.iron === true, belts: c.thick > 0.004 ? beltsOf(c.spin ?? 0.08) : 0, sea: 0, mid: 0, list: [], rays: [], small: 0, seed, from: new Int32Array(0), of: new Uint16Array(0), lobes: { perm: new Uint8Array(512), grad: new Uint8Array(512) } };
  { const l = stream(hash32(seed, 5)); const p = new Uint8Array(256); for (let n = 0; n < 256; n += 1) p[n] = n; for (let n = 255; n > 0; n -= 1) { const k = Math.floor(l() * (n + 1)); const t = p[n]; p[n] = p[k]; p[k] = t; } for (let n = 0; n < 512; n += 1) { past.lobes.perm[n] = p[n & 255]; past.lobes.grad[n] = p[n & 255] % 12; } }
  const spot = (): [number, number, number] => {
    for (;;) {
      const [x, y, z] = [random() * 2 - 1, random() * 2 - 1, random() * 2 - 1];
      const l = Math.sqrt(x * x + y * y + z * z);
      if (l > 0.1 && l <= 1) return [x / l, y / l, z / l];
    }
  };
  /** When the hit fell before which this share of all had fallen. */
  const whenOf = (share: number): number => {
    let [lo, hi] = [crust, age];
    for (let n = 0; n < 30; n += 1) { const m = (lo + hi) / 2; if (hitsTo(crust, m) < share * all) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  const shareAt = (at: number): number => hitsTo(crust, at) / all;

  // HITS. As many to a square km as the Moon's ground of the same years, of the same sizes in km: so in shares of a ball it goes by its radius to the 2 - 2.2, hardly at all.
  const moon = hitsTo(MOON_CRUST, 4.5);
  const over = (from: number): number => MOON_BASINS * power(MOON_FROM / from, FALLS) * (all / moon) * power((earths * 6371) / 1737, 2 - FALLS);
  const many = over(LISTED);
  const hits: Happening[] = [];
  // (Drawn one after another as a rain is: the gap to the next is even chance's own, so their number is what chance makes of the law.)
  for (let sum = -log(1 - random()); sum < many && hits.length < 170; sum -= log(1 - random())) {
    const u = 1 - random();
    const size = LISTED / power(u, 1 / FALLS);
    const share = random();
    const [x, y, z] = spot();
    const own = random();
    if (size > WIDEST) continue;
    // (Air wears the small ones down first: a hit of 0.05 is half gone in 4 under a tenth of a full air, a great basin hardly.)
    const at = whenOf(share);
    const worn = 1 / (1 + c.thick * 2.5 * (age - at) * (LISTED / size) * (LISTED / size));
    hits.push({ what: 'basin', cause: 'hit', at, share, x, y, z, px: 0, py: 0, pz: 0, size, reach: size * 2.1, deep: deepOf(size, earths) * worn, ground: 0, own, soft: wornBy((1 - share) * (all / moon), size) });
  }
  // (Old ground is full at some 40 in 100 of the places: past that a new hit only wipes out an old one: Gault 1970.)
  past.small = 0.42 * Math.min(1, (all / moon) * 1.25) / (1 + c.thick * 1.5 * age);

  // RAYS: of the hits of the last age, too small for the list or in it, the ones still bright. Dust and small hits dull them, air at once.
  // (...and while the storm of the beginning lasts nothing stays bright for long: so none from before 0.6 after the crust.)
  const shines = Math.min(Math.max(0, age - crust - 0.6), RAY_LASTS);
  const lasts = shines / (1 + 60 * c.thick);
  const young = over(RAYED) * ((RAIN * shines) / all);
  for (let sum = -log(1 - random()); sum < young; sum -= log(1 - random())) {
    const size = RAYED / power(1 - random(), 1 / FALLS);
    const at = age - random() * shines;
    const [x, y, z] = spot();
    const own = random();
    // (The wider ones are in the list already.)
    if (size >= LISTED) continue;
    // (The greater hit's last longer.)
    const long = Math.min(1.7, RAY_REACH * size) * (1 - (0.55 * (age - at)) / lasts);
    if (past.dead && age - at < lasts && long > 0.25) past.rays.push({ x, y, z, size, long, at, own });
    const worn = 1 / (1 + c.thick * 2.5 * (age - at) * (LISTED / size) * (LISTED / size));
    if (worn > 0.1) hits.push({ what: 'basin', cause: 'hit', at, share: shareAt(at), x, y, z, px: 0, py: 0, pz: 0, size, reach: size * 2.1, deep: deepOf(size, earths) * worn, ground: 0, own, soft: wornBy((1 - shareAt(at)) * (all / moon), size) });
  }
  for (const h of hits) if (past.dead && h.at > age - lasts && h.size >= LISTED) past.rays.push({ x: h.x, y: h.y, z: h.z, size: h.size, long: Math.min(1.7, RAY_REACH * h.size) * (1 - (0.55 * (age - h.at)) / lasts), at: h.at, own: h.own });
  // (Six at the most, the longest; then the youngest last, for it lies over the others.)
  past.rays.sort((a, b) => b.long - a.long || a.own - b.own);
  past.rays.length = Math.min(6, past.rays.length);
  past.rays.sort((a, b) => a.at - b.at || a.own - b.own);

  // (What is older lies under what is younger: the list is laid down in the order it happened.)
  hits.sort((a, b) => a.at - b.at || a.own - b.own);

  // HEAT INSIDE. It comes up from some 0.4 after the crust on, the later the larger the world, and floods what lies low then, most where the crust is thin: on the side whose land is the lower.
  const out = age - crust;
  const kneaded = Math.min(1, c.tide);
  // WHERE IT COMES OUT. Under a hot face the crust is thin and lava comes up everywhere; under a cold one it is thick, the heat gathers below one place and comes out there for good (m: as on Mars), once the
  // crust has had time to thicken. Past 2.8 Earths wide nothing so tall could stand.
  const cold = c.light < 0.6 && earths < 2.8 && out > 1.5;
  const flooded = Math.min(0.85, floodAll(earths) * (out / (out + 0.7)) * (cold ? 0.45 : 1) + 0.25 * kneaded) * (past.dead ? 1 : 0); // (Where there is water its lava lies under the sea, and the sea says where the shore is.)
  const when = crust + Math.min(out * 0.8, 0.35 + 0.14 * earths);
  const flood: Happening = { what: 'flood', cause: 'heat', at: when, share: shareAt(when), x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, size: flooded, reach: ALL, deep: 0, ground: 0, own: 0, soft: 0 };

  /** What came after the storm, in no order yet. */
  const later: Happening[] = [];
  const add = (what: What, cause: Cause, at: number, m: readonly number[], pole: readonly number[], size: number, reach: number, deep: number, own: number) => later.push({ what, cause, at, share: shareAt(at), x: m[0], y: m[1], z: m[2], px: pole[0], py: pole[1], pz: pole[2], size, reach, deep, ground: 0, own, soft: 0 });
  /** A line through `m`, turned `u`, `v`: its pole. */
  const poleOf = (m: readonly number[], u: number, v: number): number[] => { const [a, b] = across({ x: m[0], y: m[1], z: m[2] }); const l = Math.sqrt(u * u + v * v) || 1; return [0, 1, 2].map((k) => (a[k] * u + b[k] * v) / l); };
  const off = (m: readonly number[], pole: readonly number[], by: number): number[] => { const t = [pole[1] * m[2] - pole[2] * m[1], pole[2] * m[0] - pole[0] * m[2], pole[0] * m[1] - pole[1] * m[0]]; const p = m.map((v, k) => v + by * t[k]); const l = Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]); return p.map((v) => v / l); };
  if (cold) {
    const m = spot();
    const at = crust + out * (0.25 + 0.2 * random());
    // (A small ball has gone cold by then, and nothing comes: some 3 thousand million years of heat for each Earth it is wide (m: the Moon's great floods ended after one, Mars' fires are hardly out).)
    const warm = at < 3 * earths;
    // (How tall a cone may stand goes by the pull on it: the lighter world builds the cone, the heavier one only swells up and tears.)
    const cone = earths < 2.25;
    const wide = 0.6 + 0.2 * random();
    if (warm) add('swell', 'lid', at, m, m, wide, wide, cone ? 0.3 : 0.55, 0);
    if (warm && cone) { const wide2 = Math.max(1.75, earths); /* (No wider on a small ball, a moon: it has the less lava to build with.) */ const size = 0.2 * power(2.25 / wide2, 1.5) * (0.85 + 0.3 * random()); add('mountain', 'lid', at + 0.3 * (age - at), m, m, size, size * 1.15, 1.15 * power(1.75 / wide2, 0.6), random()); } else if (warm) {
      const pole = poleOf(m, random() - 0.5, random() - 0.5);
      // (It tears from the top of the swelling outward, a fifth to a quarter of the way round.)
      add('crack', 'lid', at + 0.1 * (age - at), off(m, pole, 0.45), pole, 0.62 + 0.18 * random(), 0.9, 0.5, GORGE);
    }
  }
  // KNEADED: trenches side by side, in one or two ways across one side (Europa, Enceladus).
  if (kneaded > 0.15 && past.dead) {
    // (One face always to its sun: the trenches lie round that.)
    const m = c.locked ? [0.8, 0.36, 0.48] : spot();
    const ways = kneaded > 0.5 ? 2 : 1;
    const [u, v] = [random() - 0.5, random() - 0.5];
    for (let way = 0; way < ways; way += 1) {
      // (The second way crosses the first at some 60 degrees.)
      const pole = way === 0 ? poleOf(m, u, v) : poleOf(m, 0.5 * u - 0.866 * v, 0.866 * u + 0.5 * v);
      const lines = 3 + Math.floor((way === 0 ? 6 : 4) * kneaded);
      for (let n = 0; n < lines; n += 1) {
        // Side by side: each so far aside of the middle one, all their poles in one plane.
        const aside = ((n + 0.5) / lines - 0.5) * 1.1 + 0.07 * (random() - 0.5);
        const l = Math.sqrt(1 + aside * aside);
        const own = pole.map((p, k) => (p + aside * m[k]) / l);
        const middle = off(m.map((p, k) => (p - aside * pole[k]) / l), own, (random() - 0.5) * 0.5);
        const half = 0.35 + 0.4 * random();
        add('crack', 'pull', age * (0.55 + 0.4 * random()), middle, own, half, half * 1.05 + 0.06, 0.4 * (0.6 + 0.4 * kneaded), 0.013 + 0.008 * random());
      }
    }
  }
  // COOLING: the whole ball shrinks, and its skin is pushed over itself. A larger one is still hot.
  const scarps = Math.floor(SCARPS * Math.min(1.4, Math.sqrt(out / 4.5)) * Math.min(1.8, power(1.75 / earths, 1.3)) + random());
  for (let n = 0; n < scarps; n += 1) {
    const m = spot();
    // (Its lengths fall as faults' do, few long ones.)
    const half = Math.min(0.45, 0.13 / Math.sqrt(1 - 0.92 * random()));
    add('scarp', 'cooling', crust + out * (0.15 + 0.8 * random()), m, poleOf(m, random() - 0.5, random() - 0.5), half, half * 1.05 + 0.12, 0.3 * Math.sqrt(half / 0.3) * power(1.75 / earths, 0.35), 0.009);
  }
  later.sort((a, b) => a.at - b.at);
  // COLD: what stands low over the edge of its ball all year, or never.
  const lean = Math.abs(c.axis) < 1 ? Math.abs(c.axis) * (1 - (c.axis * c.axis) / 6) : 1;
  if (past.dead) {
  past.far = c.locked && c.thick < 0.05;
  past.frost = past.far ? 1 : Math.max(0, Math.min(0.9, FROST / c.light - lean));
  }

  const lay = (h: Happening) => {
    // (The ground a hit fell on: the mean of what was there then, round it.)
    if (h.what === 'basin' || h.what === 'mountain') {
      if (h.size < 0.1) h.ground = pastAt(past, h.x, h.y, h.z, 0.04, ground(h.x, h.y, h.z, 0.04), false);
      else {
        const [a, b] = across(h);
        let sum = 0;
        for (let n = 0; n < 6; n += 1) {
          const [u, v] = ROUND[n];
          const l = Math.sqrt(1 + h.size * h.size);
          const [x, y, z] = [0, 1, 2].map((k) => ([h.x, h.y, h.z][k] + h.size * (a[k] * u + b[k] * v)) / l);
          sum += pastAt(past, x, y, z, 0.05, ground(x, y, z, 0.05), false);
        }
        h.ground = sum / 6;
      }
    }
    past.list.push(h);
  };
  let next = 0;
  let then = 0;
  /** Everything up to a time, whichever came first. */
  const layTo = (to: number) => {
    for (;;) {
      const a = next < hits.length ? hits[next].at : 1e9;
      const b = then < later.length ? later[then].at : 1e9;
      if (Math.min(a, b) >= to) return;
      if (a <= b) { lay(hits[next]); next += 1; } else { lay(later[then]); then += 1; }
    }
  };
  layTo(when);
  if (flooded > 0.02) {
    const N = 640;
    const at = new Float64Array(N * 4);
    for (let n = 0; n < N; n += 1) {
      const y = 1 - (2 * (n + 0.5)) / N;
      // (Evenly round the ball without a sine: a turn of the golden angle at a time.)
      const q = Math.sqrt(1 - y * y);
      const [u, v] = golden(n);
      const [x, z] = [q * u, q * v];
      const h = ground(x, y, z, 0.05);
      flood.px -= h * x;
      flood.py -= h * y;
      flood.pz -= h * z;
      at.set([x, y, z, pastAt(past, x, y, z, 0.05, h, false)], n * 4);
    }
    const l = Math.sqrt(flood.px * flood.px + flood.py * flood.py + flood.pz * flood.pz) || 1;
    // (How much higher it stands on the thin side: more than a mountain's half over the whole ball.)
    const tilt = 0.32;
    flood.px *= tilt / l;
    flood.py *= tilt / l;
    flood.pz *= tilt / l;
    const low = new Float64Array(N);
    for (let n = 0; n < N; n += 1) low[n] = at[n * 4 + 3] - (at[n * 4] * flood.px + at[n * 4 + 1] * flood.py + at[n * 4 + 2] * flood.pz);
    low.sort();
    flood.deep = low[Math.floor(flooded * N)];
    lay(flood);
  }
  layTo(1e9);
  netOver(past.list, past);
  if (!past.dead) {
    const N = 900;
    const low = new Float64Array(N);
    for (let n = 0; n < N; n += 1) { const y = 1 - (2 * (n + 0.5)) / N; const q = Math.sqrt(1 - y * y); const [u, v] = golden(n); low[n] = pastAt(past, q * u, y, q * v, 0.03, ground(q * u, y, q * v, 0.03), false); }
    low.sort();
    past.sea = low[Math.floor((c.water ?? 0) * N)];
    past.mid = low[N >> 1] - past.sea;
  }
  return past;
}

const ROUND: readonly (readonly [number, number])[] = [[1, 0], [0.5, 0.8660254037844386], [-0.5, 0.8660254037844386], [-1, 0], [-0.5, -0.8660254037844386], [0.5, -0.8660254037844386]];
const across = (h: Pick<Happening, 'x' | 'y' | 'z'>): [number[], number[]] => {
  const t = h.y > 0.8 || h.y < -0.8 ? [1, 0, 0] : [0, 1, 0];
  const a = [t[1] * h.z - t[2] * h.y, t[2] * h.x - t[0] * h.z, t[0] * h.y - t[1] * h.x];
  const l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
  for (let n = 0; n < 3; n += 1) a[n] /= l;
  return [a, [h.y * a[2] - h.z * a[1], h.z * a[0] - h.x * a[2], h.x * a[1] - h.y * a[0]]];
};
/** The nth turn by the golden angle, by multiplying. */
const TURNS: [number, number][] = [[1, 0]];
const golden = (n: number): [number, number] => {
  while (TURNS.length <= n) { const [a, b] = TURNS[TURNS.length - 1]; TURNS.push([a * -0.7373688780783197 - b * 0.6754902942615238, b * -0.7373688780783197 + a * 0.6754902942615238]); }
  return TURNS[n];
};

/* ------------------------------------------------------------------ walls as they stand */

/** Up at one even slope, its foot and its brow a little rounded: 0 to 1 between `a` and `b`. */
const EASE = 0.15;
export const ramp = (a: number, b: number, x: number): number => { const t = (x - a) / (b - a); return t <= 0 ? 0 : t >= 1 ? 1 : t < EASE ? (t * t) / (2 * EASE * (1 - EASE)) : t > 1 - EASE ? 1 - ((1 - t) * (1 - t)) / (2 * EASE * (1 - EASE)) : (t - EASE / 2) / (1 - EASE); };
export const rampSlope = (a: number, b: number, x: number): number => { const t = (x - a) / (b - a); return t <= 0 || t >= 1 ? 0 : (t < EASE ? t / EASE : t > 1 - EASE ? (1 - t) / EASE : 1) / ((1 - EASE) * (b - a)); };
/** LOOSE ROCK LIES AT SOME 25 DEGREES (0.466; the walls of the Moon's craters and of Mercury's scarps: 20 to 35, m): so many radians wide is a wall of so many heights. (0.0012: planet.ts `RELIEF`.) */
export const LIES = 0.0012 / (0.466 * (1 - EASE));
/** No wall is drawn narrower than so many samples, or its shade twists like a cord. */
export const DRAWN = 2.5;

/**
 * NO TWO CROSS-SECTIONS OF A WALL ARE ALIKE: how much of its height stands at a place, VARIES[0] (a third to the whole, over some 200 km), how much more or less its brow alone stands, VARIES[8] (over 70 km
 * down to some 5: the ground behind it knows nothing of that), how much wider it is than loose rock at 25 degrees, VARIES[4] (0.75 to
 * 2: it lies at 33 to 12 degrees), and how both change. `n`: which wall, where several stand one behind the other.
 */
export const VARIES = new Float64Array(12);
export function varies(p: Past, x: number, y: number, z: number, n: number, fp: number, slope: boolean): void {
  VARIES.fill(0);
  VARIES[0] = 0.68;
  VARIES[4] = 1.36;
  let f = 31;
  let a = 0.31;
  for (let o = 0; o < 4; o += 1, f *= 3.1, a = o === 0 ? 0.21 : a * 0.52) {
    const k = f * fp;
    if (k >= 0.4) break;
    const shown = (k <= 0.2 ? 1 : 2 - 5 * k) * a;
    const at = o === 0 ? 0 : 8;
    VARIES[at] += shown * snoise(p.lobes, x * f + 2.2 + 13 * n, y * f - 5.1, z * f + 8.7 - 7 * n, slope);
    if (slope) for (let c = 0; c < 3; c += 1) VARIES[at + c + 1] += shown * f * GRAD[c];
  }
  const k = 150 * fp;
  if (k >= 0.4) return;
  const shown = (k <= 0.2 ? 1 : 2 - 5 * k) * 0.62;
  VARIES[4] += shown * snoise(p.lobes, x * 150 - 1.7, y * 150 + 6.3 + 11 * n, z * 150 + 3.9, slope);
  if (slope) for (let c = 0; c < 3; c += 1) VARIES[c + 5] = shown * 150 * GRAD[c];
}

/**
 * SPURS AND GULLIES: how far a wall stands forward or back at a place, `SPUR[0]` (some -1 to 1) and how that changes; one every four kilometres, smaller ones between down to some 700 m, each only as fine as one looks.
 */
export const SPUR = new Float64Array(4);
export function spurs(p: Past, x: number, y: number, z: number, fp: number, slope: boolean): void {
  SPUR.fill(0);
  let f = 1700;
  let a = 0.8;
  for (let o = 0; o < 3; o += 1, f *= 2.6, a *= 0.38) {
    const k = f * fp;
    // (No finer than some four samples from spur to spur: less is a speckle.)
    if (k >= 0.4) return;
    const shown = (k <= 0.2 ? 1 : 2 - 5 * k) * a;
    SPUR[0] += shown * snoise(p.lobes, x * f + 3.1, y * f - 7.7, z * f + 1.9, slope);
    if (slope) for (let n = 0; n < 3; n += 1) SPUR[n + 1] += shown * f * GRAD[n];
  }
}
/** ...by how many radians: a quarter of the wall's width, and never so far that a spur's side is steeper than the wall. */
export const spurOf = (wide: number): number => Math.min(0.25 * wide, 0.0002);

/** The pieces a scarp stands in: where along it each has its middle (-1 to 1), half its length, how far aside it stands (radians), how high (of the whole). Out of the scarp's own numbers, so whoever asks gets the same. */
const PIECES = new WeakMap<Happening, Float64Array>();
export function piecesOf(e: Happening): Float64Array {
  let made = PIECES.get(e);
  if (made !== undefined) return made;
  const random = stream(hash32(Math.floor(e.x * 1e8), Math.floor(e.y * 1e8), Math.floor(e.at * 1e6)));
  const many = 3 + Math.floor(random() * 4);
  made = new Float64Array(many * 4);
  // (Of unlike lengths, laid one after the other over the whole way; each overlaps the next by a quarter or so of itself.)
  const long = Array.from({ length: many }, () => 0.6 + 0.8 * random());
  const sum = long.reduce((a, b) => a + b, 0);
  let from = -1;
  const tall = Math.floor(random() * many);
  for (let n = 0; n < many; n += 1) {
    const l = (2 * long[n]) / sum;
    const side = n % 2 === 0 ? 1 : -1;
    made.set([from + l / 2, Math.min(1, l * (0.62 + 0.14 * random())), side * (0.002 + 0.005 * random()), n === tall ? 1 : 0.45 + 0.5 * random()], n * 4);
    from += l;
  }
  PIECES.set(e, made);
  return made;
}

/** What a scarp makes of a place: [0] height, [1..3] how it changes. `s`: how far aside of its line, `gs` how that changes; `u` along it (-1 to 1), changing by `t`. */
export const S = new Float64Array(4);
/** (Its line bends as it goes, so aside of it is mostly aslant of the wall: it is so much wider told that way.) */
const ASLANT = 1.3 * LIES;
/** How far a scarp's line follows the wandering that every rim here has. */
export const BENT = 0.45;
const BACK = 0.11;
/** How far ground is pushed over the ground before it, for each height its wall has: some four times what a wall of loose rock is wide (a thrust as flat as 10 to 15 degrees moves four to five times what it lifts, m). */
export const PUSHED = 4 * 0.0012 / 0.466;
export const SLID = new Float64Array(4);
/** Where a wall has slid (0 to 1): SLID[0], and how that changes. `f`: how many such places to a radian. */
export function slid(p: Past, x: number, y: number, z: number, f: number, fp: number, slope: boolean): void {
  SLID.fill(0);
  const k = f * fp;
  if (k >= 0.4) return;
  const shown = k <= 0.2 ? 1 : 2 - 5 * k;
  const n = snoise(p.lobes, x * f - 9.2, y * f + 4.4, z * f + 6.8, slope) * shown;
  SLID[0] = step(0.15, 0.5, n);
  if (slope && SLID[0] > 0) { const d = stepSlope(0.15, 0.5, n) * f * shown; for (let c = 0; c < 3; c += 1) SLID[c + 1] = d * GRAD[c]; }
}
export function scarp(p: Past, e: Happening, x: number, y: number, z: number, s: number, gs: readonly number[], u: number, t: readonly number[], fp: number, slope: boolean): void {
  S.fill(0);
  const least = Math.min(0.03, DRAWN * fp);
  const widest = Math.max(e.deep * ASLANT, least);
  if (s <= -0.012 - 2 * widest || s >= BACK + 0.012) return;
  const pieces = piecesOf(e);
  // Its height goes up and down along its way (VARIES), and here and there the wall has come down (SLID).
  varies(p, x, y, z, 0, fp, slope);
  const lies = ASLANT * VARIES[4];
  const near = s < 0.012 + 2 * widest;
  if (near) { spurs(p, x, y, z, fp, slope); slid(p, x, y, z, 380, fp, slope); } else { SPUR.fill(0); SLID.fill(0); }
  for (let n = 0; n < pieces.length; n += 4) {
    const v = (u - pieces[n]) / pieces[n + 1];
    if (v <= -1 || v >= 1) continue;
    const most = e.deep * pieces[n + 3];
    const on = 1 - v * v;
    const w0 = Math.max(most * ASLANT, least);
    const shift = 0.8 * spurOf(w0);
    const a = s - pieces[n + 2] - shift * SPUR[0] - 0.4 * w0 * SLID[0];
    // (The brow's own ups and downs end some 25 km behind it.)
    const lip = 1 - step(0.0005, 0.0045, a);
    const stands = VARIES[0] + VARIES[8] * lip;
    const high = most * on * stands;
    // (As wide as it is high here: so one slope from end to end, and only lower.)
    const thin = high * lies > least;
    const w = thin ? high * lies : least;
    const up = ramp(0, w, a);
    const dup = rampSlope(0, w, a);
    const down = 1 - step(widest, BACK, a);
    const heap = 0.24 * SLID[0] * step(-1.3 * w0, 0, a) * (1 - step(0, w0, a));
    S[0] += high * (up * down + heap);
    if (!slope) continue;
    const da = high * (dup * down - up * stepSlope(widest, BACK, a) + 0.24 * SLID[0] * (stepSlope(-1.3 * w0, 0, a) * (1 - step(0, w0, a)) - step(-1.3 * w0, 0, a) * stepSlope(0, w0, a)));
    // (The wall's width goes with its height: a point on it lies lower on a wider one.)
    const dh = up * down + heap - (thin ? high * down * dup * (a / w) * lies : 0);
    const dl = thin ? -high * down * dup * (a / w) * high * ASLANT : 0;
    const dv = (most * stands * -2 * v) / pieces[n + 1];
    const da2 = da - dh * most * on * VARIES[8] * stepSlope(0.0005, 0.0045, a);
    const slides = -0.4 * w0 * da2 + high * 0.24 * step(-1.3 * w0, 0, a) * (1 - step(0, w0, a));
    for (let c = 0; c < 3; c += 1) S[c + 1] += da2 * (gs[c] - shift * SPUR[c + 1]) + dh * (dv * t[c] + most * on * (VARIES[c + 1] + VARIES[c + 9] * lip)) + dl * VARIES[c + 5] + slides * SLID[c + 1];
  }
}

/* ------------------------------------------------------------------ the ground */

/** What the last `pastAt` found, read straight after it: how the ground's own slope is to be multiplied and what is added to it; then 1 where lava lies on top; then the place itself. */
export const PAST = new Float64Array(8);
const MOST = 96;
const IN = new Int32Array(MOST);
const FAR = new Float64Array(MOST);
/** The scarps that reach here, in their order: each one's place in IN, its height and slope. */
const MOST_THROWN = 12;
const THROWN_AT = new Int32Array(MOST_THROWN);
const THROWN = new Float64Array(MOST_THROWN * 4);
/** Small craters' height and slope, by how many of the things that reach here came before each. */
export const SMALL = new Float64Array((MOST + 1) * 4);

export const SMALL_FROM = 6.6;
export const SMALL_STEP = 1.9;
export const SMALL_LAYERS = 14;

/** The ground at a place, with all that happened to it. `h`: its own height. */
export function pastAt(p: Past, x: number, y: number, z: number, fp: number, h: number, slope: boolean): number {
  // What reaches here, oldest first.
  let many = 0;
  if (p.list.length > 0) {
    // (While the list is being laid there is no net yet: all of it is asked.)
    const netted = p.from.length > 0;
    const c = netted ? cellOf(x, y, z) : 0;
    const to = netted ? p.from[c + 1] : p.list.length;
    for (let n = netted ? p.from[c] : 0; n < to && many < MOST; n += 1) {
      const at = netted ? p.of[n] : n;
      const e = p.list[at];
      if (e.what === 'flood') { IN[many] = at; many += 1; continue; }
      const dx = x - e.x;
      const dy = y - e.y;
      const dz = z - e.z;
      const d = dx * dx + dy * dy + dz * dz;
      if (d >= e.reach * e.reach) continue;
      IN[many] = at;
      FAR[many] = Math.sqrt(d);
      many += 1;
    }
  }
  smalls(p, many, x, y, z, fp, slope);
  let m = 1;
  let thrown = 0;
  let gx = 0;
  let gy = 0;
  let gz = 0;
  let lava = 0;
  h += SMALL[0];
  if (slope) { gx = SMALL[1]; gy = SMALL[2]; gz = SMALL[3]; }
  let wob = -9;
  let wx = 0;
  let wy = 0;
  let wz = 0;
  // SCARPS, before all else: ground pushed over ground takes with it what lay on it, so every older hit is asked for where its ground came from.
  for (let i = 0; i < many; i += 1) {
    const e = p.list[IN[i]];
    if (e.what !== 'scarp' || thrown === MOST_THROWN || x * e.x + y * e.y + z * e.z <= 0) continue;
    const t = [(e.py * e.z - e.pz * e.y) / e.size, (e.pz * e.x - e.px * e.z) / e.size, (e.px * e.y - e.py * e.x) / e.size];
    const u = x * t[0] + y * t[1] + z * t[2];
    if (u <= -1 || u >= 1) continue;
    if (wob === -9) { wander(p, x, y, z, fp, slope); wob = W[0]; wx = W[1]; wy = W[2]; wz = W[3]; }
    scarp(p, e, x, y, z, x * e.px + y * e.py + z * e.pz + BENT * wob, [e.px + BENT * wx, e.py + BENT * wy, e.pz + BENT * wz], u, t, fp, slope);
    if (S[0] === 0) continue;
    THROWN_AT[thrown] = i;
    THROWN.set(S, thrown * 4);
    thrown += 1;
  }
  let next = 0;
  for (let i = 0; i < many; i += 1) {
    const e = p.list[IN[i]];
    if (e.what === 'flood') {
      const level = e.deep + e.px * x + e.py * y + e.pz * z;
      if (h < level) {
        // (Lava lies flat; what it drowned still shows through by a breath.)
        lava = 1;
        h = level + (h - level) * DROWNED;
        m *= DROWNED;
        gx = gx * DROWNED + e.px * (1 - DROWNED);
        gy = gy * DROWNED + e.py * (1 - DROWNED);
        gz = gz * DROWNED + e.pz * (1 - DROWNED);
      }
    } else if (e.what === 'basin') {
      if (wob === -9) { wander(p, x, y, z, fp, slope); wob = W[0]; wx = W[1]; wy = W[2]; wz = W[3]; }
      // (Where this ground lay before the younger scarps moved it.)
      let [rx, ry, rz] = [x - e.x, y - e.y, z - e.z];
      let far = FAR[i];
      if (next < thrown) {
        for (let k = next; k < thrown; k += 1) { const by = PUSHED * THROWN[k * 4]; const o = p.list[IN[THROWN_AT[k]]]; rx += by * o.px; ry += by * o.py; rz += by * o.pz; }
        far = Math.sqrt(rx * rx + ry * ry + rz * rz);
      }
      const q = far / e.size + wob;
      basin(p, e, x, y, z, rx, ry, rz, q, fp, wob, slope);
      const keep = 1 - B[2];
      const old = h;
      h = h * keep + e.ground * B[2] + B[0];
      if (q < 0.93) lava = 0;
      if (slope) {
        const dq = B[1] - (old - e.ground) * B[3];
        const k = far > 1e-9 ? (dq * B[5]) / (e.size * far) : 0;
        m *= keep;
        const dw = dq * B[5] + B[4];
        // What goes with where the ground lay, and what with where it lies.
        const [ax, ay, az] = [k * rx + E[0], k * ry + E[1], k * rz + E[2]];
        gx = gx * keep + ax + dw * wx + dq * E[3] + E[6];
        gy = gy * keep + ay + dw * wy + dq * E[4] + E[7];
        gz = gz * keep + az + dw * wz + dq * E[5] + E[8];
        for (let n = next; n < thrown; n += 1) {
          const o = p.list[IN[THROWN_AT[n]]];
          const by = PUSHED * (ax * o.px + ay * o.py + az * o.pz);
          gx += by * THROWN[n * 4 + 1];
          gy += by * THROWN[n * 4 + 2];
          gz += by * THROWN[n * 4 + 3];
        }
      }
    } else if (e.what === 'scarp') {
      if (next < thrown && THROWN_AT[next] === i) {
        h += THROWN[next * 4];
        if (slope) { gx += THROWN[next * 4 + 1]; gy += THROWN[next * 4 + 2]; gz += THROWN[next * 4 + 3]; }
        next += 1;
      }
    }
    else {
      if (wob === -9) { wander(p, x, y, z, fp, slope); wob = W[0]; wx = W[1]; wy = W[2]; wz = W[3]; }
      if (e.what === 'mountain' || e.what === 'swell') {
        // (Only its foot wanders: its flanks are the evenest slope there is.)
        const f = FAR[i] / e.size;
        const by = e.what === 'mountain' ? 1.4 * step(0.5, 0.9, f) : 0;
        const q = f + wob * by;
        dome(e, q, fp);
        const keep = 1 - B[2];
        const old = h;
        h = h * keep + e.ground * B[2] + B[0];
        if (e.what === 'mountain' && q < 1.02) {
          gullies(p, e, x, y, z, FAR[i], f, fp, slope);
          h += FLOWS[0];
          // (Dark where its last flows ran, down its gullies from the top, some nearly to the foot; between them it is as pale as any old ground.)
          lava = f < 0.5 - 0.55 * FLOWS[4] ? 1 : 0;
        } else FLOWS.fill(0);
        if (slope) {
          const dq = B[1] - (old - e.ground) * B[3];
          const k = FAR[i] > 1e-9 ? (dq * (1 + (by > 0 ? 1.4 * wob * stepSlope(0.5, 0.9, f) : 0))) / (e.size * FAR[i]) : 0;
          const w = dq * by;
          m *= keep;
          gx = gx * keep + k * (x - e.x) + w * wx + FLOWS[1];
          gy = gy * keep + k * (y - e.y) + w * wy + FLOWS[2];
          gz = gz * keep + k * (z - e.z) + w * wz + FLOWS[3];
        }
      } else if (x * e.x + y * e.y + z * e.z > 0) {
        // A line over the ground: how far aside of it, and how far along.
        const tx = e.py * e.z - e.pz * e.y;
        const ty = e.pz * e.x - e.px * e.z;
        const tz = e.px * e.y - e.py * e.x;
        const u = (x * tx + y * ty + z * tz) / e.size;
        if (u > -1 && u < 1) {
          const bend = e.cause === 'lid' ? 0.36 : 0.35;
          const s = x * e.px + y * e.py + z * e.pz + bend * wob;
          line(e, s, 1 - u * u, fp);
          if (B[0] !== 0 || B[1] !== 0) {
            h += B[0];
            if (lava === 1 && e.what === 'crack' && B[0] < -0.02) lava = 0;
            if (slope) {
              const du = B[2] * -2 * u / e.size;
              gx += B[1] * (e.px + bend * wx) + du * tx;
              gy += B[1] * (e.py + bend * wy) + du * ty;
              gz += B[1] * (e.pz + bend * wz) + du * tz;
            }
          }
        }
      }
    }
    const at = (i + 1) * 4;
    h += SMALL[at];
    if (slope) { gx += SMALL[at + 1]; gy += SMALL[at + 2]; gz += SMALL[at + 3]; }
  }
  if (slope) {
    const out = gx * x + gy * y + gz * z;
    PAST[1] = gx - out * x;
    PAST[2] = gy - out * y;
    PAST[3] = gz - out * z;
  }
  PAST[0] = m;
  h -= p.sea;
  PAST[4] = lava;
  PAST[5] = x;
  PAST[6] = y;
  PAST[7] = z;
  return h;
}
/** No rim is a compass' circle and no wall a ruler's line: how far each is off its way here (a share of its width), and how that changes (x, y, z). From lobes half a sea wide down to gullies, as fine as is looked. */
export const W = new Float64Array(4);
export function wander(p: Past, x: number, y: number, z: number, fp: number, slope: boolean): void {
  W[0] = 0.05 * snoise(p.lobes, x * 7, y * 7, z * 7, slope);
  for (let n = 0; n < 3; n += 1) W[n + 1] = 0.35 * GRAD[n];
  let f = 12.7;
  let calm = 0.2;
  for (let o = 0; o < 8; o += 1, f *= o === 1 ? 23 / 12.7 : 2.7, calm = o === 1 ? 0.4 : calm * 0.68) {
    const k = f * fp;
    // (No finer than three samples from bay to bay.)
    if (k >= 0.8) return;
    const a = ((k <= 0.4 ? 1 : 2 - 2.5 * k) * calm) / f;
    W[0] += a * snoise(p.lobes, x * f + 5, y * f, z * f - o, slope);
    if (slope) for (let n = 0; n < 3; n += 1) W[n + 1] += a * f * GRAD[n];
  }
}
/** A wall of loose rock stands at some 30 degrees and no steeper (lunar crater walls: 25 to 35): so wide is one this high (heights), or as wide as one can see from here. (0.0012: planet.ts `RELIEF`.) */
export const wallOf = (high: number, fp: number): number => { const w = (high * 0.0012) / 0.6; const least = DRAWN * fp; return w > least ? w : least; };
export const DROWNED = 0.05;
export const GONE = 0.86;

/** A hit's own shape at `q` of its radius: [0] height over the ground it fell on, [1] its slope by q; [2] how much of what was there it has done away with, [3] that one's slope; [4] how its height goes with `wob` itself. */
export const B = new Float64Array(6);
/** ...[5] how q as it is asked goes with q; and in E what goes with the place itself: [0..2] height, by where the ground lay; [3..5] q, by where it lies; [6..8] height, by where it lies. */
export const E = new Float64Array(9);
const ASIDE = [0, 1, 2, 6, 7, 8];
/** The steps' shares of the climb at a place, and how those change. */
const EACH = 19;
const STEP = new Float64Array(3 * EACH);
/** How far a worn rim stands up and down as it goes round, by the same lobes its way has. */
export const BROKEN = 13;
/** What is left of a hit's depth and of its rim (heights): the rim goes before the depth does. */
export const deepNow = (e: Happening): number => e.deep * (1 - 0.6 * e.soft);
export const rimNow = (e: Happening): number => e.deep * RIM * (1 - e.soft) * (1 - 0.4 * e.soft);
export function basin(p: Past, e: Happening, x: number, y: number, z: number, rx: number, ry: number, rz: number, q: number, fp: number, wob: number, slope: boolean): void {
  const { size, soft } = e;
  const deep = deepNow(e);
  const rim = rimNow(e);
  const broken = 1 + BROKEN * soft * wob;
  E.fill(0);
  B[5] = 1;
  const foot = (size < 0.03 ? 0.45 : size < 0.12 ? 0.68 : 0.76) * (1 - 0.75 * soft);
  const steps = size < 0.03 ? 1 : size < 0.12 ? 2 : 3;
  // One step's wall, as wide as it is high (radians), and whether one is near enough to see that it is no compass' work.
  // (...and half as much again, for some of them stand twice as high as their share.)
  const wall = Math.max(DRAWN * fp, ((deep + rim) / steps) * LIES);
  const rough = Math.min(1, Math.max(0, 2 - (5 * fp) / (size * (1 - foot))));
  // SPURS AND GULLIES: the whole wall stands forward here and back there.
  if (rough > 0 && q > foot - 0.15 && q < 1.12 + wall / size) {
    const end = 1 + wall / size;
    const on = step(foot - 0.15, foot, q) * (1 - step(end, end + 0.12, q));
    const by = (spurOf(wall) * (1 - 0.6 * soft)) / size;
    spurs(p, x, y, z, fp, slope);
    if (slope) {
      B[5] = 1 + by * SPUR[0] * (stepSlope(foot - 0.15, foot, q) - stepSlope(end, end + 0.12, q));
      for (let n = 0; n < 3; n += 1) E[n + 3] = by * on * SPUR[n + 1];
    }
    q += by * on * SPUR[0];
  }
  // How much is gone: all inside, and under what was thrown out beyond the rim less and less.
  // (A seventh of the old land shows through its floor: none is a table.)
  B[2] = GONE * (1 - step(0.9, 1.7, q));
  B[3] = -GONE * stepSlope(0.9, 1.7, q);
  if (q >= 1) {
    // What it threw out, thinner with the third power of the way (m: McGetchin et al. 1973); at the end of its reach nothing.
    const t = (q - 1) / 1;
    const end = t >= 1 ? 0 : (1 - t) * (1 - t);
    const thin = 1 / (q * q * q);
    B[0] = rim * thin * end * broken;
    B[1] = t >= 1 ? 0 : rim * (-3 * thin * end / q - 2 * (1 - t) * thin) * broken;
    B[4] = rim * thin * end * BROKEN * soft;
  } else {
    // A flat floor, a wall in steps: one for a crater, two or three as they are wider (slumped terraces). In a worn one the steps are gone and the foot of the wall has crept in, till it is a hollow.
    const t = q <= foot ? 0 : (q - foot) / (1 - foot);
    const climb = deep + rim * broken;
    const old = Math.min(1, 1.8 * soft);
    let by = 0;
    let dby = 0;
    if (t > 0) {
      // Each step has a height of its own, and that goes up and down round the ring: where one runs out the others have the more. And each lies a little further in or out.
      const wide = Math.min(0.9 / steps, wall / (size * (1 - foot)));
      const f = 2.3 / size;
      // A SLIDE has come down here and there: the step lies buried in its own rock, four times as wide and as much less steep, its brow bitten back and its foot out on the next one.
      if (rough > 0 && size >= 0.03) slid(p, x, y, z, 260, fp, slope); else SLID.fill(0);
      const buried = 1 + 3 * SLID[0];
      let sum = 0;
      for (let n = 0; n < steps; n += 1) {
        const o = n * EACH;
        STEP[o] = 1;
        for (let c = 1; c < EACH; c += 1) STEP[o + c] = 0;
        if (steps > 1) {
          // (Round the whole ring by where the ground lay; from wall to wall by where it lies.)
          const v = rough * snoise(p.lobes, rx * f + 31 * n + 7 * e.own, ry * f - 17 * n, rz * f + 5.5, slope);
          if (slope) for (let c = 0; c < 3; c += 1) STEP[o + 1 + c] = 1.25 * rough * f * GRAD[c];
          varies(p, x, y, z, n + 1, fp, slope);
          STEP[o + 11] = 1.25 * v;
          for (let c = 0; c < 3; c += 1) STEP[o + 12 + c] = STEP[o + 1 + c];
          const w = 1 + 1.25 * v + 1.6 * rough * (VARIES[0] - 0.68);
          for (let c = 0; c < 3; c += 1) STEP[o + 4 + c] = 1.6 * rough * VARIES[c + 1];
          // (Never quite nothing: a step that has run out is a breath of one, and it runs out evenly.)
          const out = w < 0.3 ? (w > -0.2 ? w + 0.2 : 0) : 0.5;
          STEP[o] = w < 0.3 ? 0.05 + out * out : w;
          for (let c = 1; c < 7; c += 1) STEP[o + c] *= 2 * out;
        } else varies(p, x, y, z, 1, fp, slope);
        const by = 1 + rough * (VARIES[4] - 1);
        STEP[o + 7] = wide * by * buried;
        for (let c = 0; c < 3; c += 1) STEP[o + 8 + c] = wide * (rough * VARIES[c + 5] * buried + 3 * by * SLID[c + 1]);
        for (let c = 0; c < 4; c += 1) STEP[o + 15 + c] = rough * VARIES[c + 8];
        sum += STEP[o];
      }
      let st = 0;
      let dst = 0;
      for (let n = 0; n < steps; n += 1) {
        const o = n * EACH;
        // (The top one's brow is the rim and stays.)
        const lean = n === steps - 1 ? 0 : (0.22 * STEP[o + 11]) / steps;
        const [mid, half] = n === steps - 1 ? [1, 1] : [(n + 1) / steps + lean - wide / 2, 0.5];
        const lies = STEP[o + 7];
        const r1 = ramp(mid - lies * half, mid - lies * half + lies, t);
        const d1 = rampSlope(mid - lies * half, mid - lies * half + lies, t);
        const share = STEP[o] / sum;
        // (Its brow's own ups and downs end a few walls' widths behind it; the top one's go on over the rim, below.)
        const [end0, end1] = [mid + lies * (1 - half), mid + lies * (4 - half)];
        const lip = n === steps - 1 ? 0 : 1 - step(end0, end1, t);
        const part = share * (1 + STEP[o + 15] * lip);
        st += part * r1;
        dst += part * d1 - (n === steps - 1 ? 0 : share * STEP[o + 15] * stepSlope(end0, end1, t) * r1);
        if (!slope) continue;
        const fall = n === steps - 1 ? 0 : share * STEP[o + 15] * stepSlope(end0, end1, t) * r1;
        // (Told from `mid`, a wider one lies further out on both sides, and so does the end of its brow.)
        const wider = -part * d1 * ((t - mid) / lies) + fall * (1 - half + (3 * (t - end0)) / (end1 - end0));
        for (let c = 0; c < 3; c += 1) E[c + 6] += wider * STEP[o + 8 + c] + share * lip * r1 * STEP[o + 16 + c];
        if (steps > 1) for (let c = 0; c < 6; c += 1) {
          let all = 0;
          for (let k = 0; k < steps; k += 1) all += STEP[k * EACH + 1 + c];
          E[ASIDE[c]] += (r1 * (1 + STEP[o + 15] * lip) * (STEP[o + 1 + c] - share * all)) / sum - (c > 2 || n === steps - 1 ? 0 : ((part * d1 - fall) * 0.22 * STEP[o + 12 + c]) / steps);
        }
      }
      const even = t * t * (3 - 2 * t);
      const stands = 0.35 * t + 0.65 * st;
      by = (1 - old) * stands + old * even;
      dby = (1 - old) * (0.35 + 0.65 * dst) + old * 6 * t * (1 - t);
      if (slope) for (const c of ASIDE) E[c] *= climb * (1 - old) * 0.65;
    }
    B[0] = -deep + climb * by;
    B[1] = q <= foot ? 0 : (climb * dby) / (1 - foot);
    B[4] = rim * BROKEN * soft * by;
    // A peak in the middle; from some 0.09 on a ring instead at half its width (m: Baker et al. 2011), and in the greatest a third between. (Worn away and drowned in dust with the rest.)
    const left = e.deep * (1 - soft) * (1 - soft);
    if (size < 0.09) {
      const c = 0.16;
      if (size >= 0.02 && q < c) { const v = 1 - (q * q) / (c * c); B[0] += left * 0.45 * v * v; B[1] -= (left * 0.45 * 4 * v * q) / (c * c); }
    } else {
      ring(p, e, rx, ry, rz, 0, 0.5, 0.055, left * 0.42, q, slope);
      if (size > 0.32) ring(p, e, rx, ry, rz, 1, 0.71, 0.04, left * 0.3, q, slope);
    }
  }
  // (The rim's own ups and downs along its way: up its wall, and gone a few walls' widths outside.)
  const over = (1.3 * wall) / size;
  if (rough > 0 && q > 1 - over && q < 1 + 4 * over) {
    if (q >= 1 || steps > 1) varies(p, x, y, z, steps, fp, slope);
    const high = ((deep + rim) * 0.5 * rough * (1 - soft)) / steps;
    const inward = step(1 - over, 1, q);
    const outward = 1 - step(1, 1 + 4 * over, q);
    B[0] += high * VARIES[8] * inward * outward;
    B[1] += high * VARIES[8] * (stepSlope(1 - over, 1, q) * outward - inward * stepSlope(1, 1 + 4 * over, q));
    if (slope) for (let c = 0; c < 3; c += 1) E[c + 6] += high * inward * outward * VARIES[c + 9];
  }
  if (size > 0.32) ring(p, e, rx, ry, rz, 2, 1.42, 0.09, rim * 0.75, q, slope);
}
/** A RING STANDS IN ARCS: seven tenths of it round a young basin, four tenths round the oldest; the rest has sunk or was thrown over. `n`: which of its rings. */
export function ring(p: Past, e: Happening, rx: number, ry: number, rz: number, n: number, at: number, wide: number, high: number, q: number, slope: boolean): void {
  const t = (q - at) / wide;
  if (t <= -1 || t >= 1) return;
  const f = 2.6 / e.size;
  const from = -0.3 + 0.8 * Math.min(0.5, e.soft);
  const lobe = snoise(p.lobes, rx * f - 23 * n + 5 * e.own, ry * f + 3.7, rz * f + 19 * n, slope);
  const stands = step(from, from + 0.22, lobe);
  if (stands === 0) return;
  const v = 1 - t * t;
  B[0] += high * v * v * stands;
  B[1] -= ((high * 4 * v * t) / wide) * stands;
  if (slope) { const d = high * v * v * stepSlope(from, from + 0.22, lobe) * f; for (let c = 0; c < 3; c += 1) E[c] += d * GRAD[c]; }
}

/** A mountain of lava, or a swelling, at `q` of its foot; into B as `basin` does. */
export function dome(e: Happening, q: number, fp: number): void {
  B[0] = 0; B[1] = 0; B[2] = 0; B[3] = 0;
  if (e.what === 'swell') {
    if (q >= 1) return;
    const v = 1 - q * q;
    B[0] = e.deep * v * v;
    B[1] = -4 * e.deep * v * q;
    return;
  }
  if (q >= 1.1) return;
  // It has buried what lay there; a long slope, steeper the higher, a cliff at its foot (Olympus Mons: 8 km of 22), a pit on top.
  B[2] = 1 - step(1, 1.1, q);
  B[3] = -stepSlope(1, 1.1, q);
  const wide = Math.min(0.1, wallOf(e.deep * 0.24, fp) / e.size);
  const cliff = 0.24 * (1 - step(1.02 - wide, 1.02, q));
  const dcliff = -0.24 * stepSlope(1.02 - wide, 1.02, q);
  const t = q < 1 ? 1 - q : 0;
  B[0] = e.deep * (cliff + 0.76 * t * (0.45 + 0.55 * t));
  B[1] = e.deep * (dcliff - (q < 1 ? 0.76 * (0.45 + 1.1 * t) : 0));
  if (q < 0.15) { B[0] -= e.deep * 0.2 * (1 - step(0.09, 0.15, q)); B[1] += e.deep * 0.2 * stepSlope(0.09, 0.15, q); }
}
/** What lava that ran down a mountain left on its flank: ribs and gullies from under the pit to the foot, a few hundredths of its height. [0] height, [1..3] how it changes, [4] rib or gully here (-1 to 1). */
export const FLOWS = new Float64Array(5);
export const GULLY = 0.034;
export function gullies(p: Past, e: Happening, x: number, y: number, z: number, far: number, f: number, fp: number, slope: boolean): void {
  FLOWS.fill(0);
  if (far < 1e-6 || f >= 1) return;
  const [tx, ty, tz] = [(x - e.x) / far, (y - e.y) / far, (z - e.z) / far];
  // (Nothing on the top, nothing at the foot.)
  const on = 4 * f * (1 - f);
  const don = (4 * (1 - 2 * f)) / e.size;
  let k = 2.1;
  let turn = 9;
  let high = e.deep * GULLY;
  for (let o = 0; o < 4; o += 1, k *= 2.2, turn *= 2.2, high *= 0.3) {
    // (Which way it lies from the top says which gully; the place itself lets it wind a little on its way.)
    const fine = (k / far + turn) * fp;
    if (fine >= 0.6) return;
    const shown = fine <= 0.3 ? 1 : 2 - fine / 0.3;
    const v = snoise(p.lobes, tx * k + x * turn, ty * k + y * turn, tz * k + z * turn, slope) * shown;
    FLOWS[4] += v * (o === 0 ? 0.7 : 0.7 * 0.4 ** o);
    FLOWS[0] += high * on * v;
    if (!slope) continue;
    const c = GRAD[0] * tx + GRAD[1] * ty + GRAD[2] * tz;
    const m = high * shown * on;
    FLOWS[1] += m * ((k * (GRAD[0] - c * tx)) / far + turn * GRAD[0]) + high * v * don * tx;
    FLOWS[2] += m * ((k * (GRAD[1] - c * ty)) / far + turn * GRAD[1]) + high * v * don * ty;
    FLOWS[3] += m * ((k * (GRAD[2] - c * tz)) / far + turn * GRAD[2]) + high * v * don * tz;
  }
}
/** What runs along a line, `s` aside of it (radians) and `on` of its full strength there: B[0] height, B[1] its slope by s, B[2] by `on`. */
export function line(e: Happening, s: number, on: number, fp: number): void {
  B[0] = 0; B[1] = 0; B[2] = 0;
  {
    const half = e.own * (0.35 + 0.65 * on);
    const a = s < 0 ? -s : s;
    if (a >= half * 1.5) return;
    // A flat floor, steep walls, a low shoulder.
    const from = half - Math.min(half * 0.6, wallOf(e.deep * on, fp));
    const v = step(from, half, a);
    B[2] = -e.deep * (1 - v);
    B[0] = B[2] * on;
    B[1] = e.deep * on * stepSlope(from, half, a) * (s < 0 ? -1 : 1);
    return;
  }
}

/** The small craters round a place, into SMALL, each by how many of the `many` things that reach here are older than it. As many of a size as the law has them: each layer 1.9 times finer has 1.9^2 times more. */
export function smalls(p: Past, many: number, x: number, y: number, z: number, fp: number, slope: boolean): void {
  for (let n = 0; n < (many + 1) * 4; n += 1) SMALL[n] = 0;
  let s = SMALL_FROM;
  for (let layer = 0; layer < SMALL_LAYERS; layer += 1, s *= SMALL_STEP) {
    const k = 3 * s * fp * 3.2;
    if (k >= 2) return;
    const shown = k <= 1 ? 1 : 2 - k;
    // (Air wears out the finest first.)
    const worn = p.thick > 0 ? 1 / (1 + p.thick * 0.02 * s * s * p.age) : 1;
    if (worn < 0.02) return;
    const ix = Math.floor(x * s);
    const iy = Math.floor(y * s);
    const iz = Math.floor(z * s);
    const ox = x * s - ix < 0.5 ? -1 : 0;
    const oy = y * s - iy < 0.5 ? -1 : 0;
    const oz = z * s - iz < 0.5 ? -1 : 0;
    for (let c = 0; c < 8; c += 1) {
      const cx = ix + ox + (c & 1);
      const cy = iy + oy + ((c >> 1) & 1);
      const cz = iz + oz + (c >> 2);
      const h1 = hash32(cx ^ p.seed, cy, cz);
      if ((h1 & 0xffff) / 65536 > p.small) continue;
      const h2 = hash32(h1, 17, layer);
      let mx = cx + 0.25 + (h2 & 0xffff) / 131072;
      let my = cy + 0.25 + (h2 >>> 16) / 131072;
      let mz = cz + 0.25 + (h1 >>> 16) / 131072;
      // (Its middle on the ball: only a cell the ball runs through has one.)
      const l = Math.sqrt(mx * mx + my * my + mz * mz) / s;
      if (l < 1 - 0.29 / s || l > 1 + 0.29 / s) continue;
      mx /= l * s; my /= l * s; mz /= l * s;
      const h3 = hash32(h2, 3, layer);
      const u = (h3 & 0xffff) / 65536;
      // Within a layer too they fall by the law: from 0.33 of a cell down to a 1.9th of it.
      const r = 0.33 / s / (1 + 0.9 * u);
      const ex = x - mx;
      const ey = y - my;
      const ez = z - mz;
      const d = Math.sqrt(ex * ex + ey * ey + ez * ez);
      const q = d / r;
      if (q >= 1.5) continue;
      const share = (h3 >>> 16) / 65536;
      let b = 0;
      while (b < many && p.list[IN[b]].share < share) b += 1;
      const deep = (0.4 * Math.sqrt(r / 0.05) * (0.2 + 0.8 * share * share)) * shown * worn;
      // (As the great ones: an old one is a soft hollow with no rim left.)
      const rim = deep * 0.35 * share;
      let hq = 0;
      let dq = 0;
      if (q < 1) { hq = (rim + deep) * q * q - deep; dq = 2 * (rim + deep) * q; } else { const t = (q - 1) / 0.5; hq = rim * (1 - t * t * (3 - 2 * t)); dq = (rim * (-6 * t + 6 * t * t)) / 0.5; }
      const at = b * 4;
      SMALL[at] += hq;
      if (slope && d > 1e-12) { const g = dq / r / d; SMALL[at + 1] += g * ex; SMALL[at + 2] += g * ey; SMALL[at + 3] += g * ez; }
    }
  }
}

/* ------------------------------------------------------------------ the kinds of ground */

/** Whether frost lies here for good; its edge goes in lobes, as the land lets the sun in, and `tear` (-1 to 1) only nibbles at it: one line, no dust of dots. */
export function frostAt(p: Past, x: number, y: number, z: number, tear: number): boolean {
  if (p.far) return x < 0.1 && (x < -0.2 || x < -0.05 + 0.08 * snoise(p.lobes, x * 7, y * 7, z * 7) + 0.012 * tear);
  if (p.frost <= 0.02) return false;
  const [out, edge] = [1 - y * y, p.frost * p.frost];
  return out < edge * 1.6 && out < edge * (1 + 0.45 * snoise(p.lobes, (x * 1.6) / p.frost, y * 7, (z * 1.6) / p.frost) + 0.06 * tear);
}

/** Which way the wind blows at this height on the ball (1 east, -1 west), as biome.ts's belts have it. */
const windOf = (p: Past, y: number): number => { const a = Math.abs(y); /* (A belt is an even share of the way to the pole; the arc of a sine by a short sum.) */ const arc = a > 0.7071 ? 1.5707963267948966 - arcOf(Math.sqrt(1 - a * a)) : arcOf(a); return Math.floor((arc / 1.5707963267948966) * p.belts) % 2 === 0 ? -1 : 1; };
const arcOf = (v: number): number => { const q = v * v; return v * (1 + q * (1 / 6 + q * (3 / 40 + q * (15 / 336 + q * (105 / 3456 + q * 0.0224))))); };
/**
 * WHAT THIN AIR DOES: where two belts of wind meet the sand they carry falls, pale, in a broken band round the ball; and in the lee of a hit's rim it lies in a tail, down the wind (m: as on Mars). 1 where sand lies.
 */
export function sandAt(p: Past, x: number, y: number, z: number, h: number, tear: number): number {
  if (p.belts === 0) return 0;
  const wind = windOf(p, y);
  const flat = Math.sqrt(Math.max(1e-9, 1 - y * y));
  // (East here, along the ground.)
  const [ex, ez] = [-z / flat, x / flat];
  for (const e of p.list) {
    // (A tail wants a sharp rim: only the younger and smaller have one, and not everywhere is there sand to carry.)
    if (e.what !== 'basin' || e.size > 0.09 || e.deep < 0.12 || e.own > 0.35) continue;
    const dx = x - e.x;
    const dy = y - e.y;
    const dz = z - e.z;
    const along = (dx * ex + dz * ez) * wind;
    const long = e.size * (3.2 + 1.6 * e.own);
    if (along < e.size * 0.9 || along > long + e.size) continue;
    const on = 1 - (along - e.size) / long;
    if (Math.abs(dy) < e.size * (0.12 + 0.5 * on) * (1 + 0.25 * tear)) return 1;
  }
  // (Fields of dunes, not a painted ring: they lie where the ground is low and the winds of both sides reach.)
  const field = snoise(p.lobes, x * 4, y * 9, z * 4) + 0.3 * snoise(p.lobes, x * 13, y * 13, z * 13);
  const wide = 0.03 + 0.035 * field;
  if (field < 0.1 || h > 0.1) return 0;
  return windOf(p, y + wide) !== wind || windOf(p, y - wide) !== wind ? 1 : 0;
}

/**
 * WHAT IS LONG AND NARROW falls between a ball's samples, so it is asked for by itself, and no narrower than `least` (radians) to a side: 1 the floor of a gorge, 2 the wall of a long scarp, 0 neither. A hit since then has wiped it out where it fell.
 */
export function lineAt(p: Past, x: number, y: number, z: number, least: number): number {
  for (let n = 0; n < p.list.length; n += 1) {
    const e = p.list[n];
    const gorge = e.what === 'crack' && e.cause === 'lid';
    if (!gorge && (e.what !== 'scarp' || e.size < LONG)) continue;
    const s = x * e.px + y * e.py + z * e.pz;
    if (s > 0.09 || s < -0.09 || x * e.x + y * e.y + z * e.z <= 0) continue;
    const u = (x * (e.py * e.z - e.pz * e.y) + y * (e.pz * e.x - e.px * e.z) + z * (e.px * e.y - e.py * e.x)) / e.size;
    if (u <= -0.97 || u >= 0.97) continue;
    wander(p, x, y, z, least, false);
    // (A scarp's wall climbs from its line on, not to both sides of it.)
    if (gorge) {
      const aside = s + 0.36 * W[0];
      const half = Math.max(least, 0.6 * e.own * (0.35 + 0.65 * (1 - u * u)));
      if (aside >= half || aside <= -half) continue;
    } else {
      const pieces = piecesOf(e);
      let on = false;
      for (let k = 0; k < pieces.length && !on; k += 4) { const v = (u - pieces[k]) / pieces[k + 1]; const aside = s + BENT * W[0] - pieces[k + 2] - 1.3 * least; on = v * v < 0.8 && aside < least && aside > -least; }
      if (!on) continue;
    }
    let cut = false;
    for (let m = n + 1; m < p.list.length && !cut; m += 1) {
      const h = p.list[m];
      if (h.what !== 'basin') continue;
      const [dx, dy, dz] = [x - h.x, y - h.y, z - h.z];
      cut = dx * dx + dy * dy + dz * dz < h.size * h.size;
    }
    if (!cut) return gorge ? 1 : 2;
  }
  return 0;
}
/** Half as long as this and longer (radians) a scarp is a line of its own from orbit: the few great ones, not the net of small. */
const LONG = 0.26;

/** The light's borders are torn as all others are: by how much more or less light a place counts as having (1: as much as it has), in patches fixed to the ground, from a hundredth of the ball down to four samples. Else light on a wide smooth thing changes along a ruled line. */
export function tornLight(p: Past, x: number, y: number, z: number, fp: number): number {
  let sum = 0;
  let a = 0.075;
  for (let f = 6; f * fp < 0.25; f *= 2.7, a *= 0.62) sum += a * snoise(p.lobes, x * f - 4.4, y * f + 7.1, z * f + 2.6);
  return 1 + sum;
}

/** Whether the great mountain's own shade falls on a place: `h` the height there, `sun` a unit vector, `tall` how many radii a height of one counts for the light (the ball counts its land steeper than it is). One hard edge. */
export function underMountain(p: Past, x: number, y: number, z: number, h: number, sun: ArrayLike<number>, tall: number): boolean {
  for (const e of p.list) {
    if (e.what !== 'mountain') continue;
    const up = x * sun[0] + y * sun[1] + z * sun[2];
    if (up <= 0.02) return false;
    const flat = Math.sqrt(Math.max(1e-9, 1 - up * up));
    const [tx, ty, tz] = [(sun[0] - up * x) / flat, (sun[1] - up * y) / flat, (sun[2] - up * z) / flat];
    const [dx, dy, dz] = [e.x - x, e.y - y, e.z - z];
    const far = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const longest = Math.min(1.2, (e.deep * tall * flat) / up);
    if (far > longest + e.size) return false;
    // (The way to the sun, a step at a time, against the cone's own height there.)
    for (let n = 1; n <= 24; n += 1) {
      const a = (longest * n) / 24;
      const [ax, ay, az] = [dx - a * tx, dy - a * ty, dz - a * tz];
      dome(e, Math.sqrt(ax * ax + ay * ay + az * az) / e.size, 0.01);
      if (B[2] > 0.5 && e.ground + B[0] > h + 0.02 + ((a * up) / flat + (a * a) / 2) / tall) return true;
    }
  }
  return false;
}

/** Whether a young hit's rays lie here: 0 none, 1 pale dust along a line from it, 2 the bright blanket round it. */
export function rayAt(p: Past, x: number, y: number, z: number): number {
  for (let n = p.rays.length - 1; n >= 0; n -= 1) {
    const e = p.rays[n];
    const c = x * e.x + y * e.y + z * e.z;
    if (c <= 0 && e.long < 1.4) continue;
    const dx = x - e.x;
    const dy = y - e.y;
    const dz = z - e.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d > e.long || d < 1e-9) continue;
    const tear = snoise(p.lobes, x * 19 + 3, y * 19, z * 19) + 0.6 * snoise(p.lobes, x * 47, y * 47 + 9, z * 47);
    // (The floor of a wide one is its own melt, no dust; and its bright blanket is no wider than some 0.05.)
    if (e.size > 0.06 && d < e.size * 0.78) return 0;
    if (d < e.size + Math.min(0.05, 0.02 + 0.5 * e.size) * (1 + 0.7 * tear)) return 2;
    // Which way it lies from the hit, along the ground there.
    let tx = x - c * e.x;
    let ty = y - c * e.y;
    let tz = z - c * e.z;
    const tl = Math.sqrt(tx * tx + ty * ty + tz * tz);
    tx /= tl; ty /= tl; tz /= tl;
    const [a, b] = across(e);
    const u = tx * a[0] + ty * a[1] + tz * a[2];
    const v = tx * b[0] + ty * b[1] + tz * b[2];
    const random = stream(hash32(p.seed, Math.floor(e.own * 1e9)));
    const lines = 9 + Math.floor(random() * 7);
    for (let k = 0; k < lines; k += 1) {
      const [gu, gv] = golden(k);
      const [ju, jv] = [gu + (random() - 0.5) * 0.7, gv + (random() - 0.5) * 0.7];
      const jl = Math.sqrt(ju * ju + jv * jv);
      const far = e.long * (0.3 + 0.7 * random());
      const wide = (0.012 + 0.24 * e.size) * (0.6 + 0.8 * random());
      const along = (u * ju + v * jv) / jl;
      if (along <= 0 || d > far) continue;
      const aside = Math.abs(u * jv - v * ju) / jl;
      // (Widest a third of the way out, then to a point; torn, and broken off here and there.)
      const f = d / far;
      const half = wide * (f < 0.3 ? 0.5 + f / 0.6 : (1 - f) / 0.7) * (1 + 0.55 * tear);
      if (aside * tl < half && tear > -1.1 + 0.9 * f) return 1;
    }
  }
  return 0;
}

/* ------------------------------------------------------------------ who pulls at it */

/** So near a sun of one mass is the sun's own pull great enough to hold a world's face, or to knead it where a neighbour keeps its way from being round. */
const NEAR_SUN = 3.6;
/** Earth's Moon has 0.0123 of its mass; one as heavy five of its world's own widths off kneads it wholly. */
const MOON_MASS = 0.0123;
type Pulled = { a: number; radius: number; moons: readonly { a: number; radius: number }[] };
/** How hard a system's nth planet is kneaded (0 to 1): by a great moon close by; by its sun, where a neighbour in step with it (two turns to one, or three to two: as Io with Europa) keeps its way from being round. */
export function tideOf(planets: readonly Pulled[], n: number, mass: number): number {
  const b = planets[n];
  let sum = 0;
  for (const m of b.moons) {
    const r = m.radius / b.radius;
    const d = (5 * b.radius) / m.a;
    sum += ((r * r * r) / MOON_MASS) * d * d * d;
  }
  for (const o of planets) {
    if (o === b) continue;
    const q = o.a > b.a ? o.a / b.a : b.a / o.a;
    const turns = q * Math.sqrt(q);
    if (Math.abs(turns - 2) > 0.09 && Math.abs(turns - 1.5) > 0.07) continue;
    const near = NEAR_SUN / b.a;
    const big = o.radius / 0.36;
    sum += mass * near * near * near * Math.min(1, big * big);
  }
  return Math.min(1, sum);
}
/** ...and a moon by its planet (Io, Europa): only one another moon is in step with, or its way has long gone round; six of the planet's radii off, as Io is, wholly. */
export function moonTideOf(planet: Pulled, n: number): number {
  const b = planet.moons[n];
  const near = (6 * planet.radius) / b.a;
  for (const o of planet.moons) {
    if (o === b) continue;
    const q = o.a > b.a ? o.a / b.a : b.a / o.a;
    const turns = q * Math.sqrt(q);
    if (Math.abs(turns - 2) < 0.09 || Math.abs(turns - 1.5) < 0.07) return Math.min(1, near * near * near);
  }
  return 0;
}
