/**
 * ONE INK (docs/lanes/one-ink-one-air/BRIEF.md, part 1): a kind of ground seen from afar is the mean of itself seen near. One table for both drawers: every matter of the ground close by, every kind of the map, under every
 * heat of sun, and the shares that tie them. Nothing on the site reads it yet.
 *
 *  - THE SHARES are measured on the bench (Temp/one-ink/shares.cjs): what the ground's page lays where the map says one kind. Those not measured say so.
 *  - WHICH GIVES WAY is told by `way`: 0 the ground's mean goes to the map's ink, 1 the map's ink goes to the ground's mean, 0.5 half way.
 *  - Near by all keeps its variety: what lives in a meadow moves by ONE factor, so grass, straw and heath keep their steps between them.
 *  - NEVER LOST: fresh water is chosen last, 1.6 times lighter or darker than all that lives; what of the near ground would come too close to it steps aside.
 *  - THE LIGHT is one too (`lightOn`): a slope toward the sun, away from it and in shadow stands to flat ground alike in both.
 * An ink here is what one sees on level ground at that sun's noon, 0 to 255 for red, green and blue (not rounded).
 */
import { at, contrast, lightOf, litBy } from './ground-inks';
import { inLight } from './sun-hue';

export type Ink = readonly [number, number, number];
/** What lies on the ground close by, in the valley's own order; then its water, and the two woods' leaves. */
export const MATTERS = ['ROCK', 'GRAVEL', 'SCREE', 'SAND', 'SOIL', 'GRASS', 'DRY', 'HEATH', 'SEDGE', 'REED', 'SNOW', 'MOSS', 'WATER', 'LEAF', 'NEEDLES'] as const;
export const KINDS = ['GRASS', 'STRAW', 'MOSS', 'MARSH', 'BROAD', 'NEEDLE', 'CRUST', 'SOIL', 'ROCK', 'SAND', 'SNOW', 'ICE', 'SALT', 'FRESH', 'SHALLOWS', 'SEA', 'DEEP'] as const;
export type Matter = (typeof MATTERS)[number];
export type Kind = (typeof KINDS)[number];

/** The ground's own inks under a sun like ours, as its page has them; `like`: whose turn with the sun's heat each follows; none: not alive, it is its own colour in that sun's light. `seen`: how dark it is as a whole against its ink (what stands on it shades it; wet ground): measured. */
const GROUND: Record<Matter, { ink: Ink; like?: 'grass' | 'straw' | 'moss' | 'marsh' | 'broad' | 'needle'; seen: number | Ink }> = {
  ROCK: { ink: [112, 108, 116], seen: 1 }, GRAVEL: { ink: [150, 147, 138], seen: 0.88 }, SCREE: { ink: [128, 122, 126], seen: 0.84 }, SAND: { ink: [200, 180, 140], seen: 1 }, SOIL: { ink: [116, 95, 76], seen: 0.97 },
  GRASS: { ink: [106, 150, 62], like: 'grass', seen: [0.875, 0.838, 0.809] }, DRY: { ink: [172, 158, 84], like: 'straw', seen: 0.94 }, HEATH: { ink: [132, 124, 72], like: 'straw', seen: 0.84 },
  SEDGE: { ink: [96, 128, 52], like: 'marsh', seen: [0.716, 0.733, 0.738] }, REED: { ink: [122, 128, 62], like: 'marsh', seen: 0.692 }, SNOW: { ink: [214, 220, 234], seen: 1 }, MOSS: { ink: [120, 136, 70], like: 'moss', seen: 1 },
  WATER: { ink: [20, 58, 74], seen: 1 }, LEAF: { ink: [37, 86, 39], like: 'broad', seen: 1 }, NEEDLES: { ink: [20, 55, 53], like: 'needle', seen: 1 },
};
/** Of what a kind is made. `measured`: on the bench. The others are what the kind means, until the bench has land of it. */
export const SHARES: Record<Kind, { of: Partial<Record<Matter, number>>; measured: boolean }> = {
  GRASS: { of: { GRASS: 0.68, DRY: 0.18, SEDGE: 0.128, REED: 0.011, HEATH: 0.001 }, measured: true },
  MARSH: { of: { SEDGE: 0.7, REED: 0.3 }, measured: false },
  STRAW: { of: { DRY: 1 }, measured: false }, MOSS: { of: { MOSS: 1 }, measured: false }, CRUST: { of: { DRY: 0.4, HEATH: 0.3, SAND: 0.3 }, measured: false }, BROAD: { of: { LEAF: 1 }, measured: false }, NEEDLE: { of: { NEEDLES: 1 }, measured: false },
  SOIL: { of: { SOIL: 1 }, measured: false }, ROCK: { of: { ROCK: 0.5, SCREE: 0.5 }, measured: false }, SAND: { of: { SAND: 1 }, measured: false }, SNOW: { of: { SNOW: 1 }, measured: false },
  ICE: { of: {}, measured: false }, SALT: { of: {}, measured: false }, FRESH: { of: { WATER: 1 }, measured: true }, SHALLOWS: { of: {}, measured: false }, SEA: { of: {}, measured: false }, DEEP: { of: {}, measured: false },
};
/** What moves together: the open meadow's plants, and the wet ones that stand on the woods' rung. */
const OPEN = ['GRASS', 'DRY', 'HEATH', 'MOSS'] as const, WET = ['SEDGE', 'REED'] as const;
export const ALIVE: readonly Kind[] = ['GRASS', 'STRAW', 'MOSS', 'MARSH', 'BROAD', 'NEEDLE'];
export const ALIVE_NEAR: readonly Matter[] = ['GRASS', 'DRY', 'HEATH', 'SEDGE', 'REED', 'MOSS', 'LEAF', 'NEEDLES'];
/** How far water stands from all that lives, and woods from the meadow. */
export const APART = 1.6;
const ROOM = 1.63;

export type Inks = { heat: number; way: number; /** The map's. */ kinds: Record<Kind, Ink>; /** The near ground's, before what stands on it shades it (`SEEN` times it is what one sees of it as a whole). */ matters: Record<Matter, Ink> };
const three = (f: (c: number) => number): Ink => [f(0), f(1), f(2)];
const mid = (a: Ink, b: Ink, t: number): Ink => three((c) => a[c] + (b[c] - a[c]) * t);
const by = (v: number | Ink, c: number): number => (typeof v === 'number' ? v : v[c]);
/** How dark a matter is as a whole against its ink. */
export const SEEN = (m: Matter): Ink => three((c) => by(GROUND[m].seen, c));
export const asSeen = (m: Matter, ink: Ink): Ink => three((c) => ink[c] * by(GROUND[m].seen, c));
const unseen = (m: Matter, ink: Ink): Ink => three((c) => Math.min(255, ink[c] / by(GROUND[m].seen, c)));
const lin = (v: number): number => { const x = Math.min(255, Math.max(0, v)) / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
const un = (v: number): number => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055);
/** An ink made `k` times lighter as an eye counts it, its hue kept. */
const times = (c: Ink, k: number): Ink => { const y = lightOf(c); return at(c, Math.min(0.9, Math.max(0.003, (y + 0.05) * k - 0.05))); };

/** The ground's own inks under a sun of that heat, not yet brought to the map's. */
function groundUnder(heat: number): Record<Matter, Ink> {
  const now = litBy(heat), ours = litBy(0.4), out = {} as Record<Matter, Ink>;
  for (const m of MATTERS) {
    const g = GROUND[m];
    if (g.like !== undefined) { const a = now[g.like], b = ours[g.like]; out[m] = three((c) => un((lin(g.ink[c]) * lin(a[c])) / Math.max(1e-4, lin(b[c])))); } else { const [r, h, b] = g.ink, v = inLight((0xff000000 | (b << 16) | (h << 8) | r) >>> 0, heat); out[m] = [v & 255, (v >>> 8) & 255, (v >>> 16) & 255]; }
  }
  return out;
}
/** What a kind is, as the mean of its matters (0 to 255 numbers, as a picture made smaller means them). */
export function meanOf(kind: Kind, matters: Record<Matter, Ink>): Ink {
  const s = Object.entries(SHARES[kind].of) as [Matter, number][], all = s.reduce((n, [, v]) => n + v, 0);
  return three((c) => s.reduce((n, [m, v]) => n + v * asSeen(m, matters[m])[c], 0) / all);
}

/**
 * A MEADOW ISN'T ALIKE EVERYWHERE: straw on its dry, sunny sides, sedge in its hollows. What of it grows at each wetness (0 dry to 1 wet, 21 even steps), measured on the bench. A map fine enough to tell a slope from a hollow
 * reads these; the mean of them over a whole land is SHARES.GRASS, so from farther off a meadow is one ink again.
 */
export const GROWN: readonly Matter[] = ['GRASS', 'DRY', 'HEATH', 'SEDGE', 'REED', 'SOIL'];
/** ...the ink of such a mixture: six shares from `at` on, in GROWN's order. */
export function meadowOf(t: Inks, shares: ArrayLike<number>, at0: number, out: Float64Array | number[]): Float64Array | number[] {
  out[0] = out[1] = out[2] = 0;
  for (let n = 0; n < 6; n += 1) { const s = shares[at0 + n], m = t.matters[GROWN[n]], k = GROUND[GROWN[n]].seen; for (let c = 0; c < 3; c += 1) out[c] += s * m[c] * by(k, c); }
  return out;
}

const kept = new Map<string, Inks>();
/** THE TABLE, under a sun of `heat` (0 to 1); made once for a world. */
export function inksFor(heat: number, way = WAY): Inks {
  const key = `${heat}:${way}`, was = kept.get(key);
  if (was !== undefined) return was;
  const L = litBy(heat), matters = groundUnder(heat);
  const map: Record<Kind, Ink> = { GRASS: L.grass, STRAW: L.straw, MOSS: L.moss, MARSH: L.marsh, BROAD: L.broad, NEEDLE: L.needle, CRUST: L.crust, SOIL: L.soil, ROCK: L.rock, SAND: L.sand, SNOW: L.snow, ICE: L.ice, SALT: L.salt, FRESH: L.fresh, SHALLOWS: L.shallows, SEA: L.sea, DEEP: L.deep };
  const kinds = { ...map };
  // WHAT ISN'T ALIVE, and the woods: one matter or two each, so the two inks simply meet.
  for (const k of ['SOIL', 'ROCK', 'SAND', 'SNOW'] as const) { const own = meanOf(k, matters), to = (kinds[k] = mid(map[k], own, way)); for (const m of Object.keys(SHARES[k].of) as Matter[]) matters[m] = three((c) => Math.min(255, (matters[m][c] * to[c]) / Math.max(1, own[c]))); }
  // THE MEADOW: where its middle is to lie. The map's other living inks go up or down with it by the same step, so the ladder stays: woods a clear step under grass.
  kinds.GRASS = mid(map.GRASS, meanOf('GRASS', matters), way);
  const ladder = (lightOf(kinds.GRASS) + 0.05) / (lightOf(map.GRASS) + 0.05);
  if (way > 0) for (const k of ['STRAW', 'MOSS', 'MARSH', 'BROAD', 'NEEDLE'] as const) kinds[k] = times(map[k], ladder);
  matters.LEAF = kinds.BROAD; matters.NEEDLES = kinds.NEEDLE; matters.MOSS = kinds.MOSS;
  // WATER LAST, by all that lives on the map; the darkest that stands clear, as `litBy` has it.
  const live = ALIVE.map((k) => lightOf(kinds[k])), clear = (w: number): number => Math.min(...live.map((l) => (Math.max(w, l) + 0.05) / (Math.min(w, l) + 0.05)));
  let best = 0.022;
  for (let w = 0.022; w <= 0.5; w += 0.0005) { if (clear(w) > clear(best)) best = w; if (clear(w) >= ROOM) { best = w; break; } }
  kinds.FRESH = matters.WATER = at(map.FRESH, best);
  // THE NEAR GROUND: sedge and reed go to the marsh's lightness; the meadow's own plants move by one factor, till the mean is the map's. Then what stands too near the water steps aside, to the side it is on, and the rest makes up for it.
  const aside = (m: Matter, wet: boolean): void => { const s = asSeen(m, matters[m]), y = lightOf(s); const over = (best + 0.05) * ROOM - 0.05, under = (best + 0.05) / ROOM - 0.05; if (y >= over || y <= under) return; matters[m] = unseen(m, at(s, under > 0.004 && (wet || y < best * 0.8) ? under - 0.0005 : over + 0.0005)); };
  // (By lightness alone: by each colour the reeds came out brown.)
  { const k = (lightOf(kinds.MARSH) + 0.05) / (lightOf(meanOf('MARSH', matters)) + 0.05); for (const m of WET) { matters[m] = unseen(m, times(asSeen(m, matters[m]), k)); aside(m, true); } }
  for (let n = 0; n < 24; n += 1) {
    const own = meanOf('GRASS', matters), open = three((c) => OPEN.reduce((s, m) => s + (SHARES.GRASS.of[m] ?? 0) * asSeen(m, matters[m])[c], 0));
    const g = three((c) => Math.max(0.2, 1 + (kinds.GRASS[c] - own[c]) / Math.max(1, open[c])));
    for (const m of ['GRASS', 'DRY', 'HEATH'] as const) { matters[m] = three((c) => Math.min(255, matters[m][c] * g[c])); aside(m, false); }
  }
  const out: Inks = { heat, way, kinds, matters };
  if (kept.size > 400) kept.clear();
  kept.set(key, out);
  return out;
}
/** Which of the two gives way, until the owner's eye has chosen: half way. */
export const WAY = 0.5;
/** How far fresh water stands from the nearest of all that lives, on the map and close by (1.6 at least, or it is lost). */
export const waterClear = (t: Inks): number => Math.min(...ALIVE.map((k) => contrast(t.kinds.FRESH as never, t.kinds[k] as never)), ...ALIVE_NEAR.map((m) => contrast(t.matters.WATER as never, asSeen(m, t.matters[m]) as never)));
/** How far the woods lie under the meadow, as an eye counts it. */
export const woodsUnder = (t: Inks): number => (lightOf(t.kinds.GRASS) + 0.05) / (lightOf(t.kinds.BROAD) + 0.05);

/** A light over the ground: how strong the sun is and the sky, and their inks (0 to 1), as the site's own evening gives them. */
export type GroundLight = { sun: number; sky: number; sunInk: Ink; skyInk: Ink };
/** How much of the two lights a slope has: `facing` its cosine to the sun (0 where a shadow lies), `up` how level it is (1 flat). */
export const sunOn = (facing: number): number => Math.min(1.25, Math.max(0, facing) * 1.22);
export const skyOn = (up: number): number => 0.55 + 0.45 * up;
/** What an ink is multiplied by there, against level ground at the same sun's noon (`noon`, whose sun stands as high as `NOON_UP`): so an ink is itself at noon, on the map and close by. */
export const NOON_UP = 0.5591929; // (The sine of 34 degrees.)
export function lightOn(now: GroundLight, noon: GroundLight, sky: number, sun: number, out: Float64Array | number[]): void {
  const flat = sunOn(NOON_UP);
  for (let c = 0; c < 3; c += 1) out[c] = (now.sky * now.skyInk[c] * sky + now.sun * now.sunInk[c] * sun) / (noon.sky * noon.skyInk[c] + noon.sun * noon.sunInk[c] * flat);
}
