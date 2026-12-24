/**
 * THE NEW GROUND, piece D (docs/lanes/new-ground/FITS.md, parts 2 and 8; from PAPER FITS' bench): THE INKS, one to each thing that can lie on the ground, the same meaning on every world.
 *
 * - WHAT LIVES HAS THE COLOUR ITS SUN GIVES IT: green under a sun like ours, olive and bronze under an orange one, nearly black with a breath of wine and violet under a red one, pale yellow-green under a hot one.
 * - Woods lie a clear step under grass, needle wood a step under broadleaf.
 * - FRESH WATER LAST: always blue, at least 1.6 times lighter or darker than all that lives, then as far from bare scrub as it can be.
 * - What is not alive steps out of the way: rock paler under a red sun, scrub darker under a hot one.
 * Made once for a world, never within a picture. Lightness is a part of the meaning: it reads without colour too.
 */
import { pixel } from '../../engine';
import { BIOME, BIOMES } from './biome';
import type { World } from './planet';

type Rgb = readonly [number, number, number];
const lin = (v: number): number => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
const un = (v: number): number => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
/** How light an ink is (0 to 1), and how many times lighter one is than another (1: the same). */
export const lightOf = (c: Rgb): number => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const times = (a: number, b: number): number => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
export const contrast = (a: Rgb, b: Rgb): number => times(lightOf(a), lightOf(b));
/** An ink's hue at a given lightness (what a channel can't give goes toward white). */
export function at(c: Rgb, light: number): Rgb {
  const [r, g, b] = [lin(c[0]), lin(c[1]), lin(c[2])], is = 0.2126 * r + 0.7152 * g + 0.0722 * b, k = light / Math.max(1e-6, is), top = Math.max(r, g, b) * k;
  if (top <= 1) return [un(r * k), un(g * k), un(b * k)];
  const now = (is * k) / top, t = Math.min(1, Math.max(0, (light - now) / Math.max(1e-6, 1 - now)));
  const up = (v: number): number => un((v * k) / top + (1 - (v * k) / top) * t);
  return [up(r), up(g), up(b)];
}
const between = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((n) => un(lin(a[n]) + (lin(b[n]) - lin(a[n])) * t)) as unknown as Rgb;

/** What doesn't live (FITS.md's table), under every sun. */
const DEEP: Rgb = [22, 42, 92], SEA: Rgb = [34, 70, 136], SHALLOWS: Rgb = [112, 174, 208], FRESH: Rgb = [58, 118, 178];
const ROCK: Rgb = [86, 82, 92], CRUST: Rgb = [196, 176, 116], ICE: Rgb = [140, 180, 214], SAND: Rgb = [226, 203, 157], SNOW: Rgb = [206, 214, 230], SALT: Rgb = [242, 230, 222], SOIL: Rgb = [146, 98, 72];
const BASALT: Rgb = [62, 58, 68], ASH: Rgb = [112, 108, 114], LAVA: Rgb = [255, 128, 48];
type Living = { grass: Rgb; broad: Rgb; needle: Rgb; moss: Rgb; marsh: Rgb; straw: Rgb };
/** By the sun's heat (0 the reddest, 1 the bluest): how light grass is, and the hue of each; how light the others are comes from the ladder. */
const SUNS: readonly { heat: number; light: number; hue: Living }[] = [
  { heat: 0.05, light: 0.054, hue: { grass: [96, 57, 67], broad: [75, 38, 54], needle: [53, 40, 74], moss: [92, 80, 90], marsh: [74, 50, 46], straw: [102, 74, 62] } },
  { heat: 0.12, light: 0.215, hue: { grass: [146, 130, 40], broad: [100, 82, 30], needle: [66, 64, 40], moss: [142, 132, 86], marsh: [112, 92, 26], straw: [176, 134, 62] } },
  { heat: 0.2, light: 0.27, hue: { grass: [134, 146, 54], broad: [88, 98, 42], needle: [50, 70, 52], moss: [142, 138, 100], marsh: [104, 100, 38], straw: [176, 152, 74] } },
  { heat: 0.3, light: 0.285, hue: { grass: [112, 158, 66], broad: [50, 110, 52], needle: [28, 70, 68], moss: [140, 142, 112], marsh: [100, 108, 42], straw: [172, 158, 80] } },
  { heat: 0.5, light: 0.285, hue: { grass: [112, 158, 66], broad: [50, 110, 52], needle: [28, 70, 68], moss: [140, 142, 112], marsh: [100, 108, 42], straw: [172, 158, 80] } },
  { heat: 0.75, light: 0.44, hue: { grass: [178, 192, 82], broad: [104, 132, 48], needle: [54, 96, 70], moss: [174, 172, 124], marsh: [140, 134, 46], straw: [206, 186, 100] } },
  { heat: 1, light: 0.5, hue: { grass: [204, 200, 88], broad: [130, 142, 52], needle: [70, 104, 78], moss: [188, 182, 134], marsh: [156, 142, 50], straw: [214, 190, 104] } },
];
export type Table = Living & { fresh: Rgb; rock: Rgb; crust: Rgb };
/** Every ink that turns with the sun, under one of such heat. */
export function under(heat: number): Table {
  const h = Math.min(1, Math.max(SUNS[0].heat, heat));
  let n = 1;
  while (n < SUNS.length - 1 && h > SUNS[n].heat) n += 1;
  const A = SUNS[n - 1], B = SUNS[n], t = (h - A.heat) / (B.heat - A.heat), y = A.light + (B.light - A.light) * t;
  const hue = (k: keyof Living): Rgb => between(A.hue[k], B.hue[k], t);
  // (Grass stands 1.66 twice over above the woods, so that water has room between them.)
  const woods = Math.max(0.02, (y + 0.05) / (1.66 * 1.66) - 0.05), needle = Math.max(0.004, (woods + 0.05) / 1.5 - 0.05);
  const live: Living = { grass: at(hue('grass'), y), broad: at(hue('broad'), woods), needle: at(hue('needle'), needle), moss: at(hue('moss'), y), marsh: at(hue('marsh'), woods), straw: at(hue('straw'), Math.max(y, Math.min(0.46, (y + 0.05) * 1.1 - 0.05))) };
  const all = Object.values(live).map(lightOf);
  const crust = y > 0.3 ? at(CRUST, Math.min(lightOf(CRUST), (y + 0.05) / 1.5 - 0.05)) : CRUST;
  const rock = h < 0.3 && y < 0.16 && times(lightOf(ROCK), y) < 1.6 ? at(ROCK, (y + 0.05) * 1.6 - 0.05) : h < 0.3 && times(lightOf(ROCK), y) < 1.6 ? at(ROCK, (y + 0.05) / 1.6 - 0.05) : ROCK;
  let best = 0.17, top = 0;
  for (let w = 0.06; w <= 0.36; w += 0.0025) {
    const least = Math.min(...all.map((l) => times(w, l))), mark = least < 1.605 ? least - 9 : Math.min(least, times(w, lightOf(CRUST)));
    if (top === 0 || mark > top) { top = mark; best = w; }
  }
  return { ...live, fresh: at(FRESH, best), rock, crust };
}
/** What is of the world's own stone: its hue may lean so far to the colour the world has (`own`), its lightness never. */
const STONE: readonly number[] = [BIOME.SAND, BIOME.HOT_DESERT, BIOME.DUNES, BIOME.ROCK, BIOME.BASALT, BIOME.ASH, BIOME.RUST, BIOME.REGOLITH, BIOME.MARE, BIOME.METAL];
const LEANS = 0.22;
const kept = new WeakMap<World, { of: Uint32Array; inks: Uint32Array }>();
/** Where in them fresh water's stands. */
export const FRESH_AT = BIOMES * 2;
/** A world's inks, one to each kind of ground (biome.ts), as the net draws them on level ground in plain light. */
export function inksOf(w: World, own: Uint32Array, tones: number): Uint32Array {
  const was = kept.get(w);
  if (was !== undefined && was.of === own) return was.inks;
  const T = under(w.sunHeat ?? 0.4);
  const say: Record<number, Rgb> = {
    [BIOME.DEEP]: DEEP, [BIOME.SEA]: SEA, [BIOME.SHELF]: SHALLOWS, [BIOME.SEA_ICE]: at(ICE, 0.36), [BIOME.SAND]: SAND, [BIOME.GRASS]: T.grass, [BIOME.SAVANNA]: T.straw, [BIOME.HOT_DESERT]: SAND, [BIOME.COLD_DESERT]: T.crust, [BIOME.FOREST]: T.broad,
    [BIOME.BOREAL]: T.needle, [BIOME.JUNGLE]: at(T.broad, lightOf(T.broad) * 0.8), [BIOME.WETLAND]: T.marsh, [BIOME.TUNDRA]: T.moss, [BIOME.ICE]: ICE, [BIOME.SNOW]: SNOW, [BIOME.ROCK]: T.rock, [BIOME.BASALT]: BASALT, [BIOME.LAVA]: LAVA,
    [BIOME.ASH]: ASH, [BIOME.METAL]: [150, 156, 170], [BIOME.MIRROR]: [186, 200, 214], [BIOME.RUST]: SOIL, [BIOME.REGOLITH]: [168, 162, 158], [BIOME.MARE]: BASALT, [BIOME.DUNES]: SAND, [BIOME.SALT]: SALT,
  };
  for (const b of STONE) { const c = own[(b + BIOMES) * tones + 2], ink = say[b]; say[b] = at(between(ink, [c & 255, (c >>> 8) & 255, (c >>> 16) & 255], LEANS), lightOf(ink)); }
  const out = new Uint32Array(BIOMES * 2 + 1);
  for (let b = 0; b < BIOMES; b += 1) out[b] = out[b + BIOMES] = pixel(...(say[b] as [number, number, number]));
  out[FRESH_AT] = pixel(...(T.fresh as [number, number, number]));
  kept.set(w, { of: own, inks: out });
  return out;
}
