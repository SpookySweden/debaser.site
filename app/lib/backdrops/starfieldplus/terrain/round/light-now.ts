/**
 * THE LIGHT AT EVERY HOUR (docs/lanes/land-for-all/BRIEF.md): what light there is over a place of the land, as numbers for the card (`Look`), by day, at dusk and by night, under one sun or two. The day's own sums are those the
 * land was judged by, word for word; new is what is under the horizon and beside the first sun.
 *
 *  - THE SKY AND THE SUN'S COLOUR are worked out anew ten times a second where the sun has moved, and glide between; the sun's own way is each picture's. (Not each picture: the site's sky keeps what it has laid by the suns' colours,
 *    `sunair.ts`, and whoever asks for them in another frame throws that away.)
 *  - NIGHT: the starlight every ground of the site has (`nightlight.ts`), and what hangs in that sky, each light where it is: moons by their phase, great worlds, a galaxy's heart (`GlobeView.nightLights`). The strongest that is up gives
 *    the slopes a side; two that are nearly as bright give none until one leads. Where nothing hangs there the sky is a hair lighter over where the sun went down, and that shows the hills.
 *    (Not `skycover.ts`' mean of the picture: it counts the cells one looks at, and the ground would grow darker as one turns one's head from the moon.)
 *  - EVENING (and the hour after sunrise): the eye opens as the light grows less, so what faces a low sun stays bright, in its gold; what it doesn't reach has the light of the sky overhead, which is blue, and not the red that lies along the horizon. From
 *    twenty degrees down, by the sun's height alone; from there to night the light falls evenly, the slopes toward where the sun went down the last to lose it.
 *  - TWO SUNS: the greater throws the shade, the other only gives light. The greater is the brighter there, whichever stands higher, so that they never change places in the middle of a day.
 */
import { mix, pixel, type Palette } from '../../../engine';
import { AIR_BINS, AIR_LOW, airBin, makeAir, type Air } from '../atmosphere';
import { leads, upBy, type NightLight } from '../nightlight';
import type { GroundLight } from '../one-ink';
import { inLight, whiteUnder } from '../sun-hue';
import { HERE, STEPS, airFrame, glowAt, glows, lit as litSky, sunlightAt, type SunLight } from '../sunair';
import { eyeOf, type SecondSun } from '../two';
import { lookOf } from './look';
import { type Ball, type Eclipse, faceLeft, leftAt, standingIn } from '../eclipse';
import type { Look } from './round';
import { RADIUS, dot, type Three } from './squares';

/** What else there is of light, for the card: the night sky's on level ground; the strongest light of the night; the lesser sun (`twoLit`: how bright a day it makes, 0 none); the air at night; how many times the far air is lighter than its place on the ball says. */
export type Night = { sky: Three; lampWay: Three; lamp: Three; twoWay: Three; two: Three; twoLit: number; air: Three; haze: number; /** How much of the sky's light comes from where the sun glows: a third in the evening, none where the sky is even. */ side: number; /** What hangs in that sky and is up, for the water: the way to it, its light (its ink times how strong it is), how wide it shows (radians). */ moons: readonly { way: Three; light: Three; wide: number }[] };
/** The suns and the night's lights over a world, in the land's own frame. `sun`: the greater; `heat`: its own, where it is known. */
export type Lights = { sun: Three; heat: number | null; two: { way: Three; ink: number; lit: number } | null; nights: readonly { way: Three; ink: number; strength: number; /** A galaxy's heart: broad and soft. */ heart?: boolean }[]; /** A TRUE ECLIPSE (`../eclipse.ts`): what stands before its suns now; none: nothing does. `near`: how much of it is this place's light: all of it under 300 km, none from 1,500 km up, where one sees a ball and a shadow is a spot on it. */ eclipse?: { suns: Eclipse; near: number } };

const DEPTH = 0.85, clamp = (v: number): number => Math.min(1, Math.max(0, v)), lerp = (a: number, b: number, t: number): number => a + (b - a) * t, parts = (c: number): Three => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
const smooth = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lum = (c: number): number => { const [r, g, b] = parts(c); return 0.3 * r + 0.59 * g + 0.11 * b; };
const asBright = (c: number, like: number): number => { const k = lum(like) / Math.max(1, lum(c)), [r, g, b] = parts(c).map((v) => Math.min(255, Math.round(v * k))); return pixel(r, g, b); };
/** The deep night's share, by how high the sun stands: the site's own (`globe.ts`). */
const deepNight = (mu: number): number => clamp((-0.06 - mu) / 0.16);

/** After sunset the whole sky keeps a glow, gone some eleven degrees under: the site's own (`globe.ts`). (Without it the low sky went out in one step as the sun set.) */
const DUSK_END = 0.21 * (0.5 + 0.5 * DEPTH), duskAt = (mu: number): number => (mu >= 0 ? 0.5 : mu <= -DUSK_END ? 0 : 0.5 * (1 + mu / DUSK_END) ** 2);

/** A lesser sun as this file reads it: its way (east, north, up), its ink, how bright. */
type Lesser = { way: Three; ink: number; lit: number };
type Skies = { air: Air; ink: number; white: number };
let skies: { palette: Palette; heat: number; thick: number; own: Skies; noon: GroundLight | null; night: Three | null } | null = null;
function skiesOf(palette: Palette, heat: number, thick: number): NonNullable<typeof skies> {
  if (skies !== null && skies.palette === palette && skies.heat === heat && skies.thick === thick) return skies;
  const pure = palette.white ?? pixel(255, 255, 255), ink = inLight(pixel(255, 244, 226), heat);
  return (skies = { palette, heat, thick, own: { ink, white: whiteUnder(pure, heat), air: makeAir(palette, pixel(112, 158, 66), ink, Math.max(0.02, thick), 0.02, 'temperate') }, noon: null, night: null });
}

/** The light with the sun toward `sun` (east, north, up), and the sky low down toward a way round: the site's own sky and evening, as numbers. */
export function light({ air, ink, white }: Skies, sun: Three, thick: number, lesser: Lesser | null = null): { low: (w: number) => Three; light: GroundLight } {
  const black = pixel(0, 0, 0), strong = 0.25 + 0.75 * DEPTH, all = lesser === null ? [{ way: sun, ink, lit: 1 }] : [{ way: sun, ink, lit: 1 }, lesser];
  // (Each sun's own sky, and of two as much of each as it gives light.)
  const each = all.map(({ way, lit }) => {
    // (The site's air is told in 96 heights of the sun, a step of almost a degree: by a low one the land's light would jump from one to the next, so there it goes evenly between two. From 13 degrees up it is as it was.)
    const mu = way[2], k = ((mu - AIR_LOW) / (1 - AIR_LOW)) * (AIR_BINS - 1), n = Math.max(0, Math.min(AIR_BINS - 1, k | 0)), even = clamp(k - n) * smooth(0.225, 0.19, mu), next = Math.min(AIR_BINS - 1, n + 1), shine = air.light[n] + (air.light[next] - air.light[n]) * even;
    const colour = even > 0 ? mix(air.colour[n], air.colour[next], even) : air.colour[n], own = even > 0 ? mix(air.sky[n], air.sky[next], even) : air.sky[airBin(mu)], deep = deepNight(mu);
    let top = mix(colour, air.night, 0.2), plain = mix(mix(colour, own, 0.6), white, 0.4); if (deep > 0) { top = mix(top, air.night, deep); plain = mix(plain, mix(air.night, air.sky[AIR_BINS - 1], 0.6), deep); }
    return { way, lit, top, low: mix(plain, asBright(own, plain), 0.4 * clamp(mu * 4)), day: Math.max(shine, duskAt(mu)) * lit, pale: 0.4 * shine * lit, twilight: Math.max(0.02, thick) * Math.max(0, 1 - Math.abs(mu) / 0.3) * lit, much: lit * (0.05 * clamp((mu + 0.25) / 0.3) + shine) };
  });
  const by = each.length === 1 ? 0 : each[1].much / (each[0].much + each[1].much + 0.02), topInk = by > 0 ? mix(each[0].top, each[1].top, by) : each[0].top, lowInk = by > 0 ? mix(each[0].low, each[1].low, by) : each[0].low;
  const day = Math.max(...each.map((e) => e.day)), pale = Math.max(...each.map((e) => e.pale)), lift = 0.06 + 0.14 * DEPTH, bright = lift + (1 - lift) * day;
  airFrame({ suns: all.map(({ way: s, ink: i, lit }) => ({ x: s[0], y: s[1], z: s[2], ink: i, lit })), up: [0, 0, 1], pole: [0, 1, 0], dip: 0, cam: [0, 0, 0, 0, -1, 0, 0, 0, -1, 1, 0, 0], camK: 0.4, depth: DEPTH, dusty: false, within: 1, seed: 1, sky: air.sky[AIR_BINS - 1], dusk: air.dusk, white, plain: false, unseen: true });
  const there = sunFalls(sun[2], ink);
  const at = (x: number, y: number, z: number, dither: number): number => {
    const down = (1 - z) ** 3; let toward = 0; for (const e of each) { const sd = x * e.way[0] + y * e.way[1] + z * e.way[2]; if (sd > 0) toward += e.twilight * (sd * sd * down); }
    const f = Math.min(STEPS, Math.floor(strong * (bright * (0.55 + 0.45 * down) + pale * down + toward * 1.2) * STEPS + dither));
    if (f <= 0) return black;
    let c = mix(topInk, lowInk, down); const warm = Math.min(1, toward * 1.6);
    if (warm > 0.02) c = mix(c, air.dusk, warm);
    if (f < STEPS) c = mix(black, c, f / STEPS);
    HERE[0] = HERE[1] = 0; for (let n = 0; n < glows() && n < 2; n += 1) HERE[n] = glowAt(n, x, y, z);
    return litSky(c, dither);
  };
  const low = (w: number): Three => { const o: Three = [0, 0, 0]; for (let m = 0; m < 16; m += 1) parts(at(Math.cos(w) * 0.9995, Math.sin(w) * 0.9995, 0.03, (m + 0.5) / 16)).forEach((v, c) => { o[c] += v / 255 / 16; }); return o; };
  const mid = [0, 1, 2].map((c) => lerp(parts(topInk)[c], parts(lowInk)[c], 0.5) / 255), top = Math.max(...mid);
  return { low, light: { sun: 0.9 * there.strength, sky: lerp(0.44, 0.45, clamp(Math.max(...all.map((s) => s.way[2])) / 0.35)) * (thick > 0 ? 1 : 0.35), sunInk: (thick > 0 ? parts(there.ink).map((v) => v / 255) : [1, 1, 1]) as Three, skyInk: mid.map((v) => lerp(1, v / top, 0.55)) as Three } };
}
/** What of a sun so high falls on open ground. */
function sunFalls(up: number, ink: number, lit = 1): { ink: number; strength: number; red: number } { const out = { ink: 0, strength: 0, red: 0 }; sunlightAt({ x: 0, y: 0, z: up, ink, lit, red: 0, depth: DEPTH, plain: false } as SunLight, up, out); return out; }

export const NOON: Three = [Math.sin(215 * (Math.PI / 180)) * Math.cos(34 * (Math.PI / 180)), Math.cos(215 * (Math.PI / 180)) * Math.cos(34 * (Math.PI / 180)), Math.sin(34 * (Math.PI / 180))];
/** East and north at a place, as the drawer has them. */
export const frameAt = (q: Three): [Three, Three] => { const l = Math.hypot(q[0], q[2]) || 1e-9, e: Three = [q[2] / l, 0, -q[0] / l]; return [e, [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]]]; };
const NONE: Three = [0, 0, 0], ROUND = 24;

/** THE NIGHT'S STRENGTH (chosen on the sheet of nine lights; the day's level ground at noon is 1): the sky's own, starlight (`nightlight.ts`) in the blue that a clear night has; a full great moon straight on a slope, and from all round; and where nothing hangs there, the side the sun went down on, against the sky's. */
export const NIGHTS = { sky: [0.145, 0.22, 0.37], moon: 0.21, about: 0.05, side: 0.6 } as const;
/** What lights the night at `q`, the strongest with a side. */
function nightAt(q: Three, sun: Three, lights: Lights, thick: number): Pick<Night, 'sky' | 'lampWay' | 'lamp'> {
  const warm = smooth(-0.17, -0.02, dot(sun, q)), side = NIGHTS.sky.map((v, c) => lerp(v, EVENING.glow[c], warm)), air = 0.75 + 0.25 * clamp(thick / 0.3), sky = NIGHTS.sky.map((v) => v * air) as Three; let first: { way: Three; ink: number; strength: number } | null = null, next = 0;
  for (const l of lights.nights) { const s = l.strength * upBy(dot(l.way, q)); if (s <= 0.01) continue; for (let c = 0; c < 3; c += 1) sky[c] += parts(l.ink)[c] / 255 * s * NIGHTS.about; if (first === null || s > first.strength) { next = first?.strength ?? 0; first = { ...l, strength: s }; } else next = Math.max(next, s); }
  // (How much of a side the first has, and what it has not goes to the side the sun went down on.)
  const lead = first === null ? 0 : leads(first.strength, next) * smooth(0, 0.2, first.strength), much = first === null ? 0 : NIGHTS.moon * Math.sqrt(first.strength) * lead, up = dot(sun, q), aside = sun.map((v, c) => v - up * q[c]) as Three, l = Math.hypot(...aside), dim = (1 - lead) * NIGHTS.side * smooth(0, 0.3, l), k = l > 1e-6 ? 0.92 / l : 0;
  const low = aside.map((v, c) => v * k + 0.39 * q[c]) as Three, a = first === null ? NONE : first.way, A = first === null ? NONE : parts(first.ink), lamp = [0, 1, 2].map((c) => (A[c] / 255) * much + side[c] * dim) as Three, w = much / (much + 0.2 * dim + 1e-9), way = [0, 1, 2].map((c) => a[c] * w + low[c] * (1 - w)) as Three, n = Math.hypot(...way) || 1;
  return { sky, lamp, lampWay: way.map((v) => v / n) as Three };
}

/** THE EVENING (chosen beside the bars, `valley-evening`): from which height of the sun (sines) it comes in and is whole; how much more golden the sun's own light is at four degrees than the air's sums have it; how much bluer the sky's light in the shade is than at noon (a power of its hue), how bright; how far the air over the land goes with it, toward one and all round; how the eye opens to the sky's light round sunset; what the sky after sunset gives the slopes toward it. */
export const EVENING = { from: 0.342, whole: 0.2, gold: [1.33, 0.92, 0.62], blue: 2.3, bright: 0.55, there: 0.3, round: 0.55, opens: 0.3, glow: [0.5, 0.25, 0.2] } as const;
const eveningAt = (mu: number): number => smooth(EVENING.from, EVENING.whole, mu) * smooth(-0.21, -0.14, mu);
function evening(look: Look, mu: number, noon: Three): void {
  const e = eveningAt(mu); if (e <= 0) return; const top = Math.max(...noon), blue = noon.map((v) => EVENING.bright * (v / top) ** EVENING.blue) as Three, hue = blue.map((v) => v / (0.3 * blue[0] + 0.59 * blue[1] + 0.11 * blue[2])) as Three, open = 1 + EVENING.opens * smooth(0.09, 0, mu) * smooth(-0.21, -0.1, mu), tinted = (v: Three, k: number): Three => { const y = 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]; return v.map((x, c) => lerp(x, y * hue[c], k * e)) as Three; };
  // (The sun's own light holds till it stands some two degrees over the edge, then goes evenly.)
  const was = smooth(-0.01, 0.09, mu), holds = was > 1e-4 ? lerp(1, smooth(-0.005, 0.045, mu) / was, e) : 1; look.sunInk = look.sunInk.map((v, c) => (was > 1e-4 ? v * holds * lerp(1, EVENING.gold[c], e * smooth(0.27, 0.07, mu)) : 0)) as Three;
  look.skyInk = look.skyInk.map((v, c) => lerp(v, blue[c], e) * open) as Three; look.there = tinted(look.there, EVENING.there); look.round = tinted(look.round, EVENING.round);
}

/** Half as wide as a moon and as a heart show in water (radians: larger than they are, for waves draw them out), and how many are told at the most. */
const SHOWS = { moon: 0.016, heart: 0.09 } as const, MOONS = 4;
const moonsAt = (q: Three, lights: Lights | null): Night['moons'] => (lights === null ? [] : lights.nights.map((l) => ({ way: l.way, light: parts(l.ink).map((v) => (v / 255) * Math.sqrt(l.strength) * upBy(dot(l.way, q))) as Three, wide: l.heart === true ? SHOWS.heart : SHOWS.moon })).filter((m) => Math.max(...m.light) > 0.02).sort((a, b) => Math.max(...b.light) - Math.max(...a.light)).slice(0, MOONS));

/** All of it for a place, a sun and a way one looks. */
export function lookAt(palette: Palette, q: Three, sun: Three, way: Three, heat: number, thick: number, lights: Lights | null = null): Look {
  const look = lookWhole(palette, q, sun, way, heat, thick, lights); if (lights?.eclipse === undefined) return look;
  // (A TRUE ECLIPSE: the land in what light is left at this place, its shadows fainter the less of that is the sun's own.)
  const { suns, near } = lights.eclipse, left = leftAt(suns, q[0], q[1], q[2]), at = standingIn(left, thick), shown = 1 + (at.shown - 1) * near, less = (v: Three, k: number): Three => [v[0] * k, v[1] * k, v[2] * k];
  // (Each sun's own light by what stands before that one, of all that is left: with the greater hidden the eye opens to the lesser.)
  const own = (way: Three): number => 1 + (at.direct * Math.min(2, faceOf(suns, way, q) / Math.max(1e-6, left)) - 1) * near;
  look.sunInk = less(look.sunInk, shown * own(sun)); /* (`shown` is how bright the land is altogether: what the sun gave of that, somewhat over half by day, comes from the sky all round once its face is gone.) */ look.skyInk = less(look.skyInk, shown * (1 + 1.1 * (1 - at.direct) * near)); look.there = less(look.there, shown); look.round = less(look.round, shown); if (look.night !== undefined) look.night.two = less(look.night.two, shown * own(lights.two?.way ?? sun));
  return look;
}
/** What is left of the face of the sun that stands that way. */
const faceOf = (suns: Eclipse, way: Three, q: Three): number => { let most = -2, left = 1; for (const s of suns) { const c = (s.x * way[0] + s.y * way[1] + s.z * way[2]) / (Math.hypot(s.x, s.y, s.z) || 1); if (c > most) { most = c; left = faceLeft(s, q[0], q[1], q[2]); } } return left; };
function lookWhole(palette: Palette, q: Three, sun: Three, way: Three, heat: number, thick: number, lights: Lights | null): Look {
  const s = skiesOf(palette, heat, thick), [e, n] = frameAt(q), local = (v: Three): Three => [dot(v, e), dot(v, n), dot(v, q)], two = lights?.two ?? null;
  s.noon ??= light(s.own, NOON, thick).light; if (s.night === null) { const o: Three = [0, 0, 0], l = light(s.own, [Math.SQRT1_2, 0, -Math.SQRT1_2], thick); for (let k = 0; k < ROUND; k += 1) l.low((k / ROUND) * 2 * Math.PI).forEach((v, c) => { o[c] += v / ROUND; }); s.night = thick > 0 ? o : [...NONE]; }
  const now = light(s.own, local(sun), thick, two === null ? null : { way: local(two.way), ink: two.ink, lit: two.lit }), round: Three = [0, 0, 0];
  for (let k = 0; k < ROUND; k += 1) now.low((k / ROUND) * 2 * Math.PI).forEach((v, c) => { round[c] += v / ROUND; });
  const look = lookOf({ heat, sun, light: now.light, noon: s.noon, there: thick > 0 ? now.low(Math.atan2(dot(way, n), dot(way, e))) : [...NONE], round: thick > 0 ? round : [...NONE], air: { thick } });
  const stands = Math.max(dot(sun, q), two === null || two.lit < 0.5 ? -1 : dot(two.way, q)), plainSky = [...look.skyInk] as Three;
  // (What the card multiplies an ink by is told against that noon: so is the lesser sun's light, by the greater's own share of it.)
  const own = now.light, ref = [0, 1, 2].map((c) => (plainSky[c] > 0 ? plainSky[c] / (own.sky * own.skyInk[c]) : 0)), falls = two === null ? null : sunFalls(dot(two.way, q), two.ink, two.lit);
  evening(look, stands, s.noon.skyInk as Three);
  look.night = { ...nightAt(q, sun, lights ?? { sun, heat, two: null, nights: [] }, thick), twoWay: two?.way ?? [...NONE], two: falls === null ? [...NONE] : ([0, 1, 2].map((c) => 0.9 * falls.strength * (thick > 0 ? parts(falls.ink)[c] / 255 : 1) * ref[c]) as Three), twoLit: two?.lit ?? 0, air: s.night, haze: 1 / (0.04 + 0.96 * smooth(-0.15, 0.2, stands)), side: eveningAt(stands) / 3, moons: moonsAt(q, lights) };
  return look;
}

/** The suns and lights of a view (`GlobeView`), brought into the land's frame by `to`; `sun`: its first sun there. */
export function lightsOf(view: { second?: SecondSun; nightLights?: readonly NightLight[]; nightFrom?: { x: number; y: number; z: number }; eclipse?: Eclipse; camera?: { px: number; py: number; pz: number }; away?: number }, sun: Three, to: (x: number, y: number, z: number) => Three): Lights {
  const lights = sunsOf(view, sun, to); if (view.eclipse === undefined) return lights;
  const up = ((view.camera === undefined ? view.away ?? Infinity : Math.hypot(view.camera.px, view.camera.py, view.camera.pz)) - 1) * RADIUS, near = 1 - smooth(3e5, 1.5e6, up); if (near <= 0) return lights;
  const there = <B extends Ball>(b: B): B => { const [x, y, z] = to(b.x, b.y, b.z); return { ...b, x, y, z }; }; return { ...lights, eclipse: { suns: view.eclipse.map((s) => ({ ...there(s), before: s.before.map(there) })), near } };
}
function sunsOf(view: { second?: SecondSun; nightLights?: readonly NightLight[]; nightFrom?: { x: number; y: number; z: number } }, sun: Three, to: (x: number, y: number, z: number) => Three): Lights {
  const h = view.nightFrom, nights = (view.nightLights ?? []).map((l) => ({ way: to(l.x, l.y, l.z), ink: l.ink, strength: l.strength, heart: h !== undefined && (l.x * h.x + l.y * h.y + l.z * h.z) / (Math.hypot(h.x, h.y, h.z) || 1) > 0.99999 })), s = view.second; if (s === undefined || !(s.lit2 > 0)) return { sun, heat: null, two: null, nights };
  const l = Math.hypot(s.x, s.y, s.z) || 1, way = to(s.x / l, s.y / l, s.z / l), greater = s.lit2 > s.lit1;
  return greater ? { sun: way, heat: s.heats?.[1] ?? null, two: { way: sun, ink: WHITE, lit: eyeOf(s.lit1) }, nights } : { sun, heat: null, two: { way, ink: s.ink, lit: eyeOf(s.lit2) }, nights };
}
/** (A first sun that is the lesser hands no ink of its own on: warm white, as `light` has our own.) */
const WHITE = pixel(255, 244, 226);

/** Milliseconds from one reckoning to the next while a sun moves, and that long the light glides to it. */
const EVERY = 100;
/** THE LIGHT AS IT GOES ON, for one view: each picture asks it. */
export class LightNow {
  private key: { mu: number; side: number; along: number; two: number; nights: number; left: number; at: Three; palette: Palette; heat: number; thick: number } | null = null;
  private from: Look | null = null; private to: Look | null = null; private shown: Look | null = null; private since = 0; private last = 0; private done = true;
  /** How often it was reckoned, and how long the last took (ms). */
  readonly told = { reckoned: 0, ms: 0 };
  /** Another world: nothing of the last one's glides. */
  anew(): void { this.key = null; this.shown = null; }
  now(g: Three, way: Three, palette: Palette, heat: number, thick: number, L: Lights, clock = performance.now()): Look {
    const { sun } = L, mu = dot(g, sun), aside = [0, 1, 2].map((c) => sun[c] - mu * g[c]) as Three, turn = [g[1] * aside[2] - g[2] * aside[1], g[2] * aside[0] - g[0] * aside[2], g[0] * aside[1] - g[1] * aside[0]] as Three, two = L.two === null ? -2 : dot(L.two.way, g), nights = L.nights.reduce((n, l) => n + l.strength * upBy(dot(l.way, g)), 0);
    const left = L.eclipse === undefined ? 1 : 1 + (Math.max(1e-5, leftAt(L.eclipse.suns, g[0], g[1], g[2])) ** 0.12 - 1) * L.eclipse.near; const k = this.key, same = k !== null && k.palette === palette && k.heat === heat && k.thick === thick, off = k === null ? 9 : Math.max(Math.abs(k.mu - mu), Math.abs(k.side - dot(way, turn)), Math.abs(k.along - dot(way, aside)), Math.abs(k.two - two), Math.abs(k.nights - nights), Math.abs(k.left - left));
    // (A step so great is no gliding on: it is another place, or another hour.)
    const leap = !same || off > 0.12 || this.shown === null; if (leap || (off > 0.0004 && this.done && clock - this.since >= EVERY)) {
      const t = performance.now(); this.to = lookAt(palette, g, sun, way, heat, thick, L); this.told.reckoned += 1; this.told.ms = performance.now() - t;
      this.key = { mu, side: dot(way, turn), along: dot(way, aside), two, nights, left, at: g, palette, heat, thick }; this.from = leap ? null : this.shown; this.since = Math.min(clock, this.last); /* (It glides from the last picture on: begun at this one, a machine whose every picture is slower than `EVERY` would begin anew each time and never go on.) */ this.done = this.from === null; if (this.done) this.shown = this.to;
    }
    if (!this.done) { const t = clamp((clock - this.since) / EVERY); this.shown = t >= 1 ? this.to : between(this.from as Look, this.to as Look, t); this.done = t >= 1; }
    this.last = clock;
    // (The ways are this picture's own; the look stays the same one while no colour changes, for whoever keeps a table by it.)
    const look = this.shown as Look; look.sun = sun; if (look.night !== undefined) { look.night.twoWay = L.two?.way ?? look.night.twoWay; if (this.done) { const n = nightAt(g, sun, L, thick); look.night.lampWay = n.lampWay; } if (L.nights.length > 0) look.night.moons = moonsAt(g, L); } return look;
  }
}
const mid = (a: Three, b: Three, t: number): Three => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function between(a: Look, b: Look, t: number): Look {
  const m = a.night, n = b.night; return { ...b, sunInk: mid(a.sunInk, b.sunInk, t), skyInk: mid(a.skyInk, b.skyInk, t), there: mid(a.there, b.there, t), round: mid(a.round, b.round, t), night: m === undefined || n === undefined ? n : { sky: mid(m.sky, n.sky, t), lampWay: mid(m.lampWay, n.lampWay, t), lamp: mid(m.lamp, n.lamp, t), twoWay: n.twoWay, two: mid(m.two, n.two, t), twoLit: lerp(m.twoLit, n.twoLit, t), air: n.air, haze: lerp(m.haze, n.haze, t), side: lerp(m.side, n.side, t), moons: n.moons } };
}

/**
 * For which place the light is told, so many radii off: near, the one under one (there the evening is the evening). From afar one sees a world, not a place: then for one the sun stands well over, on the way from there toward the sun,
 * or a ball seen from its evening side would lie in the evening's light all over. From one to the other evenly, by how high one is: from 1,500 km on, wholly at 9,000.
 */
export const litOver = (g: Three, sun: Three, away: number): Three => {
  const x = Math.min(1, Math.max(0, Math.log(((away - 1) * RADIUS) / 1.5e6) / Math.log(6))), s = dot(g, sun), to = s + (Math.max(s, NOON[2]) - s) * x * x * (3 - 2 * x); if (to <= s) return g;
  const aside = [0, 1, 2].map((c) => g[c] - s * sun[c]) as Three, l = Math.hypot(...aside) || 1, k = Math.sqrt(1 - to * to) / l; return [0, 1, 2].map((c) => sun[c] * to + aside[c] * k) as Three;
};
