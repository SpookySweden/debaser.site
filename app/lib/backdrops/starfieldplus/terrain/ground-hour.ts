/**
 * THE NEW GROUND, piece E (docs/lanes/new-ground/E.md; from PAPER FITS' bench, hour.cjs): THE HOUR. What any light makes of the ground's day inks: suns high and low, one or several and of unlike heat, the sky after they are gone,
 * a moon, the stars.
 *
 * Nothing of the evening is made up here. How a low sun reddens (`through`), how strong it is (`sunlightAt`), how strong its shadows (`shadowBy`), when the land goes over to the light that is left (`duskLand`, `duskSea`) and what
 * that light is (`darkFrame`'s sum) are SECOND SUNS' own (sunair.ts, nightlight.ts), called as they stand; the light's colour by its heat is sun-hue.ts.
 *
 * THE RULE BEHIND ALL OF IT: a shadow is as strong as the light it blocks.
 *
 * Numbers in, colours out, one ink at a time: nothing here knows how a ground is drawn. The sun's height goes in steps too small to be seen (`stepOf`), so a picture has few inks.
 */
import { MOST_SUNS, sunlightAt, through, type SunLight } from './sunair';
import { STARLIGHT, duskLand, duskSea, dullBy, shadowBy } from './nightlight';
import { bright, lightOfHeat, lin, setBright, un, type Three } from './sun-hue';

export type Rgb3 = readonly [number, number, number];
/** What the hour is made of, a picture: its suns (their heat, how bright, the way to each in the world's frame), how deep the air, the whole sky's light on level ground (red, green, blue, 0 to 255; null: it is day all over), and what lights the night. */
export type HourFrame = {
  suns: { heat: number; lit: number; x: number; y: number; z: number }[];
  depth: number;
  sky: Rgb3 | null;
  /** The strongest light of the night: its colour, how strong (0 to 1), the way to it in the world's frame, and how far it leads the next (0: neither has a side). */
  lamp: { ink: number; strength: number; x: number; y: number; z: number; lead: number } | null;
};

/** The steps of a sun's height: fine where the day goes, wider over it; the last is full day, D's own inks to the bit. */
const LOWEST = -0.16;
const FINE = 0.004;
const TURNS = 90;
const COARSE = 0.0125;
export const HOURS = 120;
/** From here up it is noon, as far as the ground is concerned. */
export const NOON = LOWEST + TURNS * FINE + (HOURS - TURNS) * COARSE;
export const stepOf = (mu: number): number => {
  if (mu <= LOWEST) return 0;
  const k = (mu - LOWEST) / FINE;
  if (k < TURNS) return (k + 0.5) | 0;
  const n = (TURNS + (k - TURNS) * (FINE / COARSE) + 0.5) | 0;
  return n > HOURS ? HOURS : n;
};
export const highOf = (step: number): number => (step >= HOURS ? NOON : step <= TURNS ? LOWEST + step * FINE : LOWEST + TURNS * FINE + (step - TURNS) * COARSE);
/** The reddening goes out evenly over these heights: over the second a day ink is as the ground has it, to the bit. */
const RED_FROM = 0.42;

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** A white light, against which a sun's strength by its height is measured. */
const WHITE = 0xfff8fcff;
/** All land's middle colour: what is dark by its own stuff differs less by the light that is left. */
const LIKE = [122, 124, 98];
/** So far the sun must have gone before a moon's sides begin to be seen, and here they are whole: over that the sky's own light, which has no side, is the stronger. */
export const SIDES_FROM = -0.06;
const SIDES_FULL = -0.13;
export const moonSides = (mu: number): number => smooth((SIDES_FROM - mu) / (SIDES_FROM - SIDES_FULL));
/** What of a moon the ground has: turned away or in its shadow, nearly so, level, nearly turned to it, facing it. */
export const MOON_ON = [0, 0.3, 0.6, 0.86, 1] as const;

type Sun = { strength: number; tint: Three; shadow: number; gone: number; goneSea: number };
const light3 = (c: number): Three => [lin(c & 255), lin((c >>> 8) & 255), lin((c >>> 16) & 255)];
const inkOf3 = (r: number, g: number, b: number): number => 0xff000000 | (Math.round(un(b)) << 16) | (Math.round(un(g)) << 8) | Math.round(un(r));

const EACH: { strength: number; tint: Three; shadow: number; gone: number; goneSea: number }[][] = Array.from({ length: MOST_SUNS }, () => []);
let of: HourFrame | null = null;
let made = '';
let mixed: Three = [1, 1, 1];
/** The light that is left, by how much of the moon a place has (`MOON_ON`, mixed: 21 steps), as numbers of colour (0 to 1), the eye's opening in it. */
const LEFTS = 20;
const LEFT = new Float64Array((LEFTS + 1) * 3);
const DULL = new Float64Array(LEFTS + 1);
/** The mean heat of several suns, by the light each gives: what lives has one ink under all of them. */
export const heatOfAll = (suns: readonly { heat: number; lit: number }[]): number => { let a = 0, b = 0; for (const s of suns) { a += s.heat * s.lit; b += s.lit; } return b > 0 ? a / b : 0.4; };

/** A picture's hour taken; whether anything of it is new. */
export function hourFrame(f: HourFrame): boolean {
  of = f;
  const suns = f.suns.map((s) => `${s.heat.toFixed(3)}:${s.lit.toFixed(3)}`).join() + f.depth.toFixed(3), now = `${suns};${f.sky?.map((v) => v.toFixed(1))};${f.lamp === null ? '' : `${f.lamp.ink}:${f.lamp.strength.toFixed(2)}`}`;
  if (now === made) return false;
  if (!made.startsWith(suns + ';')) {
    for (const e of EACH) e.length = 0;
    mixed = lightOfHeat(heatOfAll(f.suns));
  }
  made = now;
  if (f.sky === null) return true;
  const { sky, lamp } = f, strong = lamp === null ? 0 : Math.round(lamp.strength * 100) / 100;
  for (let n = 0; n <= LEFTS; n += 1) {
    const l = [0, 1, 2].map((i) => (sky[i] / 255) * 1.2 + STARLIGHT[i] + (lamp === null ? 0 : (((lamp.ink >>> (i * 8)) & 255) / 255) * strong * 0.9 * (n / LEFTS)));
    // THE EYE OPENS IN THE DARK, place by place: what has half a day's light is as it is, what has less is lifted; so a moon's shadows are strong and one still sees the ground in them. By a night without a moon a third more.
    const luma = 0.3 * l[0] + 0.59 * l[1] + 0.11 * l[2], none = 1 + 0.33 * (1 - smooth(strong / 0.12));
    const eye = Math.min(2, Math.max(1, (0.5 / Math.max(0.02, luma)) ** 0.55)) * (1 + (none - 1) * smooth((0.5 - luma) / 0.2));
    for (let i = 0; i < 3; i += 1) LEFT[n * 3 + i] = l[i] * eye;
    DULL[n] = dullBy((0.3 * l[0] + 0.59 * l[1] + 0.11 * l[2]) * eye) * 0.75;
  }
  return true;
}

const OUT = { ink: 0, strength: 0, red: 0 };
/** What sun `n` gives a place where it stands so high: how much of its light, the colour it lends a day's ink, how strong its shadows are, and how far the ground has gone over to the light that is left. */
export function sunAt(n: number, step: number): Sun {
  const row = EACH[n];
  if (row[step] !== undefined) return row[step];
  const f = of as HourFrame, { heat, lit } = f.suns[n], up = highOf(step), l = lightOfHeat(heat), m = Math.max(...l);
  const ink = inkOf3(l[0] / m, l[1] / m, l[2] / m) >>> 0;
  sunlightAt({ x: 0, y: 0, z: 0, ink, lit: 1, red: 0, depth: f.depth, plain: false } satisfies SunLight, up, OUT);
  // (A day ink is as the ground has it at noon, one air overhead already: so the light is reddened by the air there is more than that.)
  const more = Math.max(0, 1 / (Math.max(0, up) + 0.025) - 1), c = light3(through(ink, more, f.depth)), own = light3(ink);
  const hue = [c[0] / own[0], c[1] / own[1], c[2] / own[2]] as const;
  // (`through` keeps the strongest of the three whole, so a blue sun's light would stay twice as strong as a yellow one's: every sun gives what one like ours gives at that height.)
  const w0 = light3(WHITE), w1 = light3(through(WHITE, more, f.depth)), much = bright([w1[0] / w0[0], w1[1] / w0[1], w1[2] / w0[2]]) / bright(hue), high = 0.6 + 0.4 * smooth(up / 0.42);
  const noon = smooth((up - RED_FROM) / (NOON - RED_FROM));
  const tint = hue.map((v, i) => { const t = v * much * (l[i] / mixed[i]) * high; return t + (l[i] / mixed[i] - t) * noon; }) as unknown as Three;
  return (row[step] = { strength: OUT.strength * lit, tint, shadow: shadowBy(up), gone: duskLand(up), goneSea: duskSea(up) });
}

const N3 = new Float64Array(3);
/** A day ink (level ground's) in the light that is left, `moon` (0 to 1) of the night's light on it: into N3 (0 to 255). */
function inDark(ink: number, moon: number): void {
  const n = (Math.min(1, Math.max(0, moon)) * LEFTS + 0.5) | 0, c = light3(ink);
  for (let i = 0; i < 3; i += 1) { const v = un(c[i] / mixed[i]); N3[i] = v + (LIKE[i] - v) * 0.22; }
  const grey = 0.3 * N3[0] + 0.59 * N3[1] + 0.11 * N3[2], dull = DULL[n];
  for (let i = 0; i < 3; i += 1) N3[i] = Math.min(255, Math.max(0, (N3[i] + (grey - N3[i]) * dull) * LEFT[n * 3 + i]));
}
const packed = (r: number, g: number, b: number): number => 0xff000000 | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r);

/**
 * A place's ink. `level`: its day ink on level ground; `lit`: that ink as each sun's side and shadow make it, one a sun; `steps`: how high each stands there (`stepOf`); `moon`: how much of the night's light it has.
 * (Water goes over as the sea does, `sea`, and is in the dark what `mirrored` says.)
 */
export function hourInk(level: number, lit: ArrayLike<number>, steps: ArrayLike<number>, moon: number): number {
  const gone = byDay(level, lit, steps, false);
  if (gone <= 0) return packed(D3[0], D3[1], D3[2]);
  inDark(level, moon);
  return packed(D3[0] + (N3[0] - D3[0]) * gone, D3[1] + (N3[1] - D3[1]) * gone, D3[2] + (N3[2] - D3[2]) * gone);
}
/** What its suns make of it, into D3 (0 to 255); how far it has gone over to the light that is left (0: not at all). */
export const D3 = new Float64Array(3);
export function byDay(level: number, lit: ArrayLike<number>, steps: ArrayLike<number>, sea: boolean): number {
  const suns = (of as HourFrame).suns.length;
  let sum = 0, gone = 1, r = 0, g = 0, b = 0;
  for (let n = 0; n < suns; n += 1) sum += sunAt(n, steps[n]).strength;
  const e = light3(level);
  for (let n = 0; n < suns; n += 1) {
    const s = sunAt(n, steps[n]);
    if (s.strength <= 0) continue;
    const q = s.strength / sum, c = light3(lit[n]);
    r += q * (e[0] + (c[0] - e[0]) * s.shadow) * s.tint[0];
    g += q * (e[1] + (c[1] - e[1]) * s.shadow) * s.tint[1];
    b += q * (e[2] + (c[2] - e[2]) * s.shadow) * s.tint[2];
    gone *= 1 - q * (1 - (sea ? s.goneSea : s.gone)) * Math.min(1, sum * 1.4);
  }
  D3[0] = un(r); D3[1] = un(g); D3[2] = un(b);
  return gone <= 0.004 || of?.sky == null ? 0 : gone;
}

/** THE RIVER HOLDS THE LAST LIGHT: in the dark water is never under so many times open grass. */
const HOLDS = 1.55;
const SILVER: Three = [lin(168), lin(192), lin(240)];
let grassOf = 0;
let floorAt = 0;
let floorMade = '';
/** How light water must be in this dark, `grass` open grass's day ink. */
function floorOf(grass: number): number {
  if (grassOf === grass && floorMade === made) return floorAt;
  grassOf = grass;
  floorMade = made;
  inDark(grass, of?.lamp == null ? 0 : 0.6);
  return (floorAt = (bright([lin(N3[0]), lin(N3[1]), lin(N3[2])]) + 0.05) * HOLDS - 0.05);
}
/** Water in the dark: the very sky that is drawn where the look goes on from it (`mirror`, a colour), half of it seen from above, nearly all of it seen flat (`slant`: 1 from straight above, 0 flat). Into `out` (0 to 255). */
export function mirrored(level: number, mirror: number, slant: number, grass: number, out: Float64Array): void {
  const least = floorOf(grass), lamp = (of as HourFrame).lamp;
  if (WAS.level !== level || WAS.made !== made) {
    inDark(level, lamp === null ? 0 : 0.6);
    const s = setBright(SILVER, least);
    WAS.level = level; WAS.made = made;
    for (let i = 0; i < 3; i += 1) { WAS.own[i] = N3[i]; WAS.silver[i] = s[i]; }
  }
  const own = WAS.own, shows = 0.5 + 0.45 * (1 - slant) * (1 - slant), k = 1 - shows, m = 0.92 * shows;
  const r = own[0] * k + (mirror & 255) * m, g = own[1] * k + ((mirror >>> 8) & 255) * m, b = own[2] * k + ((mirror >>> 16) & 255) * m, R = lin(r), G = lin(g), B = lin(b);
  if (0.2126 * R + 0.7152 * G + 0.0722 * B >= least) { out[0] = r; out[1] = g; out[2] = b; return; }
  const c = setBright([R + 0.004, G + 0.004, B + 0.004], least), s = lamp === null ? 0 : 0.6 * Math.min(1, lamp.strength), S = WAS.silver;
  out[0] = un(c[0] + (S[0] - c[0]) * s);
  out[1] = un(c[1] + (S[1] - c[1]) * s);
  out[2] = un(c[2] + (S[2] - c[2]) * s);
}
/** The last water asked for in this dark: its own colour, and the moon's silver as light as it must be. */
const WAS = { level: 0, made: '', own: [0, 0, 0], silver: [0, 0, 0] };
/** The light on level ground in this dark, as the eye has it (0 to 1): for the checks. */
export const leftOf = (moon: number): Three => { const n = Math.round(moon * LEFTS) * 3; return [LEFT[n], LEFT[n + 1], LEFT[n + 2]]; };
