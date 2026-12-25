/**
 * FLY THE LAND, what is there once its key is (`./fly-the-land.ts` sends for it): the page's own world, camera, sun and sky handed to the land's
 * drawer (`starfieldplus/terrain/round/`), and its picture laid into the page's through LAST HAND's door. It decides nothing of how the land looks.
 *
 * ONE PREPARED WORLD (`public/land/`, made by `Temp/fly-the-land/pack.cjs`): its squares and near things come as files, and the page opens over it. What isn't in the files,
 * and every other living world, is grown in two threads with what lies on it (THE RECORD, ALIVE: `terrain/grown/record-live.ts`) as it is asked for; until a square is there the coarser one it lies in is drawn: plainer, never missing.
 */
import { omegaDoor } from './cyclical/block-door';
import { galaxyMade, galaxySeed, makeAhead, rememberGalaxy, specOfDot, workAhead } from './cyclical/galaxies';
import { dive, galaxyValues, type OmegaState } from './cyclical/dive';
import { mix, pixel, type EngineEnv, type Palette } from './engine';
import { Book } from './fly-the-land-book';
import { CARE, lastHand, letGo } from './last-hand';
import type { HandSays, LandHand, LandKey } from './fly-the-land';
import { LandKeys, REACH, type HandPlace } from './fly-the-land-hand';
import { file, things as thingsOf } from './fly-the-land-file';
import type { Values } from './knobs';
import { bodiesOf } from './starfieldplus/layers';
import { goTo } from './starfieldplus/flights';
import { radiusOf, visitDistance } from './starfieldplus/framing';
import { renderSteps } from './starfieldplus/sim';
import { planetTurn } from './starfieldplus/step-ground';
import { simTime, type StarState, type TerrainView } from './starfieldplus/state';
import { dressSteps, globeFrame, type GlobeView } from './starfieldplus/terrain/globe';
import { AFAR, SAMPLES, cellsOf, drawAfar, fromDisc, type From } from './starfieldplus/terrain/round/afar';
import { sunHere } from './starfieldplus/sun-now';
import { AIR_BINS, AIR_LOW, airBin, makeAir } from './starfieldplus/terrain/atmosphere';
import { CAMERA_FROM, type TerrainCamera } from './starfieldplus/terrain/camera';
import { makeWorld, worldBasics, type World } from './starfieldplus/terrain/planet';
import { isGrown } from './starfieldplus/terrain/grown/pieces';
import { readPaper, type PaperHead, type SharesHead } from './starfieldplus/terrain/grown/record-file';
import type { Ingredients } from './starfieldplus/terrain/grown/record-helper';
import { RecordLand } from './starfieldplus/terrain/grown/record-live';
import { LAYERS, dig, type Layers } from './starfieldplus/terrain/round/bed';
import { finerOf } from './starfieldplus/terrain/round/finer';
import { Kept } from './starfieldplus/terrain/round/kept';
import { LandHelpers } from './starfieldplus/terrain/round/land-helper';
import { lookOf } from './starfieldplus/terrain/round/look';
import { Near, type Things } from './starfieldplus/terrain/round/near';
import { Round, tallAt, type Look, type Source } from './starfieldplus/terrain/round/round';
import { CORE, EDGE, FACES, RADIUS, SIDE, dot, nameOf, type Eye, type Square, type Three } from './starfieldplus/terrain/round/squares';
import { inLight, whiteUnder } from './starfieldplus/terrain/sun-hue';
import { HERE, STEPS, SUNLIGHT, airFrame, glowAt, glows, lit, sunlightAt } from './starfieldplus/terrain/sunair';
import { turnBody } from './starfieldplus/turns';

const N = SIDE * SIDE;

/* ---- The files. One is a number (how long its head is), the head as text, and a gzipped body: `Temp/round-ground/pack.cjs` says how squares lie in it. */
type Head = [name: string, lines: number, knots?: number, along?: number, skew?: number, over?: number];
type Place = { at: Three; height: number; yaw: number; sun: Three; world: { body: Parameters<typeof makeWorld>[0]; sun: { heat: number }; seed: number; age: number } };
/** The squares of one file, each made of its bytes when it is first asked for; null while the file is closed. */
function squaresIn(heads: readonly Head[], book: Book): Map<string, () => Square | null> {
  const M = heads.length, C = 34, out = new Map<string, () => Square | null>(), zig = (v: number): number => (v & 1 ? -(v + 1) / 2 : v / 2);
  let at = M * (N * 5 + C * C);
  const lines = heads.map(([, many]) => { const from = at; at += many * 8; return from; });
  const layers = heads.map(([, , knots]) => { const from = at; if (knots !== undefined) at += N * 9 + knots * 8; return from; });
  heads.forEach(([name, many, knots, along = 0, skew = 0, over = 0], m) => out.set(name, () => {
    const a = book.page(); if (a === null) return null; const b = new Uint8Array(a);
    const [l, f, i, j] = name.split('/').map(Number), q = ((2 / 4 ** l) * RADIUS) / CORE / 64, z = new Int32Array(N), h = new Float32Array(N), wet = new Uint8Array(N), W = 5 * M * N + m * C * C;
    for (let k = 0; k < N; k += 1) {
      const x = k % SIDE, y = (k - x) / SIDE;
      z[k] = zig(b[m * N + k] + b[(M + m) * N + k] * 256 + b[(2 * M + m) * N + k] * 65536) + (x ? z[k - 1] : 0) + (y ? z[k - SIDE] : 0) - (x && y ? z[k - SIDE - 1] : 0);
      h[k] = z[k] * q;
      const w = (c: number, r: number): number => b[W + Math.min(C - 1, r) * C + Math.min(C - 1, c)], u = Math.max(0, x - 1) / 4, v = Math.max(0, y - 1) / 4, c = u | 0, r = v | 0;
      wet[k] = (w(c, r) * (1 - u + c) + w(c + 1, r) * (u - c)) * (1 - v + r) + (w(c, r + 1) * (1 - u + c) + w(c + 1, r + 1) * (u - c)) * (v - r);
    }
    const L = new Float32Array(many * 6), r = (c: number, k: number): number => b[lines[m] + c * many + k];
    for (let k = 0; k < many; k += 1) { const x = r(0, k) + r(1, k) * 256, y = r(2, k) + r(3, k) * 256; L.set([x / 32 - 64, y / 32 - 64, (x + r(4, k) - 128) / 32 - 64, (y + r(5, k) - 128) / 32 - 64, 2 ** ((r(7, k) - 80) / 16), 2 ** (r(6, k) / 6)], k * 6); }
    const from = (3 * M + 2 * m) * N, S: Square = { l, f, i, j, h, kind: b.slice(from, from + N), cover: b.slice(from + N, from + 2 * N), wet, lines: L };
    if (knots === undefined) return S;
    const Y = layers[m], ends = Y + N * 9, of = Object.fromEntries(LAYERS.map((w) => [w, new Float32Array(N)])) as Pick<Layers, (typeof LAYERS)[number]>;
    of.top.set(h);
    (['soil', 'sand', 'gravel'] as const).forEach((w, c) => { let was = 0; for (let k = 0; k < N; k += 1) { was += zig(b[Y + c * N + k] + b[Y + (3 + c) * N + k] * 256); of[w][k] = was / 200; } });
    (['sun', 'wet', 'worn'] as const).forEach((w, c) => { let was = 0; for (let k = 0; k < N; k += 1) { was = (was + b[Y + (6 + c) * N + k]) & 255; of[w][k] = was / 255; } });
    S.layers = { ...of, knots: new Float64Array(a.slice(ends, ends + knots * 8)), along, skew, over, x0: 16, y0: 16, per: 1 };
    S.cut = new Float32Array(N); S.up = new Float32Array(N);
    dig(S.layers, SIDE, EDGE, S.h, S.cut, S.up);
    return S;
  }));
  return out;
}
/** What starts a thread, once it is known (`fly-the-land-boot.ts`; a Node check has none). */
let boot: typeof import('./fly-the-land-boot') | null = null;
/** So many bytes of squares are kept at once: those made of the files, finer ones made here, and those the helpers grow, all together. (What one stands before asks for some 75 MB of them.) */
const KEPT = 90e6;
/** Nobody has seen the land for so long (ms): all of it is let go (`rest`). */
export const REST = { after: 120_000, times: 0 };

/** The six coarsest squares. */
const ROOTS = [0, 1, 2, 3, 4, 5].map((f) => nameOf(0, f, 0, 0));

/** THE MAP of the files' squares (`map.bin`): inks and its own rivers on levels 2 and 3, how wide the cuts are that rivers lie in on levels 2 to 4. As `Temp/fly-the-land/pack.cjs` lays them. */
type MapHead = [name: string, inks: number, runs: number, cuts: number];
type OnMap = Pick<Square, 'paper' | 'courses' | 'cuts'>;
function mapIn(heads: readonly MapHead[], a: ArrayBuffer): (name: string) => OnMap | null {
  const b = new Uint8Array(a), where = new Map<string, { head: MapHead; ink: number; run: number; cut: number }>(); let ink = 0, run = 0, cut = 0;
  for (const head of heads) { where.set(head[0], { head, ink, run, cut }); ink += head[1] * N; run += head[2] * 9; cut += head[3]; }
  return (name) => {
    const w = where.get(name); if (w === undefined) return null; const [, inks, many, cuts] = w.head, out: OnMap = {};
    if (inks === 1) {
      out.paper = b.slice(w.ink, w.ink + N); const from = ink + w.run, c = new Float32Array(many * 5), at = (k: number, q: number): number => (b[from + q * 2 * many + k] + b[from + (q * 2 + 1) * many + k] * 256) / 32 - 64;
      for (let k = 0; k < many; k += 1) c.set([at(k, 0), at(k, 1), at(k, 2), at(k, 3), 2 ** (b[from + 8 * many + k] / 5)], k * 5); out.courses = c;
    }
    if (cuts > 0) out.cuts = Float32Array.from(b.subarray(ink + run + w.cut, ink + run + w.cut + cuts), (v) => (v === 0 ? 0 : 2 ** ((v - 80) / 16)));
    return out;
  };
}

/** The square of level 8 a finer one lies in; any other itself. */
const rootOf = (name: string): string => { const l = Number.parseInt(name, 10); if (l <= 8) return name; const [, f, i, j] = name.split('/').map(Number), d = 4 ** (l - 8); return nameOf(8, f, Math.floor(i / d), Math.floor(j / d)); };

/** The land as the drawer asks for it: out of the files, else grown, and under them made finer. How many it holds is bounded: the oldest go first, and are made again. */
export class Files implements Source {
  private packed = new Map<string, () => Square | null>();
  private readonly books: Book[] = [];
  private readonly made = new Kept(KEPT, null, (n) => this.deep?.needs(n) === true);
  /** What isn't in the files: made as it is asked for, its record with it. A level comes in whole there. */
  private deep: RecordLand | null = null;
  /** What lies on the files' squares beside their land, for the map. */
  private readonly lies: ((name: string) => OnMap | null)[] = [];
  /** How often a square was opened from a file, or made finer here. */
  private opened = 0;
  get told(): { grown: number; asked: number; opened: number } { return { grown: this.deep?.told.came ?? 0, asked: this.deep?.told.want ?? 0, opened: this.opened }; }
  get failed(): string | null { return this.deep?.failed ?? null; }
  add(heads: readonly Head[], f: { body: ArrayBuffer; unpack: () => Promise<ArrayBuffer> }): void { const book = new Book(f.body, f.unpack); this.books.push(book); for (const [n, make] of squaresIn(heads, book)) this.packed.set(n, make); }
  /** Files nobody reads any more are closed, and helpers nobody wants anything of end. True: the land stood still, and a helper was started afresh. */
  tidy(after?: number): boolean { if (!this.spoken && this.foot !== null) this.ask([]); this.spoken = false; for (const b of this.books) b.tidy(after); return this.deep?.tidy(after) === true; }
  map(of: (name: string) => OnMap | null): void { this.lies.push(of); }
  /** From now on the rest is grown, by two threads. `shares`: what the prepared world's own record begins with; null: told from above. */
  grow(world: Ingredients, shares: { head: SharesHead; body: ArrayBuffer } | null): void { if (this.deep === null && boot !== null) this.deep = new RecordLand(world, shares, { get: (l, f, i, j) => this.filed(nameOf(l, f, i, j)), ask: () => undefined }, boot.startRecord, 2, undefined, this.made); }
  end(): void { this.deep?.end(); this.deep = null; this.made.clear(); }
  /** One of the files' own. */
  private filed(name: string): Square | null {
    const pack = this.packed.get(name); if (pack === undefined) return null; const had = this.made.get(name); if (had !== null) return had; const S = pack(); if (S === null) return null; this.opened += 1;
    for (const of of this.lies) { const on = of(name); if (on !== null) Object.assign(S, on); }
    return this.made.set(name, S);
  }
  get(l: number, f: number, i: number, j: number): Square | null {
    const name = nameOf(l, f, i, j); if (l <= 8) return this.deep === null || this.packed.has(name) ? this.filed(name) : this.deep.get(l, f, i, j);
    const had = this.made.get(name); if (had !== null) return had;
    const up = this.get(l - 1, f, i >> 2, j >> 2); if (up === null) return null; this.opened += 1; return this.made.set(name, finerOf(up, i, j));
  }
  /** What is wanted now, the first the most. */
  ask(names: readonly string[]): void {
    this.spoken = true; if (this.foot !== null && !names.includes(this.foot)) names = [...names, this.foot];
    // (Another world's six coarsest squares before all else, seen or not: with them comes its small sheet.)
    if (!this.told_) { this.told_ = this.packed.size > 0 || this.deep?.has(ROOTS[5]) === true; if (!this.told_) names = [...ROOTS, ...names.filter((n) => !ROOTS.includes(n))]; }
    // (What a file has is never grown: closed, it is there again in a moment.)
    this.deep?.ask(names.filter((n) => !this.packed.has(rootOf(n))));
  }
  private told_ = false;
  /**
   * THE SQUARE THE FALL WAITS FOR: the next finer one under whoever would go lower (`null`: nobody waits). The picture asks only for what it shows, and to itself it may be fine enough, or look elsewhere: then the eye waited for a square nobody had asked for, for good.
   */
  private foot: string | null = null;
  /** Whether the picture has asked for anything since the last one. */
  private spoken = false;
  waitsAt(p: Three | null): void { this.foot = p === null ? null : this.under(p, Math.min(8, this.finest(p) + 1)); }
  /** The square of a level a place lies in. */
  private under(p: Three, l: number): string {
    let f = 0, top = -1; FACES.forEach((F, k) => { const d = dot(p, F.slice(0, 3)); if (d > top) { top = d; f = k; } });
    const F = FACES[f], t = 4 ** l, at = (n: number): number => Math.min(t - 1, Math.floor(((dot(p, F.slice(n, n + 3)) / top + 1) / 2) * t)); return nameOf(l, f, at(3), at(6));
  }
  /** The finest level there is of a place. */
  finest(p: Three): number {
    let f = 0, top = -1;
    FACES.forEach((F, k) => { const d = dot(p, F.slice(0, 3)); if (d > top) { top = d; f = k; } });
    const F = FACES[f], x = (dot(p, F.slice(3, 6)) / top + 1) / 2, y = (dot(p, F.slice(6, 9)) / top + 1) / 2;
    for (let l = 8; l > 0; l -= 1) { const t = 4 ** l, name = nameOf(l, f, Math.min(t - 1, Math.floor(x * t)), Math.min(t - 1, Math.floor(y * t))); if (this.packed.has(name) || this.deep?.has(name)) return l; }
    return 0;
  }
  /** How high the ground is at a way from the middle (metres), by the finest square there of level `most` or coarser. */
  height(p: Three, most: number): number {
    let f = 0, top = -1;
    FACES.forEach((F, k) => { const d = dot(p, F.slice(0, 3)); if (d > top) { top = d; f = k; } });
    const F = FACES[f];
    for (let l = most; l >= 0; l -= 1) {
      const t = 4 ** l, a = ((dot(p, F.slice(3, 6)) / top + 1) / 2) * t, b = ((dot(p, F.slice(6, 9)) / top + 1) / 2) * t, i = Math.min(t - 1, Math.floor(a)), j = Math.min(t - 1, Math.floor(b)), S = this.get(l, f, i, j);
      if (S === null) continue;
      const u = (a - i) * CORE + EDGE, v = (b - j) * CORE + EDGE, c = u | 0, r = v | 0, x = u - c, y = v - r, k = r * SIDE + c;
      return (S.h[k] * (1 - x) + S.h[k + 1] * x) * (1 - y) + (S.h[k + SIDE] * (1 - x) + S.h[k + SIDE + 1] * x) * y;
    }
    return 0;
  }
}

/* ---- Its light: the bench's own reading of the site's sky and evening (`Temp/round-ground/sky.cjs`, `hour.cjs`). */
const DEPTH = 0.85, clamp = (v: number): number => Math.min(1, Math.max(0, v)), lerp = (a: number, b: number, t: number): number => a + (b - a) * t, parts = (c: number): Three => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
const lum = (c: number): number => { const [r, g, b] = parts(c); return 0.3 * r + 0.59 * g + 0.11 * b; };
const asBright = (c: number, like: number): number => { const k = lum(like) / Math.max(1, lum(c)), [r, g, b] = parts(c).map((v) => Math.min(255, Math.round(v * k))); return pixel(r, g, b); };
/** The light with the sun toward `sun` (east, north, up), and the sky low down toward a way round. */
function light(palette: Palette, sun: Three, heat: number, thick: number) {
  const pure = palette.white ?? pixel(255, 255, 255), black = pixel(0, 0, 0), white = whiteUnder(pure, heat), ink = inLight(pixel(255, 244, 226), heat), air = makeAir(palette, pixel(112, 158, 66), ink, Math.max(0.02, thick), 0.02, 'temperate'), mu = sun[2];
  const bin = (a: ArrayLike<number>): number => a[Math.max(0, Math.min(AIR_BINS - 1, (((mu - AIR_LOW) / (1 - AIR_LOW)) * (AIR_BINS - 1)) | 0))], colour = bin(air.colour), own = air.sky[airBin(mu)], strong = 0.25 + 0.75 * DEPTH;
  const topInk = mix(colour, air.night, 0.2), plain = mix(mix(colour, own, 0.6), white, 0.4), lowInk = mix(plain, asBright(own, plain), 0.4 * clamp(mu * 4)), day = Math.max(bin(air.light), mu >= 0 ? 0.5 : 0), lift = 0.06 + 0.14 * DEPTH, bright = lift + (1 - lift) * day, pale = 0.4 * bin(air.light), twilight = Math.max(0.02, thick) * Math.max(0, 1 - Math.abs(mu) / 0.3);
  airFrame({ suns: [{ x: sun[0], y: sun[1], z: sun[2], ink, lit: 1 }], up: [0, 0, 1], pole: [0, 1, 0], dip: 0, cam: [0, 0, 0, 0, -1, 0, 0, 0, -1, 1, 0, 0], camK: 0.4, depth: DEPTH, dusty: false, within: 1, seed: 1, sky: air.sky[AIR_BINS - 1], dusk: air.dusk, white, plain: false, unseen: false });
  const there = { ink: 0, strength: 0, red: 0 };
  sunlightAt(SUNLIGHT[0], mu, there);
  const at = (x: number, y: number, z: number, dither: number): number => {
    const down = (1 - z) ** 3, sd = x * sun[0] + y * sun[1] + z * sun[2], to = sd > 0 ? sd * sd * down : 0, f = Math.min(STEPS, Math.floor(strong * (bright * (0.55 + 0.45 * down) + pale * down + twilight * to * 1.2) * STEPS + dither));
    if (f <= 0) return black;
    let c = mix(topInk, lowInk, down); const warm = Math.min(1, twilight * to * 1.6);
    if (warm > 0.02) c = mix(c, air.dusk, warm);
    if (f < STEPS) c = mix(black, c, f / STEPS);
    HERE[0] = glows() > 0 ? glowAt(0, x, y, z) : 0;
    return lit(c, dither);
  };
  const low = (w: number): Three => { const o: Three = [0, 0, 0]; for (let m = 0; m < 16; m += 1) parts(at(Math.cos(w) * 0.9995, Math.sin(w) * 0.9995, 0.03, (m + 0.5) / 16)).forEach((v, c) => { o[c] += v / 255 / 16; }); return o; };
  const mid = [0, 1, 2].map((c) => lerp(parts(topInk)[c], parts(lowInk)[c], 0.5) / 255), top = Math.max(...mid);
  return { low, light: { sun: 0.9 * there.strength, sky: lerp(0.44, 0.45, clamp(mu / 0.35)) * (thick > 0 ? 1 : 0.35), sunInk: (thick > 0 ? parts(there.ink).map((v) => v / 255) : [1, 1, 1]) as Three, skyInk: mid.map((v) => lerp(1, v / top, 0.55)) as Three } };
}
const NOON: Three = [Math.sin(215 * (Math.PI / 180)) * Math.cos(34 * (Math.PI / 180)), Math.cos(215 * (Math.PI / 180)) * Math.cos(34 * (Math.PI / 180)), Math.sin(34 * (Math.PI / 180))];
/** East and north at a place, as the drawer has them. */
const frameAt = (q: Three): [Three, Three] => { const l = Math.hypot(q[0], q[2]) || 1e-9, e: Three = [q[2] / l, 0, -q[0] / l]; return [e, [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]]]; };
function lookAt(palette: Palette, q: Three, sun: Three, way: Three, heat: number, thick: number): Look {
  const [e, n] = frameAt(q), noon = light(palette, NOON, heat, thick).light, now = light(palette, [dot(sun, e), dot(sun, n), dot(sun, q)], heat, thick), none: Three = [0, 0, 0], round: Three = [0, 0, 0];
  for (let k = 0; k < 24; k += 1) now.low((k / 24) * 2 * Math.PI).forEach((v, c) => { round[c] += v / 24; });
  return lookOf({ heat, sun, light: now.light, noon, there: thick > 0 ? now.low(Math.atan2(dot(way, n), dot(way, e))) : none, round: thick > 0 ? round : none, air: { thick } });
}

/* ---- The hand. */
/** On a world that isn't the prepared one: where one is when one first comes low over its land. (Nothing done there is kept: a world of this galaxy has no name that will still be its own tomorrow.) */
const handPlace = (land: Files, eye: Eye): HandPlace => { const l = Math.hypot(...eye.at), at: Three = [eye.at[0] / l, eye.at[1] / l, eye.at[2] / l]; return { at, high: land.height(at, 8), name: '' }; };
/** Milliseconds of a picture that may go to finding the prepared world. */
const SLICE = 12;
type Turn = readonly [Three, Three, Three];
const turned = (Q: Turn, x: number, y: number, z: number): Three => [Q[0][0] * x + Q[0][1] * y + Q[0][2] * z, Q[1][0] * x + Q[1][1] * y + Q[1][2] * z, Q[2][0] * x + Q[2][1] * y + Q[2][2] * z];
const back = (Q: Turn, v: Three): Three => [0, 1, 2].map((c) => Q[0][c] * v[0] + Q[1][c] * v[1] + Q[2][c] * v[2]) as Three;
const unit = (v: Three): Three => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: Three, b: Three): Three => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** On foot: the lowest the eye comes over the ground (metres), and below which height the keys are steps. */
const STAND = 1.7, FOOT = 12;
/** THE FALL WAITS FOR ITS LAND: no lower than so many samples of the finest square there is of the place under one. (Lower, one would stand beside walls between fine land and coarse.) */
const WAITS = 9;
/** What the check and the films read, and may hold still. */
export const SEEN: { eye: Eye | null; look: Look | null; round: Round | null; files: Files | null; camera: TerrainCamera | null; land: boolean; pictures: number; failed: string | null; dt: number | null; /** How much of the new land has come over today's. */ come: number; /** The hand's keys. */ hands: LandKeys | null; /** A WORLD FROM AFAR: how the ball stood, how many cells wide to a side, its light. */ afar: { d: From; r: number; look: Look } | null } = { eye: null, look: null, round: null, files: null, camera: null, land: false, pictures: 0, failed: null, dt: null, come: 0, hands: null, afar: null };

export function makeHand(key: LandKey, say: (words: string) => void, line: (says: HandSays) => void = () => undefined): LandHand {
  CARE.soft = key === 'soft';
  // THE HAND (`./fly-the-land-hand.ts`): its keys are asked here, before a picture is made ready and after it is drawn, and nowhere else.
  const hands = (SEEN.hands = new LandKeys(line, () => boot?.startWater ?? null)); let pointer: { x: number; y: number } | null = null, where: HandPlace | null = null;
  const drawn = (gl: WebGL2RenderingContext, drawer: Round, it: Eye): void => {
    const own = on === prepared; if (where === null && source !== null) where = own ? (place === null ? null : { at: place.at, high: place.height, name: 'the prepared world' }) : (it.up ?? 0) < REACH ? handPlace(source, it) : null;
    // (WHAT ROCKS ARE DRAWN WITH IS MADE FROM ORBIT ON, a bite at a time: as soon as the land lies there, and long before anybody comes to rest over it.)
    if (ready && come >= 1) drawer.readyRocks(gl);
    if (ready && source !== null && where !== null) hands.step(gl, drawer, source, it, gone, where, !own || drawer.near !== null, pointer);
    drawer.prepare(gl, it, gone); drawer.draw(gl, it); if (ready) hands.draw(gl, it);
  };
  const SAME: Turn = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  /** The new land comes over today's by the patch: how much of it there is (0 to 1), and which cells go first. */
  /**
   * THE CARD IS NEVER ASKED FOR A SECOND PICTURE before it has drawn the first, until the land is shown: whatever a program needs at its first use is then done while the small ball is still there, and nobody waits for it. True: it has nothing left to do
   * (and if what it drew was the whole land, that is ready).
   */
  let fence: { gl: WebGL2RenderingContext; sync: WebGLSync; whole: boolean } | null = null;
  const rested = (): boolean => { if (fence === null) return true; const { gl, sync, whole } = fence; if (gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED && !gl.isContextLost()) return false; gl.deleteSync(sync); fence = null; if (whole) { ready = true; say('THE NEW GROUND'); } return true; };
  const drew = (drawer: Round): void => { if (drawer.drawn.length > 0) since += 1; const { card } = CARE, sync = card?.fenceSync(card.SYNC_GPU_COMMANDS_COMPLETE, 0) ?? null; if (card !== null && sync !== null) { card.flush(); fence = { gl: card, sync, whole: since > 0 && (drawer.told.waiting === 0 || since > 60) }; } };
  let opening: Generator<void, OmegaState> | null = null;
  let come = 0; const patches = makePatches();
  let files: Files | null = null, place: Place | null = null, prepared: World | null = null, Q: Turn = SAME, landed = false, dead = false, opened = false;
  // The world whose land the card draws, its land and its drawer: one at a time. (The one before is let go; the prepared one's files are kept.)
  let on: World | null = null, source: Files | null = null, round: Round | null = null, since = 0;
  let eye: Eye | null = null, owes = false, ready = false, ground = NaN, last = 0, steered = true, aimed = NaN, asked = NaN, lookFor: { sun: Three; at: Three; way: Three; look: Look } | null = null, heat = 0.4;
  const give = (why: string): void => { if (dead) return; dead = true; SEEN.failed = why; SEEN.land = false; hands.end(); round?.helpers?.end(); files?.end(); source?.end(); round = null; say(`${why}: TODAY'S GROUND`); };
  /** A WORLD FROM AFAR: the small sheet of the prepared world (`small.bin`: it comes first, some 20 KB, and the page opens with it). */
  let sheet: Uint16Array | null = null;
  /** ...and of any other living world one has gone to: its helpers make it with level 0. */
  const sheets = new WeakMap<World, Uint16Array>(), sheetOf = (w: World): Uint16Array | null => (w === prepared ? sheet : (sheets.get(w) ?? null)), warmOf = (w: World): number => (w === prepared ? heat : (w.sunHeat ?? 0.4)), turnOf = (w: World): Turn => (w === prepared ? Q : SAME);
  const load = async (): Promise<void> => {
    say('THE NEW GROUND IS COMING');
    const small = await file('small.bin'); if (small.body.byteLength !== SAMPLES * 2) throw new Error('small.bin is another sheet');
    sheet = new Uint16Array(small.body); place = (JSON.parse(small.head) as { place: Place }).place;
    await fetchLand();
  };
  /** Its land and all that stands on it: once at the beginning, and again when somebody comes back to it after `rest`. */
  let coming = false;
  const fetchLand = async (): Promise<void> => { coming = true; try { await bring(); } finally { coming = false; } };
  const bring = async (): Promise<void> => {
    const [first, inks, onMap] = await Promise.all([file('ball.bin'), file('paper.bin'), file('map.bin')]), told = JSON.parse(first.head) as { place: Place; heads: Head[]; more: string[]; things: string; shares: string };
    const { body, sun, seed, age } = told.place.world, all = (files = new Files()), paper = readPaper(JSON.parse(inks.head) as PaperHead, inks.body);
    all.map((name) => { const [l, f, i, j] = name.split('/').map(Number); return l < 2 ? paper(l, f, i, j) : null; }); all.map(mapIn((JSON.parse(onMap.head) as { heads: MapHead[] }).heads, onMap.body));
    all.add(told.heads, first);
    void import('./fly-the-land-boot').then((its) => { boot = its; }, () => undefined); // (no threads: what is in the files, and no other world)
    for (const name of told.more) { const f = await file(name); all.add((JSON.parse(f.head) as { heads: Head[] }).heads, f); }
    const s = await file(told.shares); if (!dead) all.grow({ body: { ...body, locked: false }, sun, seed, age }, { head: JSON.parse(s.head) as SharesHead, body: s.body });
    // (Made ready in a thread of its own; where there is none, here.)
    const near = await new Promise<Things | null>((ok) => { if (boot === null) return ok(null); const t = boot.startThings(), end = (m: Things | null): void => { t.terminate(); ok(m); }; t.onmessage = (e: MessageEvent<Things | null>) => end(e.data); t.onerror = (e) => { e.preventDefault(); end(null); }; t.postMessage(told.things); });
    waiting = things = new Near(near ?? (await thingsOf(told.things)));
  };
  let waiting: Near | null = null, things: Near | null = null;
  const clock = makeClock(say);
  const failed_ = (e: unknown): void => give(place === null ? `THE NEW GROUND DID NOT COME (${e instanceof Error ? e.message : String(e)})` : 'NOT ALL OF THE NEW GROUND CAME');
  load().catch(failed_);
  /**
   * NOBODY HAS SEEN IT for two minutes of the sky's own time: all of it goes, here, in its helpers and on the card. What stays is the small ball, which stands in for it as on the first visit until the land is there again.
   * (A page in the background has no time of its own, so there it rests as it is.)
   */
  let unseen = 0, stepped = 0;
  const rest = (): void => {
    hands.end(); where = null; // (The hand holds the drawer, and a thread for the water: both go. What was done comes back out of the browser's store.)
    round?.helpers?.end(); round?.lost(); if (source !== files) source?.end(); files?.end(); letGo(); REST.times += 1; unseen = 0;
    round = null; on = null; source = files = null; waiting = things = null; ready = false; owes = false; since = come = 0; fence = null; eye = null; lookFor = null; ground = NaN; empty = null; bytes = new Uint8Array(0);
    Object.assign(SEEN, { eye: null, round: null, files: null, land: false, come: 0 });
  };

  /** The page opened over the prepared world: a galaxy in the middle of its life, a temperate world of one sun in it, and the camera where the ground's own takes over.
   * A SLICE A PICTURE: to look for it all at once took a second and a half, and the sky stood still. So it says `yield` wherever it may be put down, and the sky that was there goes on meanwhile. */
  const open = function* (shown: OmegaState, values: Values, env: EngineEnv, palette: Palette, p: Place): Generator<void, OmegaState> {
    // (The same universe as the sky that is seen, with a camera of its own: nobody sees it being looked through.)
    const again = (): OmegaState => ({ ...shown, cosmos: { ...shown.cosmos, root: { ...shown.cosmos.root } } }), { matter } = shown.cosmos.cycle;
    // (One galaxy after another until there is such a world, its sun alight.)
    for (let dot_ = Math.floor(matter.n / 5), tries = 0; dot_ < matter.n && tries < 12; dot_ += 1) {
      if (shown.cosmos.rails.matterIn[dot_] === 1) continue;
      tries += 1; const state = again();
      // (Its galaxy made ahead, a piece at a time, as the page's own way in has it.)
      const { cosmos } = state, seed = galaxySeed(cosmos.u, cosmos.n, matter, dot_); rememberGalaxy(seed, specOfDot(cosmos.cycle, matter, dot_, seed));
      while (!galaxyMade(seed)) { makeAhead(seed); workAhead(SLICE / 2, () => performance.now()); yield; }
      dive(state, dot_, values, { ...env, still: true }); yield;
      const galaxy = state.galaxy; if (galaxy === null) continue;
      for (let n = 0; n < 240 && sunHere(galaxy, 0) === null; n += 1) { omegaDoor.step(state, values, env); yield; } // (its suns' lives are worked out a little a step)
      const gv = galaxyValues(state, values), all = bodiesOf(galaxy.systems); let best: { k: number; p: number } | null = null, least = Infinity;
      galaxy.systems.slice(0, Math.min(200, Math.round(Number(gv.systems) || 200))).forEach((s, k) => {
        if (all[k].suns.length !== 1 || sunHere(galaxy, k)?.state !== 'shining') return;
        for (const b of all[k].bodies) { if (b.moon !== -1 || b.air <= 0 || s.planets[b.planet] === undefined) continue; const w = worldBasics(b, all[k].suns[0]); if (w.kind !== 'temperate') continue; const off = Math.abs(w.thick - 0.8) + Math.abs(all[k].suns[0].heat - 0.4); if (off < least) { least = off; best = { k, p: b.planet }; } }
      });
      if (best === null) continue;
      yield; const over = settle(state, galaxy, gv, all[(best as { k: number }).k].suns[0].heat, best, p); yield;
      patches.ready(env.w, env.h); yield;
      if (prepared !== null) yield* dressSteps(galaxy.terrain, prepared);
      // (Its first picture drawn beforehand where nobody sees it, in pieces: all that is worked out once for a galaxy and a world is there then.)
      const unseen = new Uint32Array(env.w * env.h); for (let n = 0; n < 3; n += 1) { omegaDoor.step(over, values, env); yield; yield* renderSteps(galaxy, galaxyValues(over, values), unseen, palette, env); yield; }
      return over;
    }
    throw new Error('no such world this hour');
  };
  const settle = (state: OmegaState, galaxy: StarState, gv: Values, sunHeat: number, { k, p: n }: { k: number; p: number }, p: Place): OmegaState => {
    const body = turnBody(galaxy.systems, k, n);
    // (Its face to its sun: the day stands at the prepared hour. The world is the prepared one.)
    if (body !== undefined) Object.assign(body, { locked: true, axis: 0, spin: 0 });
    // (And its year stands with its day: it ran round its sun in some seconds, always that face to it, and from out in the sky, where one doesn't ride along, it whirled away as one left.)
    const orbit = galaxy.systems[k].planets[n], still = orbit.n * 1e-9; orbit.m0 += (orbit.n - still) * simTime(galaxy); orbit.n = still;
    prepared = { ...makeWorld({ ...p.world.body, locked: false }, p.world.sun, p.world.seed, p.world.age), spin: 0, axis: 0 };
    galaxy.terrain.worlds.set(`${k}:${n}:-1`, prepared); heat = sunHeat;
    goTo(galaxy, k, gv, n);
    const visit = galaxy.visit; if (visit === null) throw new Error('nowhere');
    visit.arrive = 1;
    const room = Number.isNaN(galaxy.aim.r) ? Math.min(galaxy.w, galaxy.h) / 2 : galaxy.aim.r;
    visit.zoom = visit.shown = (CAMERA_FROM * 0.99 * radiusOf(galaxy, visit, gv)) / Math.max(1e-9, visitDistance(galaxy, visit, gv, room, 1));
    return state;
  };
  /** The ground's camera as it is taken over, put over the landing. The land is turned under the page's world so that the sun stands there as the prepared place has it. */
  const overLanding = (t: TerrainView, sun: Three, p: Place, sky: ArrayLike<number>): void => {
    // (How far round the line to the sun is free: so that the camera stands as near the sky's level as it can. Over the sky's pole the orbit, which holds a world upright, couldn't take over from where the ground's camera is, and rolling out the ball left the picture.)
    const m = dot(p.sun, p.at), k = Math.sqrt(Math.max(0, 1 - m * m)), a = unit(Math.abs(sun[1]) < 0.9 ? cross(sun, [0, 1, 0]) : cross(sun, [1, 0, 0])), b = cross(sun, a); let over_g: Three = [t.c.g[0], t.c.g[1], t.c.g[2]], least = Infinity;
    for (let n = 0; n < 360; n += 1) { const w = (n * Math.PI) / 180, g = [0, 1, 2].map((c) => sun[c] * m + k * (a[c] * Math.cos(w) + b[c] * Math.sin(w))) as Three, steep = Math.abs(sky[3] * g[0] + sky[4] * g[1] + sky[5] * g[2]) - 0.02 * dot(g, [t.c.g[0], t.c.g[1], t.c.g[2]]); if (steep < least) { least = steep; over_g = g; } }
    // (Both suns' ways, and with each the camera's place and the landing: two frames, laid on one another.)
    const f = (s: Three, g: Three): Turn => { const c = unit(cross(s, g)); return [s, c, cross(s, c)]; }, A = f(sun, over_g), B = f(p.sun, p.at);
    Q = [0, 1, 2].map((r) => [0, 1, 2].map((c) => B[0][r] * A[0][c] + B[1][r] * A[1][c] + B[2][r] * A[2][c]) as Three) as unknown as Turn;
    aimAt(t.c, p); t.c.g.set(t.c.gAim); t.c.t.set(t.c.tAim); t.c.gVel.fill(0); t.c.tVel.fill(0); t.c.user = t.c.userAim = t.c.userVel = 0; // (the orbit's own tilt was of the way it came)
    t.sun = null; aimed = t.c.lhAim; steered = true;
  };
  const aimAt = (c: TerrainCamera, p: Place): void => { const [e, n] = frameAt(p.at); c.gAim.set(back(Q, p.at)); c.tAim.set(back(Q, [0, 1, 2].map((k) => Math.cos(p.yaw) * e[k] + Math.sin(p.yaw) * n[k]) as Three)); };

  /** Another world's land from now on. */
  const over_ = (w: World, look: Look): Round => {
    // (The other world's drawer goes with all it had on the card: only forgotten, it lay there till the browser cleared up.)
    if (round !== null) { round.helpers?.end(); round.lost(); letGo(); } hands.end(); where = null;
    if (source !== files) source?.end();
    on = w; ready = false; since = 0; come = 0; fence = null; ground = NaN; steered = w === prepared && steered;
    source = w === prepared ? files : new Files(); if (source !== null && source !== files) source.grow({ made: w }, null);
    const made = new Round(source as Files, look);
    if (boot !== null && source !== null) made.helpers = new LandHelpers(source, boot.startLand);
    if (w === prepared) waiting = things;
    return made;
  };

  /* ---- A WORLD FROM AFAR (`terrain/round/afar.ts`): how it stands before one, and who draws it. */
  const own = new Float64Array(9);
  /** The eye before it, in the land's own frame. */
  const before = (view: Pick<GlobeView, 'cx' | 'cy' | 'r' | 'away' | 'lx' | 'ly' | 'lz' | 'spin' | 'tilt' | 'frame' | 'camera' | 'fovHalf'>, Q: Turn): From => {
    const M = view.frame ?? globeFrame(view.spin, view.tilt, own), sun = turned(Q, ...unit([0, 1, 2].map((r) => M[r * 3] * view.lx + M[r * 3 + 1] * view.ly + M[r * 3 + 2] * view.lz) as Three)), b = view.camera;
    if (b !== undefined) return { at: turned(Q, b.px, b.py, b.pz), right: turned(Q, b.rx, b.ry, b.rz), down: turned(Q, b.dx, b.dy, b.dz), ahead: turned(Q, b.fx, b.fy, b.fz), cell: Math.tan(view.fovHalf ?? 0.5) / view.r, cx: view.cx, cy: view.cy, sun };
    const T = new Float64Array(9); for (let c = 0; c < 3; c += 1) turned(Q, M[c], M[3 + c], M[6 + c]).forEach((v, r) => { T[r * 3 + c] = v; });
    return fromDisc(view.cx, view.cy, view.r, view.away, T, sun);
  };
  /** Its light as the card has it, for the place under one. (A look is made anew only where it would be another.) */
  const lookNow = (g: Three, sun: Three, way: Three, palette: Palette, warm: number, thick: number): Look => {
    const k = lookFor; if (k !== null && dot(k.sun, sun) >= 0.9999995 && dot(k.at, g) >= 0.99999 && dot(k.way, way) >= 0.9998) return k.look;
    lookFor = { sun, at: g, way, look: lookAt(palette, g, sun, way, warm, thick) }; return lookFor.look;
  };
  /**
   * For which place the light is told, so many radii off: near, the one under one (there the evening is the evening). From afar one sees a world, not a place: then for one the sun stands well over, on the way from there toward the sun,
   * or a ball seen from its evening side would lie in the evening's light all over. From one to the other evenly, by how high one is: from 1,500 km on, wholly at 9,000.
   */
  const litOver = (g: Three, sun: Three, away: number): Three => {
    const x = Math.min(1, Math.max(0, Math.log(((away - 1) * RADIUS) / 1.5e6) / Math.log(6))), s = dot(g, sun), to = s + (Math.max(s, NOON[2]) - s) * x * x * (3 - 2 * x); if (to <= s) return g;
    const aside = [0, 1, 2].map((c) => g[c] - s * sun[c]) as Three, l = Math.hypot(...aside) || 1, k = Math.sqrt(1 - to * to) / l; return [0, 1, 2].map((c) => sun[c] * to + aside[c] * k) as Three;
  };
  /** How the ball stood when it was last drawn, and the colour it is a point of then; how large it is drawn out of sight for that. */
  const stands = new WeakMap<World, { stood: Pick<GlobeView, 'r' | 'away' | 'lx' | 'ly' | 'lz' | 'spin' | 'tilt' | 'frame' | 'palette'>; point: number | null }>(), POINT = 3; // (as large as it was last seen as a ball)
  let empty: ImageData | null = null, bytes = new Uint8Array(0);
  /** THE CARD'S OWN BALL, at its turn among the things of the page: what the card has drawn is read back into the page's cells, so what lies before it is drawn over it. False: there is no card, or its land isn't laid yet. */
  const byCard = (world: World, d: From, look: Look, r: number, pixels: Uint32Array, w: number, h: number): boolean => {
    unseen = 0; if (world === prepared && files === null) { if (!coming) fetchLand().catch(failed_); return false; }
    if (world !== on || round === null) round = over_(world, look);
    const drawer = round, up = (Math.hypot(...d.at) - 1) * RADIUS, aside = (d.cx - w / 2) * d.cell, below = (d.cy - h / 2) * d.cell; drawer.look = look;
    if (drawer.helpers === null && boot !== null && source !== null) drawer.helpers = new LandHelpers(source, boot.startLand);
    // (The ball stands where it stands: an eye that looks aside by just so much, to a part of a cell.)
    const lean = (v: Three, by: number): Three => [v[0] - by * d.ahead[0], v[1] - by * d.ahead[1], v[2] - by * d.ahead[2]], it: Eye = { at: d.at.map((v) => v * RADIUS) as Three, right: lean(d.right, -aside), down: lean(d.down, -below), ahead: d.ahead, cell: d.cell, w, h, tall: tallAt(up), up };
    if (empty === null || empty.width !== w || empty.height !== h) empty = new ImageData(w, h);
    const x0 = Math.max(0, Math.floor(d.cx - r * 1.03 - 3)), y0 = Math.max(0, Math.floor(d.cy - r * 1.03 - 3)), x1 = Math.min(w, Math.ceil(d.cx + r * 1.03 + 3)), y1 = Math.min(h, Math.ceil(d.cy + r * 1.03 + 3)), wide = x1 - x0, tall = y1 - y0; if (wide <= 0 || tall <= 0) return ready;
    if (!ready && !rested()) return false;
    let its: WebGL2RenderingContext | null = null, failed: string | null = null;
    const picture = lastHand(empty, (gl) => { its = gl; try { clock.card(gl, () => drawn(gl, drawer, it)); } catch (e) { failed = e instanceof Error ? e.message : String(e); } }, null), gl = its as WebGL2RenderingContext | null;
    if (picture === null && !CARE.waits) give('NO GRAPHICS CARD FOR THE NEW GROUND'); else if (failed !== null) give(`THE CARD WOULD NOT DRAW THE NEW GROUND (${String(failed).slice(0, 60)})`);
    if (dead || picture === null || gl === null) return false;
    if (!ready) { drew(drawer); return false; } come = SEEN.come = 1; // (The small ball is the same one: from it to the card's nothing need come by the patch.)
    if (bytes.length < wide * tall * 4) bytes = new Uint8Array(wide * tall * 4);
    clock.read(() => gl.readPixels(x0, h - y1, wide, tall, gl.RGBA, gl.UNSIGNED_BYTE, bytes));
    if (CARE.lost()) { give('THE GRAPHICS CARD WAS LOST'); return false; }
    for (let y = 0; y < tall; y += 1) for (let x = 0, o = (tall - 1 - y) * wide * 4, k = (y0 + y) * w + x0; x < wide; x += 1, o += 4, k += 1) {
      const a = bytes[o + 3]; if (a === 0) continue;
      const was = pixels[k], left = (255 - a) / 255; pixels[k] = pixel(Math.min(255, Math.round(bytes[o] + (was & 255) * left)), Math.min(255, Math.round(bytes[o + 1] + ((was >>> 8) & 255) * left)), Math.min(255, Math.round(bytes[o + 2] + ((was >>> 16) & 255) * left)));
    }
    SEEN.pictures += 1; clock.done(up, w, h); return true;
  };
  /** Under the terrain camera the small ball stands in for land that hasn't come, and one falls no lower than this until it has (metres). */
  const STANDS_IN = 1.6e6;

  let over: TerrainView | null = null, fell: TerrainView | null = null, sunWay: Three | null = null;
  return {
    small(world, view) {
      if (dead || !world || sheetOf(world) === null) return false;
      if (view.r < AFAR.point) stands.set(world, { stood: view, point: null });
      return view.r >= AFAR.point;
    },
    ink(world) {
      const its = world ? stands.get(world) : undefined, own = world ? sheetOf(world) : null; if (dead || !world || its === undefined || own === null) return null;
      if (its.point !== null) return its.point; const { stood } = its;
      // (Nine times over, a third of a cell aside each time: by one alone the point changed its colour whenever a single cell of the small ball went from sea to land.)
      const { lx, ly, lz } = stood, l = Math.hypot(lx, ly, lz) || 1, side = 2 * POINT + 4, cells = new Uint32Array(side * side), sum = [0, 0, 0]; let many = 0;
      for (let k = 0; k < 9; k += 1) {
        const cx = POINT + 1.5 + (k % 3) / 3, cy = POINT + 1.5 + Math.floor(k / 3) / 3, d = before({ ...stood, cx, cy, r: POINT, away: Math.max(60, stood.away), camera: undefined }, turnOf(world)); cells.fill(0);
        drawAfar(cells, side, side, own, lookNow(litOver(unit(d.at), d.sun, 60), d.sun, d.ahead, stood.palette, warmOf(world), world.thick), d);
        for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1) {
          const c = cells[y * side + x], u = (x + 0.5 - cx) / POINT, v = (y + 0.5 - cy) / POINT, deep = 1 - u * u - v * v; if (c === 0 || deep <= 0 || u * lx + v * ly - Math.sqrt(deep) * lz < 0.13 * l) continue;
          sum[0] += c & 255; sum[1] += (c >>> 8) & 255; sum[2] += (c >>> 16) & 255; many += 1;
        }
      }
      return many === 0 ? null : (its.point = pixel(Math.round(sum[0] / many), Math.round(sum[1] / many), Math.round(sum[2] / many)));
    },
    afar(world, view, pixels, w, h) {
      if (dead || prepared === null || (world !== prepared && (boot === null || !isGrown(world))) || (view.camera !== undefined && ready && come >= 1 && world === on)) return false;
      // (The world one follows is told how far off it is. No other is ever sent for, nor drawn by the card: it has one land at a time.)
      const followed = view.camera !== undefined || (Number.isFinite(view.away) && w > 64), d = before(view, turnOf(world)), r = cellsOf(d), g = unit(d.at), warm = warmOf(world);
      const look = lookNow(litOver(g, d.sun, Math.hypot(...d.at)), d.sun, d.ahead, view.palette, warm, world.thick);
      if (followed && world !== prepared) {
        // ANY LIVING WORLD: as soon as one goes to it its helpers begin, and with its level 0 comes its small sheet. Until then it is today's ball.
        if (view.camera === undefined && (world !== on || round === null)) round = over_(world, look);
        if (world === on && source !== null && !sheets.has(world)) { if (view.camera === undefined) source.ask([]); const its = source.get(0, 5, 0, 0)?.small; if (its !== undefined) sheets.set(world, its); }
      }
      const own = sheetOf(world); if (own === null) return false;
      if (followed) Object.assign(SEEN, { afar: { d, r, look }, look }); stands.set(world, { stood: view, point: null });
      // (The camera's own way brings the land in, `takes`; until it is there this stands for it.)
      if (view.camera !== undefined) this.takes(world, view, w, h); else if (followed && r > AFAR.from && byCard(world, d, look, r, pixels, w, h)) return true;
      if (dead) return false;
      drawAfar(pixels, w, h, own, look, d); return true;
    },
    hand: (ask) => hands.hear(ask),
    step(state, values, env, palette) {
      clock.begin(); pointer = env.pointer;
      if (dead || place === null) return state;
      { const now = performance.now(); unseen += Math.min(100, now - stepped); stepped = now; const again = files?.tidy() === true; if ((source !== files && source?.tidy() === true) || again) say('THE LAND STOOD STILL: A HELPER STARTED AFRESH'); if (unseen > REST.after && !coming && (round !== null || files !== null)) rest(); }
      if (!opened) {
        const began = performance.now(); try { opening ??= open(state as OmegaState, values, env, palette, place);
          for (;;) { const now = opening.next(); if (now.done === true) { opened = true; opening = null; return now.value; } if (performance.now() - began > SLICE) return state; }
        } catch (e) { opened = true; give(`THE PREPARED WORLD COULD NOT BE REACHED (${e instanceof Error ? e.message : String(e)})`); return state; } }
      const t = (state as OmegaState).galaxy?.visit?.terrain ?? null; if (t === null || prepared === null) { over = null; return state; }
      if (over !== t) { over = t; steered = false; if (!landed) { landed = true; const galaxy = (state as OmegaState).galaxy as StarState; overLanding(t, sunWay ?? [1, 0, 0], place, planetTurn(t.face, galaxy, t.system, t.planet)); /* (The flight here is over: a turn it had left would be taken up again on the way out, past the ball.) */ if (galaxy.visit !== null) { galaxy.visit.behind = false; delete galaxy.visit.looked; } } }
      if (fell !== t) { fell = t; aimed = asked = t.c.lhAim; }
      // (Rolled before the land is there: no lower than the small ball is good for, but how low the hand has asked to be is kept, and gone to as soon as it is.)
      if (!ready && on !== null && sheetOf(on) !== null) { if (t.c.lhAim !== aimed) asked = t.c.lhAim > aimed ? t.c.lhAim : asked + t.c.lhAim - aimed; asked = Math.max(Math.log(STAND / RADIUS), asked); t.c.lhAim = aimed = Math.max(asked, Math.log(STANDS_IN / RADIUS)); }
      if (!ready || on === null) return state;
      const c = t.c, up = Math.exp(c.lh) * RADIUS; SEEN.camera = c; c.floor = STAND / RADIUS; if (on === prepared) t.sun = null; // (another world's day goes by, and the page keeps one to its day side on the way down as ever)
     
      if (c.held !== null || t.turning) steered = false;
      // A ROLL OF THE WHEEL FALLS THERE, until a hand has slid the land or a key has walked.
      if (c.lhAim !== aimed) { if (steered) aimAt(c, place); } else if (steered && c.idle === 0 && Math.hypot(c.gAim[0] - back(Q, place.at)[0], c.gAim[1] - back(Q, place.at)[1], c.gAim[2] - back(Q, place.at)[2]) > 1e-12) steered = false;
      // (How low the hand has asked to be is kept, and gone to as the land comes in.)
      if (c.lhAim !== aimed) asked = c.lhAim > aimed ? c.lhAim : asked + c.lhAim - aimed;
      const below = turned(on === prepared ? Q : SAME, c.g[0], c.g[1], c.g[2]), there = source?.finest(below) ?? 0, finest = Math.min(there, round === null || !round.closeReady ? 7 : 8), /* (while the card still translates what the ground close by is made with, no lower than the ground before it is good for) */ least = finest >= 8 ? c.floor : Math.max(c.floor, (WAITS * ((2 / 4 ** finest) * RADIUS)) / CORE / RADIUS);
      asked = Math.max(Math.log(c.floor), asked); c.lhAim = aimed = Math.max(asked, Math.log(least)); source?.waitsAt(there < 8 && asked < Math.log(least) ? below : null);
      // (No drift by itself down here, and a key on foot is a step, not a leap.)
      c.idle = Math.min(c.idle, 1);
      if (up < FOOT && c.held === null) { const d = [0, 1, 2].map((k) => c.gAim[k] - c.g[k]), far = Math.hypot(...d) * RADIUS, most = Math.max(1, up * 0.6); if (far > most) { for (let k = 0; k < 3; k += 1) c.gAim[k] = c.g[k] + (d[k] * most) / far; const l = Math.hypot(...c.gAim); for (let k = 0; k < 3; k += 1) c.gAim[k] /= l; } }
      return state;
    },
    takes(world, view, w, h) {
      if (dead || prepared === null || view.frame === undefined || view.fovHalf === undefined || (world !== prepared && (boot === null || !isGrown(world)))) return null;
      const M = view.frame, sun = unit([0, 1, 2].map((r) => M[r * 3] * view.lx + M[r * 3 + 1] * view.ly + M[r * 3 + 2] * view.lz) as Three); if (world === prepared) sunWay = sun;
      const b = view.camera; if (b === undefined) return null;
      unseen = 0; if (world === prepared && files === null) { if (!coming) fetchLand().catch(failed_); return null; } // (Its land is still on the way: A WORLD FROM AFAR's small ball stands there.)
      // (Its own land under its own sky; only the prepared one is turned, to its prepared hour.)
      const turn = world === prepared ? Q : SAME, warm = world === prepared ? heat : (world.sunHeat ?? 0.4);
      if (world !== on) lookFor = null;
      const away = Math.hypot(b.px, b.py, b.pz), g = turned(turn, b.px / away, b.py / away, b.pz / away), up = Math.max(STAND * 0.5, (away - 1) * RADIUS), tall = tallAt(up);
      // (The ground under one, over the sea its floor: so deep the drawer lays the water. By a square about as fine as one can tell from there; it is ridden softly, for finer land comes in under one's feet.)
      const land = world === on ? source : world === prepared ? files : null, want = land === null ? 0 : land.height(g, Math.max(0, Math.min(10, Math.ceil(Math.log((2 * RADIUS) / CORE / Math.max(0.05, up / 60)) / Math.log(4))))) + (land !== null && world === on ? hands.over(g, land) : 0);
      const now = performance.now(), dt = SEEN.dt ?? Math.min(0.1, Math.max(0, (now - last) / 1000)); if (SEEN.dt === null) last = now; gone = dt;
      ground = Number.isNaN(ground) || Math.abs(want - ground) < 1e-3 ? want : ground + (want - ground) * (1 - Math.exp(-dt / (Math.abs(want - ground) > 3 ? 0.4 : 0.12)));
      const r = RADIUS + ground * tall + up;
      eye = { at: [g[0] * r, g[1] * r, g[2] * r], right: turned(turn, b.rx, b.ry, b.rz), down: turned(turn, b.dx, b.dy, b.dz), ahead: turned(turn, b.fx, b.fy, b.fz), cell: Math.tan(view.fovHalf) / view.r, w, h, tall, up };
      const S = turned(turn, ...sun), look = lookNow(litOver(g, S, away), S, eye.ahead, view.palette, warm, world.thick);
      if (world !== on || round === null) round = over_(world, look);
      if (round.helpers === null && boot !== null && source !== null) round.helpers = new LandHelpers(source, boot.startLand);
      round.look = look;
      if (waiting !== null) { round.near = waiting; waiting = null; }
      Object.assign(SEEN, { eye, look: round.look, round, files: source });
      owes = ready && come >= 1;
      if (!owes) { patches.ready(w, h); return null; }
      // (THE PAGE'S BALL A LITTLE SMALLER than the land's, or it stands out past it by a cell: seen from so much higher that its rim lies a cell and a half further in.)
      const high = Math.max(r, RADIUS + up) / RADIUS, rim = Math.asin(1 / high) - 1.5 * eye.cell;
      return 1 / Math.sin(rim) - away;
    },
    show(context, image) {
      const it = eye, drawer = round, owed = owes; eye = null; owes = false;
      if (dead || it === null || drawer === null) return owed ? 'again' : 'old';
      if (!owed && !ready && !rested()) return 'old';
      let failed: string | null = null;
      const picture = lastHand(image, (gl) => { try { clock.card(gl, () => drawn(gl, drawer, it)); } catch (e) { failed = e instanceof Error ? e.message : String(e); } }, null);
      // (No card is told by the door's own silence; one still making its first program is waited for.)
      if (picture === null && !CARE.waits) give(SEEN.land ? 'THE GRAPHICS CARD WAS LOST' : 'NO GRAPHICS CARD FOR THE NEW GROUND'); else if (failed !== null) give(`THE CARD WOULD NOT DRAW THE NEW GROUND (${String(failed).slice(0, 60)})`);
      if (dead || picture === null) return owed ? 'again' : 'old';
      if (!owed && !ready) { drew(drawer); return 'old'; }
      // (BY THE PATCH: what stood there, and over it the cells of the new one whose turn has come.)
      if (!owed) { SEEN.come = come = Math.min(1, come + gone / COMES); context.putImageData(image, 0, 0); patches.lay(context, picture, come); SEEN.land = true; SEEN.pictures += 1; return 'shown'; }
      context.globalCompositeOperation = 'copy';
      context.imageSmoothingEnabled = false;
      context.drawImage(picture, 0, 0);
      context.globalCompositeOperation = 'source-over';
      if (CARE.lost()) { give('THE GRAPHICS CARD WAS LOST'); return 'again'; }
      SEEN.land = true; SEEN.pictures += 1; clock.near(); clock.done(it.up ?? 0, it.w, it.h);
      return 'shown';
    },
  };
}
let gone = 0;

/** Seconds the new land takes to come over today's. */
const COMES = 1.1;
/** Which cells go first: patches of 40 cells down to 5, a place's turn by how many others come before it, so that as much comes in each picture. */
function makePatches() {
  let w = 0, h = 0, turn = new Uint8Array(0), mask: OffscreenCanvas | null = null, own: OffscreenCanvas | null = null, cells: ImageData | null = null;
  const draw = (x: number, y: number, s: number): number => { let v = Math.imul(x ^ 0x9e3779b9, 0x85ebca6b); v = Math.imul(v ^ (v >>> 13) ^ y, 0xc2b2ae35); v = Math.imul(v ^ (v >>> 16) ^ s, 0x27d4eb2f); return ((v ^ (v >>> 15)) >>> 0) / 4294967296; };
  return {
    ready(wide: number, tall: number): void {
      if (wide === w && tall === h) return; w = wide; h = tall; const v = new Uint16Array(w * h), count = new Uint32Array(65536); turn = new Uint8Array(w * h);
      for (let y = 0, k = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, k += 1) {
        let sum = 0; for (let o = 0, size = 40, much = 0.5; o < 4; o += 1, size /= 2, much /= 2) { const X = x / size, Y = y / size, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, u = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b); sum += much * ((draw(i, j, o) * (1 - u) + draw(i + 1, j, o) * u) * (1 - t) + (draw(i, j + 1, o) * (1 - u) + draw(i + 1, j + 1, o) * u) * t); }
        v[k] = sum * 65535; count[v[k]] += 1;
      }
      for (let k = 1; k < 65536; k += 1) count[k] += count[k - 1];
      for (let k = 0; k < v.length; k += 1) turn[k] = Math.floor(((count[v[k]] - 1) / v.length) * 255);
      mask = new OffscreenCanvas(w, h); own = new OffscreenCanvas(w, h); cells = null;
    },
    lay(context: OffscreenCanvasRenderingContext2D, picture: OffscreenCanvas, much: number): void {
      const m = mask?.getContext('2d') ?? null, o = own?.getContext('2d') ?? null; if (mask === null || own === null || m === null || o === null || picture.width !== w || picture.height !== h) return;
      cells ??= m.createImageData(w, h); const to = much * 256; for (let k = 0; k < turn.length; k += 1) cells.data[k * 4 + 3] = turn[k] < to ? 255 : 0; m.putImageData(cells, 0, 0);
      o.globalCompositeOperation = 'copy'; o.drawImage(picture, 0, 0); o.globalCompositeOperation = 'destination-in'; o.drawImage(mask, 0, 0); context.imageSmoothingEnabled = false; context.drawImage(own, 0, 0);
    },
  };
}

/**
 * HOW LONG A PICTURE TAKES, for the corner: the middle of the last 240 and one in twenty, said once a second. `PICTURE`: from one to the next, as one sees it (a screen's own pace, 16.7 at 60 a second, is the least it can be).
 * `READ BACK` (A WORLD FROM AFAR): how long the page waits for the card's ball to come into its own cells, from 2.4 radii out to 40 cells; of that ball's own square alone.
 * `WORK`: this thread's own, sky and all, from the step to the canvas. `CARD`: the land on the card by the card's own clock, where it has one and tells (many don't).
 */
function makeClock(say: (words: string) => void) {
  const all: Record<'PICTURE' | 'WORK' | 'CARD' | 'READ BACK', number[]> = { PICTURE: [], WORK: [], CARD: [], 'READ BACK': [] }, note = (w: keyof typeof all, ms: number): void => { all[w].push(ms); if (all[w].length > 240) all[w].shift(); };
  let from = 0, shown = 0, told = 0, asked: { gl: WebGL2RenderingContext; own: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null; out: WebGLQuery[]; on: WebGLQuery | null } | null = null;
  return {
    begin(): void { from = performance.now(); },
    /** Round what the card draws. (Its answers come some pictures later; nobody waits for them.) */
    card(gl: WebGL2RenderingContext, draw: () => void): void {
      if (asked === null || asked.gl !== gl) asked = { gl, own: gl.getExtension('EXT_disjoint_timer_query_webgl2') as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null, out: [], on: null };
      const { own, out } = asked, q = own !== null && out.length < 8 ? gl.createQuery() : null;
      if (own === null || q === null) return draw();
      gl.beginQuery(own.TIME_ELAPSED_EXT, q);
      try { draw(); } finally { gl.endQuery(own.TIME_ELAPSED_EXT); out.push(q); }
      while (out.length > 0 && gl.getQueryParameter(out[0], gl.QUERY_RESULT_AVAILABLE) === true) { const d = out.shift() as WebGLQuery; if (gl.getParameter(own.GPU_DISJOINT_EXT) !== true) note('CARD', (gl.getQueryParameter(d, gl.QUERY_RESULT) as number) / 1e6); gl.deleteQuery(d); }
    },
    /** The read-back, timed: over the ground there is none, so its old numbers go. */
    read(work: () => void): void { const t = performance.now(); work(); note('READ BACK', performance.now() - t); },
    near(): void { all['READ BACK'].length = 0; },
    done(up: number, w: number, h: number): void {
      const now = performance.now();
      if (shown > 0 && now - shown < 1000) note('PICTURE', now - shown);
      note('WORK', now - from); shown = now;
      if (now - told < 1000) return;
      told = now;
      const each = (Object.keys(all) as (keyof typeof all)[]).filter((k) => all[k].length > 0).map((k) => { const s = [...all[k]].sort((a, b) => a - b); return `${k} ${s[s.length >> 1].toFixed(1)} / ${s[Math.min(s.length - 1, Math.floor(s.length * 0.95))].toFixed(1)}`; });
      say(`THE NEW GROUND · MS, MIDDLE / ONE IN TWENTY: ${each.join(' · ')} · ${w} X ${h} · ${up >= 10_000 ? `${Math.round(up / 1000)} KM` : `${up < 10 ? up.toFixed(1) : Math.round(up)} M`} UP`);
    },
  };
}
