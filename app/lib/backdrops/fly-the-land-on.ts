/**
 * FLY THE LAND, what is there once its key is (`./fly-the-land.ts` sends for it): the page's own world, camera, sun and sky handed to the land's
 * drawer (`starfieldplus/terrain/round/`), and its picture laid into the page's through LAST HAND's door. It decides nothing of how the land looks.
 *
 * ONE PREPARED WORLD (`public/land/`, made by `Temp/fly-the-land/pack.cjs`): its squares and near things come as files, and the page opens over it. What isn't in the files,
 * and every other living world, is grown in two threads (`fly-the-land-grow.ts`) as it is asked for; until a square is there the coarser one it lies in is drawn: plainer, never missing.
 */
import { CYCLE_EPOCH } from './cyclical/cycle';
import { omegaDoor } from './cyclical/block-door';
import { dive, galaxyValues, type OmegaState } from './cyclical/dive';
import { CYCLICAL_CLOCK } from './cyclical/sim';
import { mix, pixel, type EngineEnv, type Palette } from './engine';
import { CARE, lastHand } from './last-hand';
import type { LandHand, LandKey } from './fly-the-land';
import type { GlobeView } from './starfieldplus/terrain/globe';
import type { FromGrow, ToGrow } from './fly-the-land-grow';
import type { Values } from './knobs';
import { bodiesOf } from './starfieldplus/layers';
import { goTo } from './starfieldplus/flights';
import { radiusOf, visitDistance } from './starfieldplus/framing';
import type { StarState, TerrainView } from './starfieldplus/state';
import { sunHere } from './starfieldplus/sun-now';
import { AIR_BINS, AIR_LOW, airBin, makeAir } from './starfieldplus/terrain/atmosphere';
import { CAMERA_FROM, type TerrainCamera } from './starfieldplus/terrain/camera';
import { makeWorld, worldBasics, type World } from './starfieldplus/terrain/planet';
import { isGrown } from './starfieldplus/terrain/grown/pieces';
import { globeFrame } from './starfieldplus/terrain/globe';
import { AFAR, SAMPLES, cellsOf, drawAfar, fromDisc, type From } from './starfieldplus/terrain/round/afar';
import { LAYERS, dig, type Layers } from './starfieldplus/terrain/round/bed';
import { finerOf } from './starfieldplus/terrain/round/finer';
import { readPaper, type PaperHead, type SharesHead } from './starfieldplus/terrain/grown/record-file';
import { RecordLand } from './starfieldplus/terrain/grown/record-live';
import { LandHelpers } from './starfieldplus/terrain/round/land-helper';
import { lookOf } from './starfieldplus/terrain/round/look';
import { Near, type Part } from './starfieldplus/terrain/round/near';
import { Round, tallAt, type Look, type Source } from './starfieldplus/terrain/round/round';
import { CORE, EDGE, FACES, RADIUS, SIDE, dot, nameOf, type Eye, type Square, type Three } from './starfieldplus/terrain/round/squares';
import { inLight, whiteUnder } from './starfieldplus/terrain/sun-hue';
import { HERE, STEPS, SUNLIGHT, airFrame, glowAt, glows, lit, sunlightAt } from './starfieldplus/terrain/sunair';
import { turnBody } from './starfieldplus/turns';

const N = SIDE * SIDE;

/* ---- The files. One is a number (how long its head is), the head as text, and a gzipped body: `Temp/round-ground/pack.cjs` says how squares lie in it. */
type Head = [name: string, lines: number, knots?: number, along?: number, skew?: number, over?: number];
type Place = { at: Three; height: number; yaw: number; sun: Three; world: { body: Parameters<typeof makeWorld>[0]; sun: { heat: number }; seed: number; age: number } };
async function file(name: string): Promise<{ head: string; body: ArrayBuffer }> {
  const got = await fetch(`/land/${name}`);
  if (!got.ok) throw new Error(`${name}: ${got.status}`);
  const all = await got.arrayBuffer(), long = new DataView(all).getUint32(0, true);
  const body = new Response(new Blob([new Uint8Array(all, 4 + long)]).stream().pipeThrough(new DecompressionStream('gzip')));
  return { head: new TextDecoder().decode(new Uint8Array(all, 4, long)), body: await body.arrayBuffer() };
}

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
/** Their bytes were sorted by place in a row of `wide` bytes: put back in order. */
function sorted(a: ArrayBuffer, wide: number): ArrayBuffer {
  const s = new Uint8Array(a), b = new Uint8Array(s.length), m = s.length / wide;
  for (let k = 0; k < s.length; k += 1) b[k] = s[(k % wide) * m + Math.floor(k / wide)];
  return b.buffer;
}

/** What starts a thread, once it is known (`fly-the-land-boot.ts`; a Node check has none). */
let boot: typeof import('./fly-the-land-boot') | null = null;
/** Threads that grow, squares asked of each at once, and grown ones kept here (0.1 to 0.8 MB each). */
const GROWERS = 2, ASKED = 10, KEPT = 420;

/** The six coarsest squares. */
const ROOTS = [0, 1, 2, 3, 4, 5].map((f) => nameOf(0, f, 0, 0));
/** The land as the drawer asks for it: out of the files, else grown, and under them made finer. How many it holds is bounded: the oldest go first, and are made again. */
export class Files implements Source {
  private packed = new Map<string, () => Square>();
  private made = new Map<string, Square>();
  private grown = new Map<string, Square>();
  /**
   * Grown, but not handed out yet. A LEVEL COMES IN WHOLE: a fine square beside one many times coarser stands over it or under it by hundreds of metres, a pit with straight walls. So it waits until nothing as coarse as itself or coarser is still
   * wanted; till then what it lies in is drawn.
   */
  private held = new Map<string, Square>();
  private threads: Worker[] = [];
  private said: string[] = [];
  private gone = false;
  readonly told = { grown: 0, asked: 0 };
  /** `begin`: what a growing thread is told first. */
  constructor(private readonly begin: ToGrow) {}
  /** Nothing is grown before all that comes as files is here. */
  whole = false;
  /** A WORLD FROM AFAR: the map's inks and great rivers of levels 0 and 1 (`paper.bin`, THE RECORD, ALIVE), so the ball is the paper one. */
  papers: ReturnType<typeof readPaper> | null = null;
  /** ...and levels 2 and 3 with theirs, made as they are asked for (`record-live.ts`): a map is drawn on a map, never one without inks beside it. Until one is there its parent is drawn. */
  record: RecordLand | null = null;
  /** (Those on the way down have their land in the files, and their inks in `inks.bin`: they are there at once.) */
  inks: { at: Map<string, number>; body: Uint8Array } | null = null;
  private wanted: string[] = [];
  private ahead: string[] | null = null;
  /** WHERE ONE WILL COME DOWN is known: its squares of levels 2 and 3, and those beside them, are made before one is there (after whatever is wanted now), or the fall would wait for them. */
  sent(place?: Three): void {
    const R = this.record; if (R === null) return;
    if (this.ahead === null && place !== undefined) {
      let f = 0, top = -1; FACES.forEach((F, k) => { const d = dot(place, F.slice(0, 3)); if (d > top) { top = d; f = k; } }); const F = FACES[f], on = [2, 3].flatMap((l) => { const t = 4 ** l, i = Math.floor(((dot(place, F.slice(3, 6)) / top + 1) / 2) * t), j = Math.floor(((dot(place, F.slice(6, 9)) / top + 1) / 2) * t), all: { n: string; far: number }[] = []; for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) if (i + a >= 0 && j + b >= 0 && i + a < t && j + b < t) all.push({ n: nameOf(l, f, i + a, j + b), far: Math.abs(a) + Math.abs(b) }); return all; });
      this.ahead = on.sort((p, q) => p.far - q.far).map((v) => v.n);
    }
    if (this.ahead !== null && this.ahead.length > 0) this.ahead = this.ahead.filter((n) => { const [l, f, i, j] = n.split('/').map(Number); return this.get(l, f, i, j) === null; });
    R.ask(this.ahead === null || this.ahead.length === 0 ? this.wanted : [...new Set([...this.wanted, ...this.ahead])]);
  }
  /** ANY LIVING WORLD: all its land by the record's helpers, its ball told from above; nothing of it lies in a file. */
  all = false;
  private rooted = false;
  private readonly mapped = (l: number): boolean => (this.all ? l <= 8 : this.papers !== null && (l === 2 || l === 3));
  add(more: Map<string, () => Square>): void { for (const [n, f] of more) this.packed.set(n, f); }
  end(): void { this.gone = true; this.record?.end(); for (const t of this.threads) t.terminate(); this.threads = []; }
  get(l: number, f: number, i: number, j: number): Square | null {
    const name = nameOf(l, f, i, j), mine = this.mapped(l) ? this.inks?.at.get(name) : 0; if (mine === undefined || !this.packed.has(name) && this.mapped(l)) return this.record?.get(l, f, i, j) ?? null;
    const had = this.made.get(name);
    if (had !== undefined) { this.made.delete(name); this.made.set(name, had); return had; }
    let S: Square | null = null;
    if (l <= 8) {
      const g = this.grown.get(name); if (g !== undefined) { this.grown.delete(name); this.grown.set(name, g); return g; }
      S = this.packed.get(name)?.() ?? null; if (S !== null && l < 2 && this.papers !== null) Object.assign(S, this.papers(l, f, i, j)); if (S !== null && this.inks !== null && this.mapped(l)) { const n = S.lines.length / 6, courses = new Float32Array(n * 5); for (let k = 0; k < n; k += 1) { for (let c = 0; c < 4; c += 1) courses[k * 5 + c] = S.lines[k * 6 + c]; courses[k * 5 + 4] = S.lines[k * 6 + 5]; } S.paper = this.inks.body.slice(mine * N, (mine + 1) * N); S.courses = courses; }
    } else { const up = this.get(l - 1, f, i >> 2, j >> 2); if (up !== null) S = finerOf(up, i, j); }
    if (S === null) return null;
    this.made.set(name, S);
    if (this.made.size > KEPT) this.made.delete(this.made.keys().next().value as string);
    return S;
  }
  /** What is wanted now, the first the most: shared out by the stretch it lies in, so that what one has grown serves what lies under it. */
  ask(names: readonly string[]): void {
    // (Its six coarsest squares before all else, seen or not: with them comes its small sheet.)
    if (this.all) { this.rooted ||= this.record?.has(ROOTS[5]) === true; this.record?.ask(this.rooted ? names : [...ROOTS, ...names.filter((n) => !ROOTS.includes(n))]); return; }
    this.wanted = names.filter((n) => this.mapped(Number(n[0])) && n[1] === '/' && !(this.packed.has(n) && this.inks?.at.has(n))); this.sent();
    if (this.gone || !this.whole || boot === null) return;
    const by: string[][] = Array.from({ length: GROWERS }, () => []), seen = new Set<string>(); let least = 99;
    for (const n of names) {
      const at = n.split('/').map(Number), f = at[1]; let [l, , i, j] = at; while (l > 8) { l -= 1; i >>= 2; j >>= 2; }
      const name = nameOf(l, f, i, j); if (this.mapped(l) || seen.has(name) || this.packed.has(name) || this.grown.has(name)) continue;
      seen.add(name); if (this.held.has(name)) continue;
      least = Math.min(least, l); const t = 4 ** Math.max(0, l - 3), list = by[(Math.floor(i / t) + Math.floor(j / t) + f) % GROWERS]; if (list.length < ASKED) list.push(name);
    }
    for (const [n, S] of this.held) if (S.l < least) { this.held.delete(n); this.grown.set(n, S); if (this.grown.size > KEPT) this.grown.delete(this.grown.keys().next().value as string); }
    if (least === 99) return;
    if (this.threads.length === 0) for (let k = 0; k < GROWERS; k += 1) {
      const t = (boot as NonNullable<typeof boot>).startGrower(); this.threads.push(t); this.said.push('');
      t.onmessage = (e: MessageEvent<FromGrow>) => { this.said[k] = ''; this.told.grown += 1; this.held.set(e.data.name, e.data.square); if (this.held.size > KEPT) this.held.delete(this.held.keys().next().value as string); };
      // (One that fails: no finer land from it, what is there stays.)
      t.onerror = (e) => { e.preventDefault(); this.end(); };
      t.postMessage(this.begin);
    }
    this.told.asked = seen.size;
    by.forEach((list, k) => { const words = list.join(); if (words === this.said[k] || list.length === 0) return; this.said[k] = words; this.threads[k]?.postMessage({ type: 'want', names: list } satisfies ToGrow); });
  }
  /** The finest level there is of a place. */
  finest(p: Three): number {
    let f = 0, top = -1;
    FACES.forEach((F, k) => { const d = dot(p, F.slice(0, 3)); if (d > top) { top = d; f = k; } });
    const F = FACES[f], x = (dot(p, F.slice(3, 6)) / top + 1) / 2, y = (dot(p, F.slice(6, 9)) / top + 1) / 2;
    let top_ = 8; for (const l of [3, 2]) { const t = 4 ** l; if (this.mapped(l) && this.get(l, f, Math.min(t - 1, Math.floor(x * t)), Math.min(t - 1, Math.floor(y * t))) == null) top_ = l - 1; }
    for (let l = top_; l > 0; l -= 1) { const t = 4 ** l, name = nameOf(l, f, Math.min(t - 1, Math.floor(x * t)), Math.min(t - 1, Math.floor(y * t))); if (this.packed.has(name) || this.grown.has(name) || (this.all && this.record?.has(name) === true)) return l; }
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
export const SEEN: { eye: Eye | null; look: Look | null; round: Round | null; files: Files | null; camera: TerrainCamera | null; land: boolean; pictures: number; failed: string | null; dt: number | null; /** A WORLD FROM AFAR: how the ball stood, how many cells wide to a side, its light. */ afar: { d: From; r: number; look: Look } | null } = { afar: null, eye: null, look: null, round: null, files: null, camera: null, land: false, pictures: 0, failed: null, dt: null };

export function makeHand(key: LandKey, say: (words: string) => void): LandHand {
  CARE.soft = key === 'soft';
  const SAME: Turn = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  let files: Files | null = null, place: Place | null = null, prepared: World | null = null, Q: Turn = SAME, landed = false, dead = false, opened = false;
  // The world whose land the card draws, its land and its drawer: one at a time. (The one before is let go; the prepared one's files are kept.)
  let on: World | null = null, source: Files | null = null, round: Round | null = null, since = 0;
  let eye: Eye | null = null, owes = false, ready = false, ground = NaN, last = 0, steered = true, aimed = NaN, asked = NaN, lookFor: { sun: Three; at: Three; way: Three; look: Look } | null = null, heat = 0.4;
  const give = (why: string): void => { if (dead) return; dead = true; SEEN.failed = why; SEEN.land = false; round?.helpers?.end(); files?.end(); source?.end(); round = null; say(`${why}: TODAY'S GROUND`); };
  /** A WORLD FROM AFAR: the small sheet of the prepared world (`small.bin`: it comes first, some 20 KB, and the page opens with it). */
  let sheet: Uint16Array | null = null;
  /** ...and of any other living world one has gone to: its helpers make it with level 0. */
  const sheets = new WeakMap<World, Uint16Array>(), sheetOf = (w: World): Uint16Array | null => (w === prepared ? sheet : (sheets.get(w) ?? null)), warmOf = (w: World): number => (w === prepared ? heat : (w.sunHeat ?? 0.4)), turnOf = (w: World): Turn => (w === prepared ? Q : SAME);
  let recordBoot: typeof import('./starfieldplus/terrain/grown/record-boot') | null = null;
  const load = async (): Promise<void> => {
    say('THE NEW GROUND IS COMING');
    const small = await file('small.bin'); if (small.body.byteLength !== SAMPLES * 2) throw new Error('small.bin is another sheet');
    sheet = new Uint16Array(small.body); place = (JSON.parse(small.head) as { place: Place }).place;
    const [first, inks, way] = await Promise.all([file('ball.bin'), file('paper.bin'), file('inks.bin')]), told = JSON.parse(first.head) as { place: Place; heads: Head[]; more: string[]; things: string };
    const { body, sun, seed, age } = told.place.world, all = (files = new Files({ type: 'prepared', body, sun, seed, age }));
    all.inks = { at: new Map((JSON.parse(way.head) as { names: string[] }).names.map((n, k) => [n, k])), body: new Uint8Array(way.body) };
    all.papers = readPaper(JSON.parse(inks.head) as PaperHead, inks.body); all.add(squaresIn(told.heads, first.body));
    void import('./fly-the-land-boot').then((its) => { boot = its; }, () => undefined); // (no threads: what is in the files, and no other world)
    void Promise.all([file('shares.bin'), import('./starfieldplus/terrain/grown/record-boot')]).then(([s, its]) => { recordBoot = its; if (!dead) all.record = new RecordLand({ body, sun, seed, age }, { head: JSON.parse(s.head) as SharesHead, body: s.body }, { get: () => null, ask: () => undefined }, its.startGrower); }, () => undefined); // (without them the ball stays as it is from 8,000 km: plainer)
    for (const name of told.more) { const f = await file(name); all.add(squaresIn((JSON.parse(f.head) as { heads: Head[] }).heads, f.body)); }
    all.whole = true;
    const t = await file(told.things), list = JSON.parse(t.head) as { at: Three; parts: Part[]; rows: number; water?: { parts: number[][]; reach: number; level: number } }, cut = list.rows * 32;
    waiting = things = new Near({ at: list.at, parts: list.parts, body: sorted(t.body.slice(0, cut), 32), water: list.water && { ...list.water, body: sorted(t.body.slice(cut), 40) } });
  };
  let waiting: Near | null = null, things: Near | null = null;
  const clock = makeClock(say);
  load().catch((e: unknown) => give(place === null ? `THE NEW GROUND DID NOT COME (${e instanceof Error ? e.message : String(e)})` : 'NOT ALL OF THE NEW GROUND CAME'));

  /** The page opened over the prepared world: a galaxy in the middle of its life, a temperate world of one sun in it, and the camera where the ground's own takes over. */
  const open = (values: Values, env: EngineEnv, p: Place): OmegaState => {
    const from = Date.now(), noon = CYCLE_EPOCH + HOUR * 3_600_000;
    CYCLICAL_CLOCK.now = () => noon + Date.now() - from;
    const state = omegaDoor.init(env, values), { matter } = state.cosmos.cycle;
    omegaDoor.step(state, values, env);
    // (One galaxy after another until there is such a world, its sun alight.)
    for (let dot_ = Math.floor(matter.n / 5), tries = 0; dot_ < matter.n && tries < 12; dot_ += 1) {
      if (state.cosmos.rails.matterIn[dot_] === 1) continue;
      tries += 1; state.rung = 'cosmos';
      dive(state, dot_, values, { ...env, still: true });
      const galaxy = state.galaxy; if (galaxy === null) continue;
      for (let n = 0; n < 240 && sunHere(galaxy, 0) === null; n += 1) omegaDoor.step(state, values, env); // (its suns' lives are worked out a little a step)
      const gv = galaxyValues(state, values), all = bodiesOf(galaxy.systems); let best: { k: number; p: number } | null = null, least = Infinity;
      galaxy.systems.slice(0, Math.min(200, Math.round(Number(gv.systems) || 200))).forEach((s, k) => {
        if (all[k].suns.length !== 1 || sunHere(galaxy, k)?.state !== 'shining') return;
        for (const b of all[k].bodies) { if (b.moon !== -1 || b.air <= 0 || s.planets[b.planet] === undefined) continue; const w = worldBasics(b, all[k].suns[0]); if (w.kind !== 'temperate') continue; const off = Math.abs(w.thick - 0.8) + Math.abs(all[k].suns[0].heat - 0.4); if (off < least) { least = off; best = { k, p: b.planet }; } }
      });
      if (best !== null) return settle(state, galaxy, gv, all[(best as { k: number }).k].suns[0].heat, best, p);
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
    on = w; ready = false; since = 0; ground = NaN; steered = w === prepared && steered;
    source = w === prepared ? files : new Files({ type: 'world', world: w }); if (source !== null && source !== files) { source.whole = true; if (recordBoot !== null) { source.all = true; source.record = new RecordLand({ made: w }, null, { get: () => null, ask: () => undefined }, recordBoot.startGrower); } }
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
    if (world === prepared && files === null) return false;
    if (world !== on || round === null) round = over_(world, look);
    const drawer = round, up = (Math.hypot(...d.at) - 1) * RADIUS, aside = (d.cx - w / 2) * d.cell, below = (d.cy - h / 2) * d.cell; drawer.look = look;
    if (drawer.helpers === null && boot !== null && source !== null) drawer.helpers = new LandHelpers(source, boot.startLand);
    // (The ball stands where it stands: an eye that looks aside by just so much, to a part of a cell.)
    const lean = (v: Three, by: number): Three => [v[0] - by * d.ahead[0], v[1] - by * d.ahead[1], v[2] - by * d.ahead[2]], it: Eye = { at: d.at.map((v) => v * RADIUS) as Three, right: lean(d.right, -aside), down: lean(d.down, -below), ahead: d.ahead, cell: d.cell, w, h, tall: tallAt(up), up };
    if (empty === null || empty.width !== w || empty.height !== h) empty = new ImageData(w, h);
    const x0 = Math.max(0, Math.floor(d.cx - r * 1.03 - 3)), y0 = Math.max(0, Math.floor(d.cy - r * 1.03 - 3)), x1 = Math.min(w, Math.ceil(d.cx + r * 1.03 + 3)), y1 = Math.min(h, Math.ceil(d.cy + r * 1.03 + 3)), wide = x1 - x0, tall = y1 - y0; if (wide <= 0 || tall <= 0) return ready;
    let its: WebGL2RenderingContext | null = null, failed: string | null = null;
    const picture = lastHand(empty, (gl) => { its = gl; try { clock.card(gl, () => { drawer.prepare(gl, it, gone); drawer.draw(gl, it); }); } catch (e) { failed = e instanceof Error ? e.message : String(e); } }, null), gl = its as WebGL2RenderingContext | null;
    if (picture === null && !CARE.waits) give('NO GRAPHICS CARD FOR THE NEW GROUND'); else if (failed !== null) give(`THE CARD WOULD NOT DRAW THE NEW GROUND (${String(failed).slice(0, 60)})`);
    if (dead || picture === null || gl === null) return false;
    if (!ready) { if (drawer.drawn.length > 0) since += 1; if (since === 0 || (drawer.told.waiting > 0 && since <= 60)) return false; ready = true; say('THE NEW GROUND'); }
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
      if (dead || prepared === null || (world !== prepared && (recordBoot === null || !isGrown(world))) || (view.camera !== undefined && ready && world === on)) return false;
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
    step(state, values, env) {
      clock.begin();
      if (dead || place === null) return state;
      if (on === prepared) files?.sent(place.at);
      if (!opened) { opened = true; try { return open(values, env, place); } catch (e) { give(`THE PREPARED WORLD COULD NOT BE REACHED (${e instanceof Error ? e.message : String(e)})`); return state; } }
      const t = (state as OmegaState).galaxy?.visit?.terrain ?? null; if (t === null || prepared === null) { over = null; return state; }
      if (over !== t) { over = t; steered = false; if (!landed) { landed = true; overLanding(t, sunWay ?? [1, 0, 0], place); } }
      if (!ready && on !== null && sheetOf(on) !== null) t.c.lhAim = Math.max(t.c.lhAim, Math.log(STANDS_IN / RADIUS));
      if (!ready || on === null) return state;
      const c = t.c, up = Math.exp(c.lh) * RADIUS; SEEN.camera = c; if (fell !== t) { fell = t; aimed = asked = c.lhAim; } c.floor = STAND / RADIUS; if (on === prepared) t.sun = null; // (another world's day goes by, and the page keeps one to its day side on the way down as ever)
     
      if (c.held !== null || t.turning) steered = false;
      // A ROLL OF THE WHEEL FALLS THERE, until a hand has slid the land or a key has walked.
      if (c.lhAim !== aimed) { if (steered) aimAt(c, place); } else if (steered && c.idle === 0 && Math.hypot(c.gAim[0] - back(Q, place.at)[0], c.gAim[1] - back(Q, place.at)[1], c.gAim[2] - back(Q, place.at)[2]) > 1e-12) steered = false;
      // (How low the hand has asked to be is kept, and gone to as the land comes in.)
      if (c.lhAim !== aimed) asked = c.lhAim > aimed ? c.lhAim : asked + c.lhAim - aimed;
      const finest = source?.finest(turned(on === prepared ? Q : SAME, c.g[0], c.g[1], c.g[2])) ?? 0, least = finest >= 8 ? c.floor : Math.max(c.floor, (WAITS * ((2 / 4 ** finest) * RADIUS)) / CORE / RADIUS);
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
      if (world === prepared && files === null) return null; // (Its land is still on the way: A WORLD FROM AFAR's small ball stands there.)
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
      const S = turned(turn, ...sun), look = lookNow(litOver(g, S, away), S, eye.ahead, view.palette, warm, world.thick);
      if (world !== on || round === null) round = over_(world, look);
      if (round.helpers === null && boot !== null && source !== null) round.helpers = new LandHelpers(source, boot.startLand);
      round.look = look;
      if (waiting !== null) { round.near = waiting; waiting = null; }
      Object.assign(SEEN, { eye, look: round.look, round, files: source });
      owes = ready;
      if (!ready) return null;
      // (THE PAGE'S BALL A LITTLE SMALLER than the land's, or it stands out past it by a cell: seen from so much higher that its rim lies a cell and a half further in.)
      const high = Math.max(r, RADIUS + up) / RADIUS, rim = Math.asin(1 / high) - 1.5 * eye.cell;
      return 1 / Math.sin(rim) - away;
    },
    show(context, image) {
      const it = eye, drawer = round, owed = owes; eye = null; owes = false;
      if (dead || it === null || drawer === null) return owed ? 'again' : 'old';
      let failed: string | null = null;
      const picture = lastHand(image, (gl) => { try { clock.card(gl, () => { drawer.prepare(gl, it, gone); drawer.draw(gl, it); }); } catch (e) { failed = e instanceof Error ? e.message : String(e); } }, null);
      // (No card is told by the door's own silence; one still making its first program is waited for.)
      if (picture === null && !CARE.waits) give(SEEN.land ? 'THE GRAPHICS CARD WAS LOST' : 'NO GRAPHICS CARD FOR THE NEW GROUND'); else if (failed !== null) give(`THE CARD WOULD NOT DRAW THE NEW GROUND (${String(failed).slice(0, 60)})`);
      if (dead || picture === null) return owed ? 'again' : 'old';
      if (!owed) { if (drawer.drawn.length > 0) since += 1; if (since > 0 && (drawer.told.waiting === 0 || since > 60)) { ready = true; say('THE NEW GROUND'); } return 'old'; }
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
    /** The read-back, timed: over the ground there is none, so its old numbers go. */
    read(work: () => void): void { const t = performance.now(); work(); note('READ BACK', performance.now() - t); },
    near(): void { all['READ BACK'].length = 0; },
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
