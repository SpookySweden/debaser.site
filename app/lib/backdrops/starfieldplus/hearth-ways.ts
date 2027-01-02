/**
 * HEARTH's OTHER WAYS OF SEEING (docs/lanes/hearth-ways/BRIEF.md): the same five maps of a galaxy (`../cyclical/hearth-map.ts`), dressed by what is asked of them.
 * Two of an instrument's (GASES, HEAT: `../seeing/`) and the five of the key I, which say what it IS:
 *   LEFT       gas and young suns against burnt ones: blue is full, red is spent       HAPPENING  births, and gas pressed together: ember to white
 *   GOO        the dark part, round and far wider than the light, which is a ghost       SEALED     the holes, as a chart's marks over next to nothing
 *   HOT        cold gas blue, births gold and white, and the thin hot gas about it all, red
 *
 * Each is a READING: take the gas out of the maps and HAPPENING is dark, take the old suns and HEAT has no heart. Nothing is laid over the picture.
 * PURE, and the same for everybody: whatever decides a colour here is made of `+ - * /`, `sqrt` and `hearth-sums.ts`, no built-in sine, exponential or power.
 */
import { atan2Of, cosOf, expOf, logOf, sinOf, TAU } from '../cyclical/hearth-sums';
import type { Kind } from '../cyclical/layout';
import { BOX, BYTE, HEARTS, MAPS, newDress, type Dress, type Heart, type Ink, type Left } from './hearth';
import type { Camera } from './universe';

export type Lens = 'left' | 'happening' | 'goo' | 'sealed' | 'hot';
export type Seeing = 'gases' | 'heat' | Lens;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const mixed = (a: Ink, b: Ink, t: number): Ink => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const times = (a: Ink, t: number): Ink => [a[0] * t, a[1] * t, a[2] * t];

/** How bright so much light is drawn (as an eye takes it: the faint still shows): 0 of none, 1 of twelve; by its root, so many steps. */
const STEPS = 2048;
const MOST = 64;
const BRIGHT = (() => {
  const a = new Float32Array(STEPS + 1);
  const whole = logOf(12 + Math.sqrt(145));
  for (let i = 0; i <= STEPS; i += 1) {
    const v = (i / STEPS) * (i / STEPS) * MOST;
    a[i] = logOf(v + Math.sqrt(v * v + 1)) / whole;
  }
  return a;
})();
const bright = (v: number): number => BRIGHT[v >= MOST ? STEPS : (Math.sqrt(v / MOST) * STEPS) | 0];

/** A row of inks as 256 steps of it, three numbers each. */
const RAMP = 256;
function ramp(stops: readonly (readonly [number, Ink])[]): Float32Array {
  const a = new Float32Array(RAMP * 3);
  for (let i = 0; i < RAMP; i += 1) {
    const t = i / (RAMP - 1);
    let n = 0;
    while (n < stops.length - 2 && stops[n + 1][0] <= t) n += 1;
    const [[p, from], [q, to]] = [stops[n], stops[n + 1]];
    const ink = mixed(from, to, clamp01((t - p) / (q - p)));
    for (let c = 0; c < 3; c += 1) a[i * 3 + c] = ink[c];
  }
  return a;
}

/** The dyes a way is mixed of. */
type Dyes = 'royal-blue' | 'light-blue' | 'orchid' | 'vellum' | 'rose' | 'light-red' | 'deep-red' | 'tangerine' | 'daffodil' | 'moon-ink' | 'mint' | 'white' | 'black';
export type WayInks = {
  /** GASES' three, and what its filters let by of plain starlight; HEAT's old suns and its warm dust, cool to hot. */
  readonly hydrogen: Ink; readonly oxygen: Ink; readonly sulphur: Ink; readonly grey: Ink; readonly suns: Ink; readonly pale: Ink; readonly dust: Ink; readonly warm: Ink;
  /** Spent to full; ember to white; the coldest gas to the hottest birth; the dark part, thin to thick. */
  readonly left: Float32Array; readonly fire: Float32Array; readonly heat: Float32Array; readonly dark: Float32Array;
  /** The light that is only a ghost: in GOO, in SEALED; the thin hot gas; a chart's mark, and a sun that sealed itself. */
  readonly ghost: Ink; readonly faint: Ink; readonly thin: Ink; readonly mark: Ink; readonly shut: Ink;
};
export function wayInks(dye: (name: Dyes) => number): WayInks {
  const d = (name: Dyes): Ink => { const c = dye(name); return [(c & 255) / 255, ((c >>> 8) & 255) / 255, ((c >>> 16) & 255) / 255]; };
  const [red, blue, royal, pale, white, black] = [d('deep-red'), d('light-blue'), d('royal-blue'), d('vellum'), d('white'), d('black')];
  const gold = mixed(d('daffodil'), d('tangerine'), 0.45);
  const amber = mixed(mixed(d('tangerine'), pale, 0.35), d('daffodil'), 0.22);
  const crimson = mixed(red, d('rose'), 0.45);
  const full = mixed(royal, blue, 0.82);
  const violet = mixed(royal, d('orchid'), 0.5);
  return {
    hydrogen: mixed(mixed(d('daffodil'), d('tangerine'), 0.62), pale, 0.1), oxygen: mixed(mixed(d('mint'), blue, 0.5), royal, 0.1), sulphur: times(mixed(mixed(d('light-red'), gold, 0.25), red, 0.25), 0.82), grey: d('moon-ink'),
    suns: mixed(blue, d('moon-ink'), 0.3), pale: mixed(d('moon-ink'), white, 0.4), dust: mixed(mixed(d('light-red'), d('tangerine'), 0.18), red, 0.42), warm: mixed(mixed(d('light-red'), d('tangerine'), 0.2), pale, 0.4),
    left: ramp([[0, mixed(red, black, 0.12)], [0.2, crimson], [0.4, mixed(crimson, d('light-red'), 0.7)], [0.52, d('tangerine')], [0.6, mixed(amber, pale, 0.4)], [0.68, mixed(pale, blue, 0.55)], [0.78, full], [1, mixed(full, blue, 0.4)]]),
    fire: ramp([[0, mixed(red, gold, 0.25)], [0.35, mixed(red, gold, 0.48)], [0.64, mixed(mixed(red, d('tangerine'), 0.75), gold, 0.4)], [0.85, amber], [1, mixed(pale, white, 0.4)]]),
    heat: ramp([[0, mixed(royal, blue, 0.1)], [0.34, mixed(mixed(royal, blue, 0.5), d('orchid'), 0.12)], [0.56, mixed(mixed(violet, blue, 0.45), d('orchid'), 0.3)], [0.74, mixed(d('orchid'), amber, 0.6)], [0.86, mixed(gold, amber, 0.7)], [1, mixed(pale, white, 0.3)]]),
    dark: ramp([[0, mixed(mixed(royal, d('moon-ink'), 0.32), black, 0.25)], [0.35, mixed(royal, d('moon-ink'), 0.55)], [0.7, mixed(d('moon-ink'), d('orchid'), 0.16)], [1, d('moon-ink')]]),
    ghost: mixed(mixed(d('tangerine'), d('moon-ink'), 0.35), black, 0.5), faint: mixed(royal, blue, 0.6), thin: mixed(red, d('light-red'), 0.4), mark: d('moon-ink'), shut: mixed(d('rose'), d('orchid'), 0.5),
  };
}

/** What is left of light behind so much gas (`e` to the minus it), from a table. */
const FADES = (() => { const a = new Float32Array(1025); for (let i = 0; i < 1024; i += 1) a[i] = expOf(-i / 64); return a; })();
const fades = (t: number): number => FADES[t >= 16 ? 1024 : (t * 64 + 0.5) | 0];

/** How hard gas is pressed together, and the births in it: what HAPPENS at a place. (No gas, no birth: so with it gone nothing does.) */
const burns = (gas: number, young: number, births: number): number => (gas / (gas + 0.25)) * (0.5 * births * Math.sqrt(births) + 0.55 * young) + 0.24 * gas * gas;

/**
 * The disc seen in a way, from a slant (`dress` in `hearth.ts` is NATURAL's; the same maps, the same places, the same bytes). `middle`: the heart's old suns by how far out
 * a place is (`middleOf`), which LEFT counts among the spent. Rows `from` to `to` alone, for one made over several pictures.
 */
export function dressIn(way: Seeing, map: Float32Array, n: number, slant: number, inks: WayInks, left: Left, middle: Float32Array | null, out: Dress = newDress(n), from = 0, to = n): Dress {
  const p = out.rgb;
  const [all, lit] = [left.gas, left.young];
  // (DOTS AND GLOW: what hides goes by the dust, what shines by itself by the gas; and in LEFT, whose suns are dots too, the suns' own light by the glow.)
  const thick = left.dust ?? all;
  const glow = left.glow ?? 1;
  // (Looked at flat one sees through more of it, but births are balls: as NATURAL has them.)
  const few = slant < 1.6 ? slant : 1.6 + 0.35 * (slant - 1.6);
  const thin = slant < 1.9 ? slant : 1.9;
  for (let y = from; y < to; y += 1) for (let x = 0; x < n; x += 1) {
    const q = (y * n + x) * MAPS;
    const c = (y * n + x) * 4;
    const gas = map[q + 4] * all;
    const young = map[q + 2] * lit;
    const births = map[q + 3] * lit;
    const [old, mid] = [map[q], map[q + 1]];
    let [r, g, b] = [0, 0, 0];
    const tau = map[q + 4] * thick * slant * 0.6;
    let comes = 0.5 + 0.5 * fades(tau);
    if (way === 'heat') {
      // Dust hides nothing here: every old sun is seen, and the dust itself glows where young ones warm it.
      comes = 1;
      const o = 0.7 * bright((0.42 * old + 0.1 * mid) * slant);
      const near = young + 0.9 * births;
      const dust = map[q + 4] * thick * (near / (near + 1.1)) * few;
      const f = bright(1.05 * dust * Math.sqrt(dust)) * 1.02;
      const hot = clamp01(0.75 * clamp01((births - 1) / 9) + 0.9 * (f - 0.45));
      const rest = 1 - clamp01(0.8 * f);
      r = inks.suns[0] * o * rest + (inks.dust[0] + (inks.warm[0] - inks.dust[0]) * hot) * f;
      g = inks.suns[1] * o * rest + (inks.dust[1] + (inks.warm[1] - inks.dust[1]) * hot) * f;
      b = inks.suns[2] * o * rest + (inks.dust[2] + (inks.warm[2] - inks.dust[2]) * hot) * f;
    } else if (way === 'gases') {
      // Gas glows where young suns' light strips it: hydrogen at the births, oxygen where the light is hard and little gas is left to stop it, sulphur in the thick of the gas, at the light's edge.
      const light = young + 0.8 * births;
      const wet = gas / (gas + 0.3);
      const hard = light / (light + 1.4 * gas + 0.5);
      const h = 0.26 * births * Math.sqrt(births) * wet * few;
      const o = 1.15 * young * hard * wet * (1 / (1 + 0.25 * births)) * few;
      const s = 0.75 * gas * (light / (light + 0.7)) * (1 - 0.85 * hard) * few;
      const v = h + o + s;
      const k = v > 0 ? (bright(0.75 * v) * 1.25) / v : 0;
      const star = 0.05 * bright(old * slant);
      r = (inks.hydrogen[0] * h + inks.oxygen[0] * o + inks.sulphur[0] * s) * k + inks.grey[0] * star;
      g = (inks.hydrogen[1] * h + inks.oxygen[1] * o + inks.sulphur[1] * s) * k + inks.grey[1] * star;
      b = (inks.hydrogen[2] * h + inks.oxygen[2] * o + inks.sulphur[2] * s) * k + inks.grey[2] * star;
    } else if (way === 'left') {
      const full = 0.95 * gas + glow * 0.75 * young + glow * 0.12 * births;
      let ball = 0;
      if (middle !== null) {
        const [u, v] = [(x + 0.5) / n - 0.5, (y + 0.5) / n - 0.5];
        ball = middle[Math.min(HEARTS - 1, (Math.sqrt(Math.sqrt(u * u + v * v) * BOX) * MIDDLE) | 0)];
      }
      const spent = glow * (0.62 * old + 0.2 * mid) + ball;
      const sum = full + spent;
      if (sum > 1e-3) {
        const t = ((full / sum) * (RAMP - 1)) | 0;
        const much = 1.12 * bright(3.4 * sum * thin) * (1 - 0.3 * clamp01(ball / 6) * (1 - full / sum));
        r = inks.left[t * 3] * much;
        g = inks.left[t * 3 + 1] * much;
        b = inks.left[t * 3 + 2] * much;
      }
    } else if (way === 'happening') {
      const e = burns(gas, young, births) * few;
      const v = bright(0.5 * e);
      const t = ((v > 1 ? 1 : v) * (RAMP - 1)) | 0;
      const much = 1.2 * v;
      r = inks.fire[t * 3] * much;
      g = inks.fire[t * 3 + 1] * much;
      b = inks.fire[t * 3 + 2] * much;
    } else if (way === 'hot') {
      const e = burns(gas, young, births);
      const warm = e / (e + 1.1 * gas + 0.9);
      const v = bright((1.7 * gas + 0.3 * e) * thin);
      const t = (clamp01(0.95 * warm * warm + 0.35 * warm - 0.02) * (RAMP - 1)) | 0;
      const much = 1.22 * v;
      r = inks.heat[t * 3] * much;
      g = inks.heat[t * 3 + 1] * much;
      b = inks.heat[t * 3 + 2] * much;
    } else {
      // GOO, SEALED: the light there is, as a ghost of itself.
      const v = bright((0.7 * gas + 0.6 * young + 0.12 * old) * thin);
      const much = way === 'goo' ? 0.3 * v : 0.2 * v;
      const ink = way === 'goo' ? inks.ghost : inks.faint;
      r = ink[0] * much;
      g = ink[1] * much;
      b = ink[2] * much;
    }
    p[c] = Math.min(255, r * BYTE);
    p[c + 1] = Math.min(255, g * BYTE);
    p[c + 2] = Math.min(255, b * BYTE);
    p[c + 3] = 255 * comes;
  }
  return out;
}

/** The heart's old suns, and a giant, which is nothing else (`hearth.ts` BALLS: the same balls), and the spark at the great hole itself: how much of each a line of sight has, by how near it passes. */
const REACH = { disc: 0.8, giant: 1.35, spark: 0.16 } as const;
type Ball = keyof typeof REACH;
/** (A distance's root times this is its place in `middle`.) */
const MIDDLE = HEARTS / Math.sqrt(REACH.disc);
const lights: Record<Ball, (d: number) => number> = {
  disc: (d) => expOf(-d / 0.052) * 42 + expOf(-d / 0.13) * 5 + expOf(-d / 0.011) * 420,
  giant: (d) => (26 / (expOf(2.05 * logOf(d / 0.07)) + 0.1)) * expOf(-expOf(2.2 * logOf(d / 0.95))),
  spark: (d) => expOf(-d / 0.018) * 300,
};
const balls: Partial<Record<Ball, Float32Array>> = {};
/** Some milliseconds, once for the page: a piece at a time (`readyWays`). */
function* ballSteps(kind: Ball): Generator<void, Float32Array, void> {
  const kept = balls[kind];
  if (kept !== undefined) return kept;
  const far = 2;
  const by = new Float32Array(2049);
  for (let i = 0; i < by.length; i += 1) {
    by[i] = lights[kind](Math.max(1e-4, (i / 2048) * (i / 2048) * far));
    if (i % 512 === 511) yield;
  }
  const out = new Float32Array(HEARTS);
  const much = kind === 'giant' ? 0.65 : 1.55;
  for (let i = 0; i < HEARTS; i += 1) {
    const s = (i + 0.5) / HEARTS;
    const b = s * s * REACH[kind];
    let sum = 0;
    for (let k = 0; k < 200; k += 1) {
      const t = (k + 0.5) / 200;
      const z = t * t * 1.4;
      sum += by[Math.min(2048, (Math.sqrt(Math.sqrt(b * b + z * z) / far) * 2048 + 0.5) | 0)] * 2 * t * (1.4 / 200);
    }
    out[i] = sum * 2 * much;
    if (i % 256 === 255) yield;
  }
  return (balls[kind] = out);
}
function ballOf(kind: Ball): Float32Array {
  const it = ballSteps(kind);
  for (;;) { const step = it.next(); if (step.done === true) return step.value; }
}
/** What any way needs once for the page, a piece at a time: made with a galaxy (`hearthSteps`). */
export function* readyWays(): Generator<void, void, void> {
  for (const kind of ['disc', 'giant', 'spark'] as const) yield* ballSteps(kind);
}
/** What LEFT counts as the heart's spent suns, by place. (`much`: how many old suns the maps have there, `heartOf`.) */
export function middleOf(much: number): Float32Array {
  return Float32Array.from(ballOf('disc'), (v) => 1.1 * v * much);
}
/** How many old suns a disc's middle has, by its own map: 1 as any grown one has, 0 with none (then no way of seeing shows a heart). */
export function heartOf(map: Float32Array): number {
  let [s, many] = [0, 0];
  const SIDE = Math.round(Math.sqrt(map.length / MAPS));
  const r = (0.2 / BOX) * SIDE;
  for (let y = Math.ceil(SIDE / 2 - r); y < SIDE / 2 + r; y += 1) for (let x = Math.ceil(SIDE / 2 - r); x < SIDE / 2 + r; x += 1) {
    s += map[(y * SIDE + x) * MAPS];
    many += 1;
  }
  return Math.round(256 * clamp01(s / many)) / 256;
}

/** The round light in the middle as a way has it; null: it has none. `much`: `heartOf`; `gas`: what is left for the great hole to take in. */
export function heartIn(way: Seeing, kind: Kind, inks: WayInks, much: number, gas: number): Heart | null {
  if (way === 'goo' || way === 'sealed' || kind === 'dwarf') return null;
  const giant = kind === 'giant';
  if (way === 'left' && !giant) return null;
  // (What falls into the great hole glows: there, and only while there is gas to fall.)
  const spark = way === 'happening' || (way === 'hot' && !giant);
  if (spark && (giant || gas <= 0)) return null;
  const which: Ball = spark ? 'spark' : giant ? 'giant' : 'disc';
  const light = ballOf(which);
  const a = new Float32Array(HEARTS * 3);
  for (let i = 0; i < HEARTS; i += 1) {
    const h = light[i] * (spark ? gas : much);
    const s = (i + 0.5) / HEARTS;
    const edge = clamp01((1 - s * s) / (giant ? 0.9 : 0.35)) * (giant ? clamp01((1 - s * s) / 0.9) : 1);
    let [r, g, b] = [0, 0, 0];
    if (way === 'heat') {
      const v = 1.08 * bright(4.5 * h);
      const ink = mixed(inks.suns, inks.pale, clamp01(h / 22));
      [r, g, b] = [ink[0] * v, ink[1] * v, ink[2] * v];
    } else if (way === 'gases') {
      const v = 0.36 * bright(0.4 * h);
      [r, g, b] = [inks.grey[0] * v, inks.grey[1] * v, inks.grey[2] * v];
    } else if (way === 'left') {
      const v = 1.05 * bright(giant ? 9 * h : 2 * h);
      const t = (0.16 * (RAMP - 1)) | 0;
      [r, g, b] = [inks.left[t * 3] * v, inks.left[t * 3 + 1] * v, inks.left[t * 3 + 2] * v];
    } else if (way === 'hot' && giant) {
      // (A round one's gas is all in this: too hot and thin to fall together, so nothing is born of it.)
      const v = 0.85 * bright(1.6 * h);
      const ink = mixed(inks.thin, inks.dust, clamp01(h / 14));
      [r, g, b] = [ink[0] * v, ink[1] * v, ink[2] * v];
    } else {
      const v = (way === 'hot' ? 1.15 : 0.9) * bright((way === 'hot' ? 1.2 : 0.6) * h);
      const t = (clamp01(way === 'hot' ? 0.6 + 0.06 * h : 0.35 + 0.02 * h) * (RAMP - 1)) | 0;
      const row = way === 'hot' ? inks.heat : inks.fire;
      [r, g, b] = [row[t * 3] * v, row[t * 3 + 1] * v, row[t * 3 + 2] * v];
    }
    a[i * 3] = Math.min(255, r * BYTE) * edge;
    a[i * 3 + 1] = Math.min(255, g * BYTE) * edge;
    a[i * 3 + 2] = Math.min(255, b * BYTE) * edge;
  }
  return { a, reach: REACH[which], flat: giant ? 1 : 1.612 };
}

/* ------------------------------------------------------------------ what is round and far wider than the light */
/** The dark part's soft middle and how far it goes (`../seeing/weigh.ts` HALO: WEIGHT's own), in the galaxy's radius; so many steps by how near a line of sight passes; a sample every so many cells. */
const HALO = { core: 0.16, reach: 6 };
const WIDE = 512;
const COARSE = 4;
/** How much of it a line of sight has, by b / (b + 1): an exact sum along the line. */
const WIDELY = (() => {
  const a = new Float32Array(WIDE + 1);
  for (let i = 0; i < WIDE; i += 1) {
    const t = i / WIDE;
    const b = t / (1 - t);
    const q = Math.sqrt(b * b + HALO.core * HALO.core);
    a[i] = b >= HALO.reach ? 0 : (2 / q) * atan2Of(Math.sqrt(HALO.reach * HALO.reach - b * b), q);
  }
  return a;
})();
/** The lumps it is thick with: dealt by the galaxy's own number, as its suns are, each at its own place in space. */
export type Lump = { readonly x: number; readonly y: number; readonly z: number; readonly r: number; readonly much: number };
export function lumpsOf(seed: number, many = 34): Lump[] {
  let n = seed | 0;
  const luck = (): number => { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) + 0x6d2b79f5; n ^= n >>> 13; return ((Math.imul(n, 0x297a2d39) ^ (n >>> 16)) >>> 0) / 4294967296; };
  return Array.from({ length: many }, () => {
    const far = 0.75 + 3.1 * luck();
    const high = 2 * luck() - 1;
    const turn = luck() * TAU;
    const flat = Math.sqrt(1 - high * high) * far;
    const size = luck();
    return { x: flat * cosOf(turn), y: high * far, z: flat * sinOf(turn), r: 0.035 + 0.17 * size * size * size, much: 0.45 + 0.8 * luck() };
  });
}
/** The 4 x 4 pattern in twenty steps, over the ground: a cell for each of its places and each step of how much there is. */
export type Round = { readonly cells: Uint32Array };
export function roundIn(way: 'goo' | 'hot', inks: WayInks, ground: number, much = 1): Round {
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const cells = new Uint32Array(RAMP * 16);
  const [gr, gg, gb] = [ground & 255, (ground >>> 8) & 255, (ground >>> 16) & 255];
  for (let i = 0; i < RAMP; i += 1) {
    const t = i / (RAMP - 1);
    const ink: Ink = way === 'goo' ? [inks.dark[i * 3], inks.dark[i * 3 + 1], inks.dark[i * 3 + 2]] : inks.thin;
    const part = way === 'goo' ? 0.05 + 0.9 * t : 0.17 * t * much;
    for (let q = 0; q < 16; q += 1) {
      const s = Math.floor(part * 20 + (bayer[q] + 0.5) / 16) / 20;
      const [r, g, b] = [gr + (255 * ink[0] - gr) * s, gg + (255 * ink[1] - gg) * s, gb + (255 * ink[2] - gb) * s];
      cells[(i << 4) + q] = (0xff000000 | (Math.min(255, b) << 16) | (Math.min(255, g) << 8) | Math.min(255, r)) >>> 0;
    }
  }
  return { cells };
}
let coarse = new Float32Array(0);
/** It, over the whole picture (nothing is under it). `lumps`: none for the thin hot gas, which is even. */
export function drawRound(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, round: Round, lumps: readonly Lump[]): void {
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  const [ox, oy, oz] = [camera.x / unit, camera.y / unit, camera.z / unit];
  const [gw, gh] = [Math.ceil(w / COARSE) + 2, Math.ceil(h / COARSE) + 2];
  if (coarse.length !== gw * gh) coarse = new Float32Array(gw * gh);
  const inv = 1 / focal;
  const off2 = ox * ox + oy * oy + oz * oz;
  for (let j = 0; j < gh; j += 1) {
    const up = (h / 2 - j * COARSE) * inv;
    for (let i = 0; i < gw; i += 1) {
      const a = (i * COARSE - w / 2) * inv;
      const [dx, dy, dz] = [fx + a * rx + up * ux, fy + a * ry + up * uy, fz + a * rz + up * uz];
      const at = ox * dx + oy * dy + oz * dz;
      const near = at < 0 ? off2 - (at * at) / (dx * dx + dy * dy + dz * dz) : off2;
      const b = Math.sqrt(near > 0 ? near : 0);
      const n = (b / (b + 1)) * WIDE;
      const k = n | 0;
      coarse[j * gw + i] = WIDELY[k] + (WIDELY[k + 1] - WIDELY[k]) * (n - k);
    }
  }
  for (const p of lumps) {
    const [x, y, z] = [p.x - ox, p.y - oy, p.z - oz];
    const depth = x * fx + y * fy + z * fz;
    if (depth < 0.2) continue;
    const [X, Y] = [(w / 2 + ((x * rx + y * ry + z * rz) * focal) / depth) / COARSE, (h / 2 - ((x * ux + y * uy + z * uz) * focal) / depth) / COARSE];
    const r = Math.min(40, Math.max(1.2, (2.2 * p.r * focal) / depth / COARSE));
    for (let j = Math.max(0, Math.ceil(Y - r)); j < gh && j <= Y + r; j += 1) for (let i = Math.max(0, Math.ceil(X - r)); i < gw && i <= X + r; i += 1) {
      const d = 1 - ((i - X) * (i - X) + (j - Y) * (j - Y)) / (r * r);
      if (d > 0) coarse[j * gw + i] += 1.7 * p.much * d * d * d;
    }
  }
  // (How much there is, as it is drawn: half of the scale is a galaxy's own rim.)
  for (let i = 0; i < coarse.length; i += 1) { const v = coarse[i]; coarse[i] = (v / (v + 7)) * (RAMP - 1) * 1.3; }
  const { cells } = round;
  const step = 1 / COARSE;
  for (let y = 0; y < h; y += 1) {
    const j = (y / COARSE) | 0;
    const b = y * step - j;
    const row = (y & 3) << 2;
    for (let i = 0, x = 0; x < w; i += 1) {
      const n = j * gw + i;
      let v = coarse[n] + (coarse[n + gw] - coarse[n]) * b;
      const add = (coarse[n + 1] + (coarse[n + 1 + gw] - coarse[n + 1]) * b - v) * step;
      for (const end = Math.min(w, x + COARSE); x < end; x += 1, v += add) pixels[y * w + x] = cells[((v >= RAMP ? RAMP - 1 : v | 0) << 4) + row + (x & 3)];
    }
  }
}

/* ------------------------------------------------------------------ WHAT IS SEALED: a chart's marks */
export type Sealed = { readonly x: number; readonly y: number; readonly z: number; /** What it weighs against the great one (1). */ readonly weight: number; readonly great: boolean };
/**
 * Each hole a black disc in a thin rim, and each sun that went dark a single dot. THE RIM STANDS FOR WEIGHT, NOT SIZE (a true one would be far under a cell): its area goes
 * by the weight, down to the least ring one can see. Places in the galaxy's own one.
 */
export function drawSealed(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, holes: readonly Sealed[], shut: readonly Sealed[], inks: WayInks, ground: number): void {
  const [cx, cy, cz] = [camera.x / unit, camera.y / unit, camera.z / unit];
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  const ink = (i: Ink, much: number): number => {
    const [r, g, b] = [(ground & 255) + (255 * i[0] - (ground & 255)) * much, ((ground >>> 8) & 255) + (255 * i[1] - ((ground >>> 8) & 255)) * much, ((ground >>> 16) & 255) + (255 * i[2] - ((ground >>> 16) & 255)) * much];
    return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
  };
  // (From very far off the marks are no bigger than the galaxy has room for.)
  const whole = Math.min(9, 0.07 * (focal / Math.max(1e-6, Math.sqrt(cx * cx + cy * cy + cz * cz))));
  const at = (p: Sealed): [number, number] | null => {
    const [x, y, z] = [p.x - cx, p.y - cy, p.z - cz];
    const depth = x * fx + y * fy + z * fz;
    return depth < 0.01 ? null : [w / 2 + ((x * rx + y * ry + z * rz) * focal) / depth, h / 2 - ((x * ux + y * uy + z * uz) * focal) / depth];
  };
  const dot = ink(inks.shut, 0.5);
  if (whole > 3) for (const p of shut) {
    const s = at(p);
    if (s !== null && s[0] >= 0 && s[1] >= 0 && s[0] < w && s[1] < h) pixels[(s[1] | 0) * w + (s[0] | 0)] = dot;
  }
  const inside = ink([0, 0, 0], 1);
  for (const p of holes) {
    const s = at(p);
    if (s === null) continue;
    const r = p.great ? Math.max(1.6, whole) : Math.min(whole * 0.5, Math.max(whole > 4 ? 2.6 : 0, whole * Math.sqrt(p.weight)));
    if (r < 0.8) continue;
    const [X, Y] = [Math.floor(s[0]) + 0.5, Math.floor(s[1]) + 0.5];
    const rim = ink(inks.mark, p.great ? 0.95 : 0.68);
    const [out2, in2] = [r * r + 0.3, r > 1 ? (r - 1) * (r - 1) + 0.3 : 0];
    for (let y = Math.max(0, Math.floor(Y - r)); y <= Math.min(h - 1, Y + r); y += 1) for (let x = Math.max(0, Math.floor(X - r)); x <= Math.min(w - 1, X + r); x += 1) {
      const d2 = (x + 0.5 - X) * (x + 0.5 - X) + (y + 0.5 - Y) * (y + 0.5 - Y);
      if (d2 <= out2) pixels[y * w + x] = d2 > in2 ? rim : inside;
    }
  }
}
