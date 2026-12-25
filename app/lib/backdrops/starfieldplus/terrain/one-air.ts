/**
 * ONE AIR (docs/lanes/one-ink-one-air/BRIEF.md, part 2): how much a way through a world's air veils what lies at its end, for red, green and blue. The same from 1.7 m and from 400 km. Nothing on the site reads it yet.
 *
 * Two layers, each thinning upward by its own height: the clean air, and under it damp or dust. The way is straight and the world is round. The veil's colour is not here: it is the site's own sky, low down in that direction (`veilInk`).
 * Kilometres everywhere, heights over the world's zero.
 *
 * From sources:
 *  - CLEAN, how much air at the sea's level scatters out of a kilometre at 610, 550 and 465 nm: A. Bucholtz, "Rayleigh-scattering calculations for the terrestrial atmosphere", Applied Optics 34 (1995), 2765, its fitted
 *    formula at 288 K and 1013 hPa. So two thirds (1 - 1/e) are gone after 133, 87 and 44 km. (The formula's numbers for blue were not at hand in print: checked against one over the wave's length to the fourth, 2 in 100 apart.)
 *  - The clean air's height is k T / (m g): 29.27 m for each kelvin on a world of our weight and our gases (the gas law), 8.4 km at 288 K.
 *  - The low layer's height, 1.2 km: Elterman 1966, as used by Noll and others 2012 (arXiv 1205.2003) and by Nishita and others 1993.
 * Chosen, not from a source: how much damp and dust there is, their hues and the dust's height; which `thick` is an air like ours; how warm a world is by its light.
 */
type Three = readonly [number, number, number];
const CLEAN: Three = [0.00753, 0.01147, 0.02286];
const EARTH = 6371, PER_KELVIN = 0.02927, MILD = 288;
/** `World.thick` at which the air is as dense as ours (chosen: what the valley's sky is drawn with). */
const LIKE_OURS = 0.8;
/** The low layer: how much it scatters out of a kilometre at the zero height, and how fast it thins (chosen, but for the 1.2). Fine damp is a little bluish, dust takes the blue. */
const DAMP: Three = [0.044, 0.05, 0.062], DAMP_HIGH = 1.2, DUST: Three = [0.05, 0.056, 0.066], DUST_HIGH = 3;

/** An air, as the sums read it: the clean layer's three, its height; the low layer's three, its height; half of one over the world's radius. No air: `none`. */
export type OneAir = { none: boolean; clean: Three; high: number; low: Three; lowHigh: number; bend: number };
/** `thick` as World's; `warm` in kelvin at the ground; `weight` against ours; `radius` in km; `wet` 0 to 1 (1 a mild world's); `dust` 0 to 1. */
export type AirWorld = { thick: number; warm?: number; weight?: number; radius?: number; wet?: number; dust?: number };
export function airOf(w: AirWorld): OneAir {
  const warm = w.warm ?? MILD, weight = w.weight ?? 1, dense = (Math.max(0, w.thick) / LIKE_OURS) * (MILD / warm), wet = w.wet ?? 1, dust = w.dust ?? 0, held = Math.min(1, dense);
  const low = [0, 1, 2].map((c) => held * (DAMP[c] * wet + DUST[c] * dust)) as unknown as Three;
  const part = wet + dust > 0 ? dust / (wet + dust) : 0;
  return { none: !(w.thick > 0), clean: CLEAN.map((v) => v * dense) as unknown as Three, high: (PER_KELVIN * warm) / weight, low, lowHigh: DAMP_HIGH + (DUST_HIGH - DAMP_HIGH) * part, bend: 1 / (2 * (w.radius ?? EARTH)) };
}

/** What the sums are written in: numbers here, words of the card's language there. ONE SOURCE: `sums` below is the only place they stand. */
type Maths<T> = { n(v: number): T; add(a: T, b: T): T; sub(a: T, b: T): T; mul(a: T, b: T): T; div(a: T, b: T): T; root(a: T): T; exp(a: T): T; least(a: T, b: T): T; most(a: T, b: T): T; size(a: T): T; /** `a` under nothing: `yes`, else `no`. */ under(a: T, yes: T, no: T): T; /** Worked out once, read often. */ keep(a: T): T };
type Layer<T> = { of: readonly [T, T, T]; high: T };

/**
 * How many kilometres of the ground's own air lie along a way, one layer of it. Along the way the height is a parabola (the world bends away under a straight line), so the sum is the difference of two values of
 * E(x) = exp(x x) erfc(x), at the way's two ends; E by Ren and MacKenzie's short form (Atmospheric Science Letters 8, 2007, 70), never 1 in 100 off.
 */
function along<T>(m: Maths<T>, bottom: T, top: T, far: T, bend: T, high: T): T {
  const E = (x: T): T => { const q = m.keep(m.mul(m.n(1.7724538509), x)); return m.div(m.n(2.7889), m.add(m.mul(m.n(1.7889), q), m.root(m.add(m.mul(q, q), m.n(7.77796321))))); };
  const slope = m.sub(m.div(m.sub(top, bottom), far), m.mul(far, bend)), k = m.keep(m.root(m.div(bend, high)));
  const x0 = m.keep(m.div(m.mul(slope, m.n(0.5)), m.mul(high, k))), x1 = m.add(x0, m.mul(far, k)), a = m.keep(m.size(x0));
  const low = m.keep(m.exp(m.div(m.sub(m.n(0), bottom), high))), up = m.exp(m.div(m.sub(m.n(0), top), high)), near = m.keep(m.mul(low, E(a)));
  // (Where the way dips under both its ends, over the horizon, the lowest place on it counts twice.)
  const from = m.under(x0, m.sub(m.mul(m.mul(m.n(2), low), m.exp(m.least(m.mul(a, a), m.n(40)))), near), near);
  return m.most(m.n(0), m.div(m.mul(m.n(0.8862269255), m.sub(from, m.mul(up, E(x1)))), k));
}
function sums<T>(m: Maths<T>, from: T, to: T, way: T, bend: T, clean: Layer<T>, low: Layer<T>): [T, T, T] {
  const far = m.keep(m.most(way, m.n(1e-5))), bottom = m.keep(m.least(from, to)), top = m.keep(m.most(from, to));
  const a = m.keep(along(m, bottom, top, far, bend, clean.high)), b = m.keep(along(m, bottom, top, far, bend, low.high));
  const share = (c: 0 | 1 | 2): T => m.sub(m.n(1), m.exp(m.sub(m.n(0), m.add(m.mul(a, clean.of[c]), m.mul(b, low.of[c])))));
  return [share(0), share(1), share(2)];
}

const NUMBERS: Maths<number> = {
  n: (v) => v, add: (a, b) => a + b, sub: (a, b) => a - b, mul: (a, b) => a * b, div: (a, b) => a / b, root: Math.sqrt, exp: Math.exp, least: (a, b) => (a < b ? a : b), most: (a, b) => (a > b ? a : b), size: Math.abs, under: (a, yes, no) => (a < 0 ? yes : no), keep: (a) => a,
};
/** The veil: a share for each of red, green and blue (0 nothing, 1 all sky). `from`, `to`: the heights at both ends; `way`: how far apart, in km. */
export function veil(air: OneAir, from: number, to: number, way: number, out: Float64Array | number[]): void {
  if (air.none || way <= 0) { out[0] = out[1] = out[2] = 0; return; }
  const s = sums(NUMBERS, from, to, way, air.bend, { of: air.clean, high: air.high }, { of: air.low, high: air.lowHigh });
  out[0] = s[0]; out[1] = s[1]; out[2] = s[2];
}

/** The same sums for the card: `vec3 oneVeil(float from, float to, float way)` and its three uniforms, which `airForCard` fills. */
export const VEIL_FOR_CARD: string = (() => {
  const lines: string[] = [], two = (op: string) => (a: string, b: string): string => `(${a} ${op} ${b})`;
  const words: Maths<string> = {
    n: (v) => { const s = String(v); return /[.e]/.test(s) ? s : `${s}.0`; }, add: two('+'), sub: two('-'), mul: two('*'), div: two('/'), root: (a) => `sqrt(${a})`, exp: (a) => `exp(${a})`, least: (a, b) => `min(${a}, ${b})`, most: (a, b) => `max(${a}, ${b})`, size: (a) => `abs(${a})`,
    under: (a, yes, no) => `(${a} < 0.0 ? ${yes} : ${no})`, keep: (a) => { lines.push(`  float k${lines.length} = ${a};`); return `k${lines.length - 1}`; },
  };
  const s = sums(words, 'from', 'to', 'way', 'uAirBend.x', { of: ['uAirClean.x', 'uAirClean.y', 'uAirClean.z'], high: 'uAirClean.w' }, { of: ['uAirLow.x', 'uAirLow.y', 'uAirLow.z'], high: 'uAirLow.w' });
  return `uniform highp vec4 uAirClean, uAirLow; uniform highp vec2 uAirBend; // (x: half of one over the radius; y: 1 where there is air)\nvec3 oneVeil(highp float from, highp float to, highp float way) {\n  if (uAirBend.y < 0.5 || way <= 0.0) return vec3(0.0);\n${lines.join('\n').replaceAll('  float', '  highp float')}\n  return vec3(${s.join(', ')});\n}\n`;
})();
export const airForCard = (air: OneAir): { uAirClean: number[]; uAirLow: number[]; uAirBend: number[] } => ({ uAirClean: [...air.clean, air.high], uAirLow: [...air.low, air.lowHigh], uAirBend: [air.bend, air.none ? 0 : 1] });

/** WITH WHAT: the site's own sky low down in the way's direction (`there`); a way that goes steeply down has no direction, so it goes over to the mean of the sky all round (`round`). `across`: how level the way is, 0 to 1. */
export function veilInk(there: Three, round: Three, across: number, out: Float64Array | number[]): void {
  const k = across * across;
  for (let c = 0; c < 3; c += 1) out[c] = round[c] + (there[c] - round[c]) * k;
}
