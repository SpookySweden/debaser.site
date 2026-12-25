/**
 * FLY THE LAND, what is there once its key is (`./fly-the-land.ts` sends for it): the page's own world, camera, sun and sky handed to the land's
 * drawer (`starfieldplus/terrain/round/`), and its picture laid into the page's through LAST HAND's door. It decides nothing of how the land looks.
 *
 * ONE PREPARED WORLD (`public/land/`, made by `Temp/fly-the-land/pack.cjs`): its squares and near things come as files, and the page opens over it. What isn't in the files,
 * and every other living world, is grown in two threads with what lies on it (THE RECORD, ALIVE: `terrain/grown/record-live.ts`) as it is asked for; until a square is there the coarser one it lies in is drawn: plainer, never missing.
 */
import { CYCLE_EPOCH } from './cyclical/cycle';
import { omegaDoor } from './cyclical/block-door';
import { galaxyMade, galaxySeed, makeAhead, rememberGalaxy, specOfDot, workAhead } from './cyclical/galaxies';
import { dive, galaxyValues, type OmegaState } from './cyclical/dive';
import { CYCLICAL_CLOCK } from './cyclical/sim';
import { mix, pixel, type EngineEnv, type Palette } from './engine';
import { CARE, lastHand } from './last-hand';
import type { LandHand, LandKey } from './fly-the-land';
import { file, things as thingsOf } from './fly-the-land-file';
import type { Values } from './knobs';
import { bodiesOf } from './starfieldplus/layers';
import { goTo } from './starfieldplus/flights';
import { radiusOf, visitDistance } from './starfieldplus/framing';
import { renderSteps } from './starfieldplus/sim';
import type { StarState, TerrainView } from './starfieldplus/state';
import type { GlobeView } from './starfieldplus/terrain/globe';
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
/** The squares of one file, each made of its bytes when it is first asked for. */
function squaresIn(heads: readonly Head[], a: ArrayBuffer): Map<string, () => Square> {
  const b = new Uint8Array(a), M = heads.length, C = 34, out = new Map<string, () => Square>(), zig = (v: number): number => (v & 1 ? -(v + 1) / 2 : v / 2);
  let at = M * (N * 5 + C * C);
  const lines = heads.map(([, many]) => { const from = at; at += many * 8; return from; });
  const layers = heads.map(([, , knots]) => { const from = at; if (knots !== undefined) at += N * 9 + knots * 8; return from; });
  heads.forEach(([name, many, knots, along = 0, skew = 0, over = 0], m) => out.set(name, () => {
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
/** Squares made of the files' bytes, and finer ones made here, kept at once (0.1 to 0.8 MB each). */
const KEPT = 420;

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

/** The land as the drawer asks for it: out of the files, else grown, and under them made finer. How many it holds is bounded: the oldest go first, and are made again. */
export class Files implements Source {
  private packed = new Map<string, () => Square>();
  private made = new Map<string, Square>();
  /** What isn't in the files: made as it is asked for, its record with it. A level comes in whole there. */
  private deep: RecordLand | null = null;
  /** What lies on the files' squares beside their land, for the map. */
  private readonly lies: ((name: string) => OnMap | null)[] = [];
  get told(): { grown: number; asked: number } { return { grown: this.deep?.told.came ?? 0, asked: this.deep?.told.want ?? 0 }; }
  get failed(): string | null { return this.deep?.failed ?? null; }
  add(more: Map<string, () => Square>): void { for (const [n, f] of more) this.packed.set(n, f); }
  map(of: (name: string) => OnMap | null): void { this.lies.push(of); }
  /** From now on the rest is grown, by two threads. `shares`: what the prepared world's own record begins with; null: told from above. */
  grow(world: Ingredients, shares: { head: SharesHead; body: ArrayBuffer } | null): void { if (this.deep === null && boot !== null) this.deep = new RecordLand(world, shares, { get: (l, f, i, j) => this.filed(nameOf(l, f, i, j)), ask: () => undefined }, boot.startRecord); }
  end(): void { this.deep?.end(); this.deep = null; }
  private keep(name: string, S: Square): Square { this.made.set(name, S); if (this.made.size > KEPT) this.made.delete(this.made.keys().next().value as string); return S; }
  private had(name: string): Square | null { const S = this.made.get(name); if (S === undefined) return null; this.made.delete(name); this.made.set(name, S); return S; }
  /** One of the files' own. */
  private filed(name: string): Square | null {
    const had = this.had(name); if (had !== null) return had; const S = this.packed.get(name)?.() ?? null; if (S === null) return null;
    for (const of of this.lies) { const on = of(name); if (on !== null) Object.assign(S, on); }
    return this.keep(name, S);
  }
  get(l: number, f: number, i: number, j: number): Square | null {
    if (l <= 8) return this.deep === null ? this.filed(nameOf(l, f, i, j)) : this.deep.get(l, f, i, j);
    const name = nameOf(l, f, i, j), had = this.had(name); if (had !== null) return had;
    const up = this.get(l - 1, f, i >> 2, j >> 2); return up === null ? null : this.keep(name, finerOf(up, i, j));
  }
  /** What is wanted now, the first the most. */
  ask(names: readonly string[]): void { this.deep?.ask(names); }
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
/** The hour of OMEGA's clock the page opens in, always the same one: its suns alight, half an hour left of it. (The universe is another every hour, and in some none is.) */
const HOUR = 503.45;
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
export const SEEN: { eye: Eye | null; look: Look | null; round: Round | null; files: Files | null; camera: TerrainCamera | null; land: boolean; pictures: number; failed: string | null; dt: number | null; /** How much of the new land has come over today's. */ come: number } = { eye: null, look: null, round: null, files: null, camera: null, land: false, pictures: 0, failed: null, dt: null, come: 0 };

export function makeHand(key: LandKey, say: (words: string) => void): LandHand {
  CARE.soft = key === 'soft';
  const SAME: Turn = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  /** The new land comes over today's by the patch: how much of it there is (0 to 1), and which cells go first. */
  let opening: { goes: Generator<void, OmegaState>; at: number } | null = null;
  let come = 0, fence: { gl: WebGL2RenderingContext; sync: WebGLSync; whole: boolean } | null = null; const patches = makePatches();
  let files: Files | null = null, place: Place | null = null, prepared: World | null = null, Q: Turn = SAME, landed = false, dead = false, opened = false;
  // The world whose land the card draws, its land and its drawer: one at a time. (The one before is let go; the prepared one's files are kept.)
  let on: World | null = null, source: Files | null = null, round: Round | null = null, since = 0;
  let eye: Eye | null = null, owes = false, ready = false, ground = NaN, last = 0, steered = true, aimed = NaN, asked = NaN, lookFor: { sun: Three; at: Three; way: Three; look: Look } | null = null, heat = 0.4;
  const give = (why: string): void => { if (dead) return; dead = true; SEEN.failed = why; SEEN.land = false; round?.helpers?.end(); files?.end(); source?.end(); round = null; say(`${why}: TODAY'S GROUND`); };
  const load = async (): Promise<void> => {
    say('THE NEW GROUND IS COMING');
    const [first, inks, onMap] = await Promise.all([file('ball.bin'), file('paper.bin'), file('map.bin')]), told = JSON.parse(first.head) as { place: Place; heads: Head[]; more: string[]; things: string; shares: string };
    const { body, sun, seed, age } = told.place.world, all = (files = new Files()), paper = readPaper(JSON.parse(inks.head) as PaperHead, inks.body);
    all.map((name) => { const [l, f, i, j] = name.split('/').map(Number); return l < 2 ? paper(l, f, i, j) : null; }); all.map(mapIn((JSON.parse(onMap.head) as { heads: MapHead[] }).heads, onMap.body));
    all.add(squaresIn(told.heads, first.body));
    place = told.place;
    void import('./fly-the-land-boot').then((its) => { boot = its; }, () => undefined); // (no threads: what is in the files, and no other world)
    for (const name of told.more) { const f = await file(name); all.add(squaresIn((JSON.parse(f.head) as { heads: Head[] }).heads, f.body)); }
    const s = await file(told.shares); if (!dead) all.grow({ body: { ...body, locked: false }, sun, seed, age }, { head: JSON.parse(s.head) as SharesHead, body: s.body });
    // (Made ready in a thread of its own; where there is none, here.)
    const near = await new Promise<Things | null>((ok) => { if (boot === null) return ok(null); const t = boot.startThings(), end = (m: Things | null): void => { t.terminate(); ok(m); }; t.onmessage = (e: MessageEvent<Things | null>) => end(e.data); t.onerror = (e) => { e.preventDefault(); end(null); }; t.postMessage(told.things); });
    waiting = things = new Near(near ?? (await thingsOf(told.things)));
  };
  let waiting: Near | null = null, things: Near | null = null;
  const clock = makeClock(say);
  load().catch((e: unknown) => give(place === null ? `THE NEW GROUND DID NOT COME (${e instanceof Error ? e.message : String(e)})` : 'NOT ALL OF THE NEW GROUND CAME'));

  /** The page opened over the prepared world: a galaxy in the middle of its life, a temperate world of one sun in it, and the camera where the ground's own takes over.
   * A SLICE A PICTURE: to look for it all at once took a second and a half, and the sky stood still. So it says `yield` wherever it may be put down, and the sky that was there goes on meanwhile. */
  const open = function* (values: Values, env: EngineEnv, palette: Palette, p: Place): Generator<void, OmegaState> {
    const state = omegaDoor.init(env, values), { matter } = state.cosmos.cycle;
    yield; omegaDoor.step(state, values, env); yield;
    // (One galaxy after another until there is such a world, its sun alight.)
    for (let dot_ = Math.floor(matter.n / 5), tries = 0; dot_ < matter.n && tries < 12; dot_ += 1) {
      if (state.cosmos.rails.matterIn[dot_] === 1) continue;
      tries += 1; state.rung = 'cosmos';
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
      // (Its first picture drawn beforehand where nobody sees it, in pieces: all that is worked out once for a galaxy and a world is there then.)
      const unseen = new Uint32Array(env.w * env.h); for (let n = 0; n < 2; n += 1) { yield* renderSteps(galaxy, galaxyValues(over, values), unseen, palette, env); yield; }
      return over;
    }
    throw new Error('no such world this hour');
  };
  const settle = (state: OmegaState, galaxy: StarState, gv: Values, sunHeat: number, { k, p: n }: { k: number; p: number }, p: Place): OmegaState => {
    const body = turnBody(galaxy.systems, k, n);
    // (Its face to its sun: the day stands at the prepared hour. The world is the prepared one.)
    if (body !== undefined) Object.assign(body, { locked: true, axis: 0, spin: 0 });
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
  const overLanding = (t: TerrainView, sun: Three, p: Place): void => {
    // (Both suns' ways, and with each the camera's place and the landing: two frames, laid on one another.)
    const f = (s: Three, g: Three): Turn => { const c = unit(cross(s, g)); return [s, c, cross(s, c)]; }, A = f(sun, [t.c.g[0], t.c.g[1], t.c.g[2]]), B = f(p.sun, p.at);
    Q = [0, 1, 2].map((r) => [0, 1, 2].map((c) => B[0][r] * A[0][c] + B[1][r] * A[1][c] + B[2][r] * A[2][c]) as Three) as unknown as Turn;
    aimAt(t.c, p); t.c.g.set(t.c.gAim); t.c.t.set(t.c.tAim); t.c.gVel.fill(0); t.c.tVel.fill(0); t.c.user = t.c.userAim = t.c.userVel = 0; // (the orbit's own tilt was of the way it came)
    t.sun = null; aimed = t.c.lhAim; steered = true;
  };
  const aimAt = (c: TerrainCamera, p: Place): void => { const [e, n] = frameAt(p.at); c.gAim.set(back(Q, p.at)); c.tAim.set(back(Q, [0, 1, 2].map((k) => Math.cos(p.yaw) * e[k] + Math.sin(p.yaw) * n[k]) as Three)); };

  /** Another world's land from now on. */
  const over_ = (w: World, look: Look): Round => {
    if (round !== null) { round.helpers?.end(); round.lost(); }
    if (source !== files) source?.end();
    on = w; ready = false; since = 0; come = 0; fence = null; ground = NaN; steered = w === prepared && steered;
    source = w === prepared ? files : new Files(); if (source !== null && source !== files) source.grow({ made: w }, null);
    const made = new Round(source as Files, look); made.background = true;
    if (boot !== null && source !== null) made.helpers = new LandHelpers(source, boot.startLand);
    if (w === prepared) waiting = things;
    return made;
  };

  /** TODAY'S GROUND, while it is still seen, turned as the new one is: so the same side of the world lies under one, and what comes in by the patch is that same land. (Camera and world together: the light and the sky stay.) */
  let lent: ArrayLike<number> | null = null;
  const turnToday = (view: GlobeView): void => {
    const M = view.frame, b = view.camera; if (M === undefined || b === undefined || M === lent) return;
    const F = new Float64Array(9); for (let c = 0; c < 3; c += 1) turned(Q, M[c], M[3 + c], M[6 + c]).forEach((v, r) => { F[r * 3 + c] = v; });
    const [p, right, down, ahead] = [turned(Q, b.px, b.py, b.pz), turned(Q, b.rx, b.ry, b.rz), turned(Q, b.dx, b.dy, b.dz), turned(Q, b.fx, b.fy, b.fz)];
    view.camera = { ...b, px: p[0], py: p[1], pz: p[2], rx: right[0], ry: right[1], rz: right[2], dx: down[0], dy: down[1], dz: down[2], fx: ahead[0], fy: ahead[1], fz: ahead[2] }; view.frame = lent = F as unknown as NonNullable<GlobeView['frame']>;
  };

  let over: TerrainView | null = null, fell: TerrainView | null = null, sunWay: Three | null = null;
  return {
    step(state, values, env, palette) {
      clock.begin();
      if (dead || place === null) return state;
      if (!opened) {
        // (The picture under it is another hour's: the clock is the new sky's only while that is made, until it is shown.)
        const own = CYCLICAL_CLOCK.now, began = performance.now(); try { opening ??= { goes: open(values, env, palette, place), at: Date.now() }; const { at } = opening; CYCLICAL_CLOCK.now = () => CYCLE_EPOCH + HOUR * 3_600_000 + Date.now() - at;
          for (;;) { const now = opening.goes.next(); if (now.done === true) { opened = true; opening = null; return now.value; } if (performance.now() - began > SLICE) break; } CYCLICAL_CLOCK.now = own; return state;
        } catch (e) { CYCLICAL_CLOCK.now = own; opened = true; give(`THE PREPARED WORLD COULD NOT BE REACHED (${e instanceof Error ? e.message : String(e)})`); return state; } }
      const t = (state as OmegaState).galaxy?.visit?.terrain ?? null; if (t === null || prepared === null) { over = null; return state; }
      if (over !== t) { over = t; steered = false; if (!landed) { landed = true; overLanding(t, sunWay ?? [1, 0, 0], place); } }
      if (!ready || on === null) return state;
      const c = t.c, up = Math.exp(c.lh) * RADIUS; SEEN.camera = c; if (fell !== t) { fell = t; aimed = asked = c.lhAim; } c.floor = STAND / RADIUS; if (on === prepared) t.sun = null; // (another world's day goes by, and the page keeps one to its day side on the way down as ever)
     
      if (c.held !== null || t.turning) steered = false;
      // A ROLL OF THE WHEEL FALLS THERE, until a hand has slid the land or a key has walked.
      if (c.lhAim !== aimed) { if (steered) aimAt(c, place); } else if (steered && c.idle === 0 && Math.hypot(c.gAim[0] - back(Q, place.at)[0], c.gAim[1] - back(Q, place.at)[1], c.gAim[2] - back(Q, place.at)[2]) > 1e-12) steered = false;
      // (How low the hand has asked to be is kept, and gone to as the land comes in.)
      if (c.lhAim !== aimed) asked = c.lhAim > aimed ? c.lhAim : asked + c.lhAim - aimed;
      const finest = Math.min(source?.finest(turned(on === prepared ? Q : SAME, c.g[0], c.g[1], c.g[2])) ?? 0, round?.closeReady === false ? 7 : 8), /* (while the card still translates what the ground close by is made with, no lower than the ground before it is good for) */ least = finest >= 8 ? c.floor : Math.max(c.floor, (WAITS * ((2 / 4 ** finest) * RADIUS)) / CORE / RADIUS);
      asked = Math.max(Math.log(c.floor), asked); c.lhAim = aimed = Math.max(asked, Math.log(least));
      // (No drift by itself down here, and a key on foot is a step, not a leap.)
      c.idle = Math.min(c.idle, 1);
      if (up < FOOT && c.held === null) { const d = [0, 1, 2].map((k) => c.gAim[k] - c.g[k]), far = Math.hypot(...d) * RADIUS, most = Math.max(1, up * 0.6); if (far > most) { for (let k = 0; k < 3; k += 1) c.gAim[k] = c.g[k] + (d[k] * most) / far; const l = Math.hypot(...c.gAim); for (let k = 0; k < 3; k += 1) c.gAim[k] /= l; } }
      return state;
    },
    takes(world, view, w, h) {
      if (dead || prepared === null || view.frame === undefined || view.fovHalf === undefined || (world !== prepared && (boot === null || !isGrown(world)))) return null;
      const M = view.frame, sun = unit([0, 1, 2].map((r) => M[r * 3] * view.lx + M[r * 3 + 1] * view.ly + M[r * 3 + 2] * view.lz) as Three); if (world === prepared) sunWay = sun;
      const b = view.camera; if (b === undefined) return null;
      // (Its own land under its own sky; only the prepared one is turned, to its prepared hour.)
      const turn = world === prepared ? Q : SAME, warm = world === prepared ? heat : (world.sunHeat ?? 0.4);
      if (world !== on) lookFor = null;
      const away = Math.hypot(b.px, b.py, b.pz), g = turned(turn, b.px / away, b.py / away, b.pz / away), up = Math.max(STAND * 0.5, (away - 1) * RADIUS), tall = tallAt(up);
      // (The ground under one, over the sea its floor: so deep the drawer lays the water. By a square about as fine as one can tell from there; it is ridden softly, for finer land comes in under one's feet.)
      const land = world === on ? source : world === prepared ? files : null, want = land === null ? 0 : land.height(g, Math.max(0, Math.min(10, Math.ceil(Math.log((2 * RADIUS) / CORE / Math.max(0.05, up / 60)) / Math.log(4)))));
      const now = performance.now(), dt = SEEN.dt ?? Math.min(0.1, Math.max(0, (now - last) / 1000)); if (SEEN.dt === null) last = now; gone = dt;
      ground = Number.isNaN(ground) || Math.abs(want - ground) < 1e-3 ? want : ground + (want - ground) * (1 - Math.exp(-dt / (Math.abs(want - ground) > 3 ? 0.4 : 0.12)));
      const r = RADIUS + ground * tall + up;
      eye = { at: [g[0] * r, g[1] * r, g[2] * r], right: turned(turn, b.rx, b.ry, b.rz), down: turned(turn, b.dx, b.dy, b.dz), ahead: turned(turn, b.fx, b.fy, b.fz), cell: Math.tan(view.fovHalf) / view.r, w, h, tall, up };
      const S = turned(turn, ...sun), k = lookFor;
      if (k === null || dot(k.sun, S) < 0.9999995 || dot(k.at, g) < 0.99999 || dot(k.way, eye.ahead) < 0.9998) lookFor = { sun: S, at: g, way: eye.ahead, look: lookAt(view.palette, g, S, eye.ahead, warm, world.thick) };
      if (world !== on || round === null) round = over_(world, (lookFor as NonNullable<typeof lookFor>).look);
      if (round.helpers === null && boot !== null && source !== null) round.helpers = new LandHelpers(source, boot.startLand);
      round.look = (lookFor as NonNullable<typeof lookFor>).look;
      if (waiting !== null) { round.near = waiting; waiting = null; }
      Object.assign(SEEN, { eye, look: round.look, round, files: source });
      owes = ready && come >= 1;
      if (!owes) { patches.ready(w, h); if (world === prepared) turnToday(view); return null; }
      // (THE PAGE'S BALL A LITTLE SMALLER than the land's, or it stands out past it by a cell: seen from so much higher that its rim lies a cell and a half further in.)
      const high = Math.max(r, RADIUS + up) / RADIUS, rim = Math.asin(1 / high) - 1.5 * eye.cell;
      return 1 / Math.sin(rim) - away;
    },
    show(context, image) {
      const it = eye, drawer = round, owed = owes; eye = null; owes = false;
      if (dead || it === null || drawer === null) return owed ? 'again' : 'old';
      // THE CARD IS NEVER ASKED FOR A SECOND PICTURE before it has drawn the first, until the land is shown: whatever a program needs at its first use is then done while today's ground is still there, and nobody waits for it.
      if (!owed && !ready) { if (fence !== null && fence.gl.getSyncParameter(fence.sync, fence.gl.SYNC_STATUS) !== fence.gl.SIGNALED && !fence.gl.isContextLost()) return 'old'; if (fence?.whole === true) { ready = true; say('THE NEW GROUND'); } if (fence !== null) fence.gl.deleteSync(fence.sync); fence = null; }
      let failed: string | null = null;
      const picture = lastHand(image, (gl) => { try { clock.card(gl, () => { drawer.prepare(gl, it, gone); drawer.draw(gl, it); }); } catch (e) { failed = e instanceof Error ? e.message : String(e); } }, null);
      // (No card is told by the door's own silence; one still making its first program is waited for.)
      if (picture === null && !CARE.waits) give(SEEN.land ? 'THE GRAPHICS CARD WAS LOST' : 'NO GRAPHICS CARD FOR THE NEW GROUND'); else if (failed !== null) give(`THE CARD WOULD NOT DRAW THE NEW GROUND (${String(failed).slice(0, 60)})`);
      if (dead || picture === null) return owed ? 'again' : 'old';
      if (!owed && !ready) { if (drawer.drawn.length > 0) since += 1; const { card } = CARE, sync = card?.fenceSync(card.SYNC_GPU_COMMANDS_COMPLETE, 0) ?? null; if (card !== null && sync !== null) { card.flush(); fence = { gl: card, sync, whole: since > 0 && (drawer.told.waiting === 0 || since > 60) }; } return 'old'; }
      // (BY THE PATCH: today's picture, and over it the cells of the new one whose turn has come.)
      if (!owed) { SEEN.come = come = Math.min(1, come + gone / COMES); context.putImageData(image, 0, 0); patches.lay(context, picture, come); SEEN.land = true; SEEN.pictures += 1; return 'shown'; }
      context.globalCompositeOperation = 'copy';
      context.imageSmoothingEnabled = false;
      context.drawImage(picture, 0, 0);
      context.globalCompositeOperation = 'source-over';
      if (CARE.lost()) { give('THE GRAPHICS CARD WAS LOST'); return 'again'; }
      SEEN.land = true; SEEN.pictures += 1; clock.done(it.up ?? 0, it.w, it.h);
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
 * `WORK`: this thread's own, sky and all, from the step to the canvas. `CARD`: the land on the card by the card's own clock, where it has one and tells (many don't).
 */
function makeClock(say: (words: string) => void) {
  const all: Record<'PICTURE' | 'WORK' | 'CARD', number[]> = { PICTURE: [], WORK: [], CARD: [] }, note = (w: keyof typeof all, ms: number): void => { all[w].push(ms); if (all[w].length > 240) all[w].shift(); };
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
