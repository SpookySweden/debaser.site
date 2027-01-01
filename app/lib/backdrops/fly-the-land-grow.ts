/**
 * FLY THE LAND, land anywhere: a square of any living world grown as it is asked for, in a helper thread (`fly-the-land.worker.ts`). The laws are the ladder's own (`terrain/grown/`, `terrain/metre/`); how a square is read out of them
 * is the bench's (`Temp/round-ground/world.cjs`), to the last bit from COUNTRY down (`Temp/check-fly-the-land.cjs`, GROWN). Only the ball and REGION are told otherwise: the bench has the whole ball grown to COUNTRY first, a minute
 * on four cores; here they are the world's own coarse land, so in some places a coast seen from space lies a little otherwise than the one that comes in.
 *
 * It turns the land's switches on, so it is only ever loaded in a thread of its own: the page's stay as they are.
 */
import { SIZE, WHO, KEEPS, nameOf as pieceOf, whoAt } from './starfieldplus/terrain/grown/ball';
import { GROWN } from './starfieldplus/terrain/grown/by-rain';
import { GROUND, METRES, aboveOf, channelOf, deepSteps, riversOf } from './starfieldplus/terrain/grown/deep';
import { groundAt } from './starfieldplus/terrain/grown/ground';
import { read } from './starfieldplus/terrain/grown/grid';
import { lives } from './starfieldplus/terrain/grown/life';
import { makeLand, parentsOf, pieceSteps, whole, worldSteps, type Land } from './starfieldplus/terrain/grown/pieces';
import { SKY, skyAt } from './starfieldplus/terrain/grown/rough';
import { GROWN as SEAS } from './starfieldplus/terrain/grown/seas';
import { between } from './starfieldplus/terrain/metre/field';
import { makeMetre, type Metre } from './starfieldplus/terrain/metre/make';
import { metric, metreParents } from './starfieldplus/terrain/metre/net';
import { snoise } from './starfieldplus/terrain/noise';
import { makeWorld, type World } from './starfieldplus/terrain/planet';
import { LAYERS, dig, type Layers } from './starfieldplus/terrain/round/bed';
import { LAND } from './starfieldplus/terrain/round/finer';
import { CORE, EDGE, SIDE, facePoint, nameOf, type Square, type Three } from './starfieldplus/terrain/round/squares';
import { UNDER, landUnder } from './starfieldplus/terrain/tiles';

export type ToGrow = { type: 'world'; world: World } | { type: 'prepared'; body: Parameters<typeof makeWorld>[0]; sun: { heat: number }; seed: number; age: number } | { type: 'want'; names: readonly string[] };
export type FromGrow = { name: string; square: Square };

const N = SIDE * SIDE, R = 6.371e6, M = 19, Q = 8;
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const HERE: Partial<Record<string, keyof typeof LAND>> = { TUNDRA: 'MOSS', GRASS: 'GRASS', SAVANNA: 'STRAW', BOREAL: 'NEEDLE', FOREST: 'BROAD', JUNGLE: 'BROAD', WETLAND: 'MARSH', COLD_DESERT: 'CRUST', HOT_DESERT: 'SAND' };
/** What METRE says lies there (`make.ts` LIES), as the drawer's kinds. */
const LIES: readonly (keyof typeof LAND)[] = ['ROCK', 'GRAVEL', 'SCREE', 'SAND', 'SOIL', 'GRASS', 'STRAW', 'HEATH', 'SEDGE', 'REED', 'SNOW', 'SOIL', 'SOIL', 'ICE', 'ROCK', 'SOIL', 'SAND', 'MOSS', 'SEA', 'FRESH'];
type Raw = { h: Float32Array; up: Float32Array; cs: Float32Array; ch: Float32Array; cw: Float32Array; ground: Uint8Array; lines: Float32Array; layers?: Layers };
type Said = { p: { h: Float32Array; ground: Uint8Array | null; up: Uint16Array; upTo: number }; x: number; y: number; k: number };

/** A thread grows this many pieces of the ladder before it begins its keep anew. */
const HELD = 480;

export class Grower {
  private readonly land: Land;
  /** The same world with nothing kept but its coarse land: what the ball is told by, whatever has been grown meanwhile. */
  private readonly far: Land;
  private metres = new Map<number, Metre>();
  private raws = new Map<string, Raw>();
  constructor(readonly w: World) {
    GROWN.rain = true;
    this.land = makeLand(w); this.land.world = whole(worldSteps(w));
    this.far = { ...makeLand(w), world: this.land.world };
    const { land } = this;
    landUnder.read = (_, x, y, z, wide) => groundAt(land, x, y, z, wide);
  }
  /** A prepared world as its bench made it, its seas fallen. */
  static prepared(m: Extract<ToGrow, { type: 'prepared' }>): Grower { GROWN.rain = true; SEAS.seas = true; return new Grower(makeWorld(m.body, m.sun, m.seed, m.age)); }

  private piece(name: number, l: number): void {
    const { land } = this;
    if (l <= 2) { if (land.kept.has(name)) return; for (const p of parentsOf(name)) this.piece(p, l - 1); whole(pieceSteps(land, name)); return; }
    if (land.deep?.has(name) === true) return;
    for (const p of parentsOf(name)) this.piece(p, l - 1);
    whole(deepSteps(land, name));
  }
  private metre(name: number): Metre { const had = this.metres.get(name); if (had !== undefined) return had; for (const p of metreParents(name)) this.piece(p, 7); const m = makeMetre(this.land, name); this.metres.set(name, m); return m; }
  /** Who has a say at a place, each piece grown. */
  private said(l: number, q: Three): Said[] {
    const n = whoAt(l, q[0], q[1], q[2]), list = Array.from({ length: n }, (_, c) => ({ name: WHO.name[c], x: WHO.x[c], y: WHO.y[c], k: WHO.k[c] }));
    return list.map(({ name, x, y, k }) => { this.piece(name, l); return { p: aboveOf(this.land, name) as unknown as Said['p'], x, y, k }; });
  }
  private heightAt(l: number, q: Three): number { return this.said(l, q).reduce((s, { p, x, y, k }) => s + k * read(p.h, KEEPS, x, y), 0); }
  private coarse(q: Three, wide: number): number { groundAt(this.far, q[0], q[1], q[2], wide); return UNDER[0] * METRES; }

  private raw(name: string): Raw {
    const had = this.raws.get(name); if (had !== undefined) return had;
    const r = name.startsWith('8/') ? this.closest(name) : this.ladder(name);
    this.raws.set(name, r); if (this.raws.size > 160) this.raws.delete(this.raws.keys().next().value as string);
    return r;
  }
  /** Level 8, out of METRE's pieces: their ground with its beds, and what METRE says lies there; its trees painted in as wood seen from above. */
  private closest(name: string): Raw {
    const [l, f, i, j] = name.split('/').map(Number), side = 2 / 4 ** l, a0 = -1 + i * side, b0 = -1 + j * side, step = (side * R) / CORE, P: Three = [0, 0, 0], h = new Float32Array(N), up = new Float32Array(N), ground = new Uint8Array(N), none = new Float32Array(0);
    const lay = Object.fromEntries(LAYERS.map((w) => [w, new Float32Array(N)])) as Pick<Layers, (typeof LAYERS)[number]>;
    for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
      const k = y * SIDE + x; facePoint(f, a0 + ((x - EDGE) / CORE) * side, b0 + ((y - EDGE) / CORE) * side, P);
      const n = whoAt(8, P[0], P[1], P[2]), who = Array.from({ length: n }, (_, c) => [WHO.name[c], WHO.x[c], WHO.y[c], WHO.k[c]]); let top = 0;
      for (const [id, u, v, s] of who) {
        const p = this.metre(id), uu = Math.min(u, 158.99), vv = Math.min(v, 158.99), rd = (g: ArrayLike<number>): number => between(g as Float32Array, 160, uu, vv) * s;
        lay.top[k] += rd(p.h); lay.soil[k] += rd(p.soil) / 1000; lay.sand[k] += rd(p.sand) / 1000; lay.gravel[k] += rd(p.gravel) / 1000; lay.sun[k] += rd(p.sun) / 255; lay.wet[k] += rd(p.wet) / 255;
        if (s > top) { top = s; const c = Math.min(159, Math.round(v)) * 160 + Math.min(159, Math.round(u)); ground[k] = 100 + (p.lies[c] & 127); up[k] = p.wet[c] / 255; lay.worn[k] = p.lies[c] & 128 || p.gravel[c] > 1100 ? 1 : 0; }
      }
    }
    const p = this.metre(pieceOf(8, f, i, j)), mt = metric(a0 + side / 2, b0 + side / 2), layers: Layers = { ...lay, knots: Float64Array.from(p.lines), along: mt.along, skew: mt.skew, over: mt.over, x0: 16, y0: 16, per: 1 }, T = p.trees;
    for (let t = 0; t < T.length; t += 10) {
      if (T[t + 7] > 0) continue;
      const cx = T[t] - 16 + EDGE, cy = T[t + 1] - 16 + EDGE, r = (T[t + 4] * 0.5) / step + 0.3;
      for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(SIDE - 1, cy + r); y += 1) for (let x = Math.max(0, Math.ceil(cx - r)); x <= Math.min(SIDE - 1, cx + r); x += 1) if (Math.hypot(x - cx, y - cy) <= r) ground[y * SIDE + x] |= 128;
    }
    const lines: number[] = [], K = p.lines;
    for (let c = 0; c < K.length; c += 12) {
      const n = K[c + 8]; if (n < 0) continue;
      const x0 = K[c] - 16, y0 = K[c + 1] - 16, x1 = K[n * 12] - 16, y1 = K[n * 12 + 1] - 16, half = K[c + 3] / step + 3;
      if (Math.max(x0, x1) < -half || Math.max(y0, y1) < -half || Math.min(x0, x1) > CORE + half || Math.min(y0, y1) > CORE + half) continue;
      lines.push(x0, y0, x1, y1, K[c + 3], K[c + 7]);
    }
    return { h, up, cs: none, ch: none, cw: none, ground, lines: Float32Array.from(lines), layers };
  }
  /** Down to FIELD: the ladder's heights and rivers, and what the kinds are told by. */
  private ladder(name: string): Raw {
    const { land } = this, [l, f, i, j] = name.split('/').map(Number), side = 2 / 4 ** l, a0 = -1 + i * side, b0 = -1 + j * side, step = (side * R) / CORE, P: Three = [0, 0, 0], G = GROUND;
    // (COUNTRY two samples more all round: its coast is told by the neighbours.)
    const E = l === 2 ? EDGE + 14 : EDGE, S = CORE + 2 * E; let h = new Float32Array(S * S), up = new Float32Array(S * S).fill(1000), ground = new Uint8Array(S * S);
    for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) {
      const k = y * S + x; facePoint(f, a0 + ((x - E) / CORE) * side, b0 + ((y - E) / CORE) * side, P);
      if (l < 2) { h[k] = this.coarse(P, side / CORE); ground[k] = h[k] <= 0 ? G.SEA : G.SLOPE; continue; }
      let z = 0, top = 0;
      for (const { p, x: u, y: v, k: s } of this.said(l, P)) { z += s * read(p.h, KEEPS, u, v); if (s > top) { top = s; const c = Math.min(159, Math.max(0, Math.round(v))) * 160 + Math.min(159, Math.max(0, Math.round(u))); ground[k] = p.ground ? p.ground[c] : p.h[c] <= 0 ? G.SEA : G.SLOPE; up[k] = p.up[c] * p.upTo; } }
      h[k] = z;
    }
    if (l === 2) {
      const was = h.slice(), sea = (k: number): boolean => was[k] <= 0;
      for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) {
        const k = y * S + x; if (was[k] < -150 || was[k] > 90) continue; let shore = false;
        for (let b = -2; b <= 2 && !shore; b += 1) for (let a = -2; a <= 2 && !shore; a += 1) { const u = x + a, v = y + b; if (u >= 0 && v >= 0 && u < S && v < S && sea(v * S + u) !== sea(k)) shore = true; }
        if (!shore || x < E - EDGE || y < E - EDGE || x >= S - E + EDGE || y >= S - E + EDGE) continue;
        let dry = 0;
        for (let n = 0; n < 4; n += 1) { facePoint(f, a0 + ((x - E + (n & 1) * 0.5 - 0.25) / CORE) * side, b0 + ((y - E + (n >> 1) * 0.5 - 0.25) / CORE) * side, P); const { p, x: u, y: v } = this.said(3, P)[0]; if ((p.ground as Uint8Array)[Math.min(159, Math.round(v)) * 160 + Math.min(159, Math.round(u))] !== G.SEA) dry += 1; }
        if (dry >= 3 || (dry === 2 && !sea(k))) { h[k] = Math.max(h[k], 1); ground[k] = G.SLOPE; } else { h[k] = Math.min(h[k], -1); ground[k] = G.SEA; }
      }
      const inner = <T extends Float32Array | Uint8Array>(from: T, to: T): T => { for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) to[y * SIDE + x] = from[(y + E - EDGE) * S + x + E - EDGE]; return to; };
      h = inner(h, new Float32Array(N)); up = inner(up, new Float32Array(N)); ground = inner(ground, new Uint8Array(N));
    }
    // Slopes of COUNTRY and the sky, coarsely.
    const cs = new Float32Array(M * M), ch = new Float32Array(M * M), cw = new Float32Array(M * M), cl = Math.min(l, 2), wide = Math.max(SIZE[2], side / CORE);
    for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) {
      const k = y * M + x, a = a0 + ((x * Q - 8) / CORE) * side, b = b0 + ((y * Q - 8) / CORE) * side, at = (u: number, v: number): number => { facePoint(f, a + u * wide, b + v * wide, P); return l < 2 ? this.coarse(P, SIZE[1]) : this.heightAt(cl, P); };
      cs[k] = Math.hypot(at(1, 0) - at(-1, 0), at(0, 1) - at(0, -1)) / (2 * wide * R); facePoint(f, a, b, P); skyAt(this.w, P[0], P[1], P[2]); ch[k] = SKY[0]; cw[k] = SKY[1];
    }
    const lines: number[] = [];
    if (l >= 2) for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) {
      const ii = i + a, jj = j + b, t = 4 ** l; if (ii < 0 || jj < 0 || ii >= t || jj >= t) continue;
      const id = pieceOf(l, f, ii, jj); this.piece(id, l); const r = riversOf(land, id, 30);
      for (let k = 0; k < r.length; k += 8) {
        const mx = (r[k] + r[k + 3]) / 2, my = (r[k + 1] + r[k + 4]) / 2; if (mx < 15.5 || my < 15.5 || mx >= 144.5 || my >= 144.5) continue;
        const x0 = r[k] - 16 + a * CORE, y0 = r[k + 1] - 16 + b * CORE, x1 = r[k + 3] - 16 + a * CORE, y1 = r[k + 4] - 16 + b * CORE, half = 3 + (0.00105 * Math.sqrt(r[k + 6])) / step;
        if (Math.max(x0, x1) < -half || Math.max(y0, y1) < -half || Math.min(x0, x1) > CORE + half || Math.min(y0, y1) > CORE + half) continue;
        facePoint(f, a0 + ((x0 + x1) / 2 / CORE) * side, b0 + ((y0 + y1) / 2 / CORE) * side, P); lines.push(x0, y0, x1, y1, channelOf(land, r[k + 6], P[0], P[1], P[2]) / 2, r[k + 6]);
      }
    }
    return { h, up, cs, ch, cw, ground, lines: Float32Array.from(lines) };
  }

  /** A square as the drawer has it: who lives there. */
  make(name: string): Square {
    if ((this.land.deep?.size ?? 0) > HELD) { this.land.deep?.clear(); this.metres.clear(); }
    const { h, up, cs, ch, cw, ground, lines, layers } = this.raw(name), [l, f, i, j] = name.split('/').map(Number), side = 2 / 4 ** l, a0 = -1 + i * side, b0 = -1 + j * side, step = (side * R) / CORE, P: Three = [0, 0, 0], kind = new Uint8Array(N), wet = new Uint8Array(N), cover = new Uint8Array(N), G = GROUND, hn = this.w.hillNoise;
    if (layers !== undefined) {
      for (let k = 0; k < N; k += 1) { const wood = ground[k] >= 228, on = ground[k] - (wood ? 128 : 0) - 100; kind[k] = LAND[LIES[on] ?? 'SOIL']; wet[k] = Math.round(255 * Math.min(1, up[k])); cover[k] = wood ? 215 : 0; }
      const cut = new Float32Array(N), over = new Float32Array(N); dig(layers, SIDE, EDGE, h, cut, over);
      return { l, f, i, j, h, kind, wet, cover, lines, layers, cut, up: over };
    }
    const soft = (A: Float32Array, x: number, y: number): number => { const u = Math.min(M - 1.001, Math.max(0, (x - EDGE + 8) / Q)), v = Math.min(M - 1.001, Math.max(0, (y - EDGE + 8) / Q)), c = u | 0, r = v | 0, s = u - c, t = v - r, k = r * M + c; return (A[k] * (1 - s) + A[k + 1] * s) * (1 - t) + (A[k + M] * (1 - s) + A[k + M + 1] * s) * t; };
    // The flat a river has worn beside itself: the great ones' from VALE, the lesser from PARISH. How far off one is, against the half of it.
    const flat = new Float32Array(N).fill(9);
    for (const [from, least, most] of [[4, 6e8, 1e13], [5, 4e7, 6e8]]) {
      const a = Math.min(l, from); if (a < 3 || (from === 5 && l < 5)) continue;
      const t = 4 ** (l - a), I = Math.floor(i / t), J = Math.floor(j / t), L = a === l ? lines : this.raw(nameOf(a, f, I, J)).lines, ox = (i - I * t) * CORE, oy = (j - J * t) * CORE;
      for (let c = 0; c < L.length; c += 6) {
        const w = L[c + 5]; if (w < least || w >= most) continue;
        const half = (0.0165 * Math.sqrt(w)) / step, r = half * 1.5 + 1, x0 = L[c] * t - ox, y0 = L[c + 1] * t - oy, dx = L[c + 2] * t - ox - x0, dy = L[c + 3] * t - oy - y0, m = Math.max(1e-6, dx * dx + dy * dy);
        const xa = Math.max(0, Math.ceil(Math.min(x0, x0 + dx) - r) + EDGE), xb = Math.min(SIDE - 1, Math.floor(Math.max(x0, x0 + dx) + r) + EDGE), ya = Math.max(0, Math.ceil(Math.min(y0, y0 + dy) - r) + EDGE), yb = Math.min(SIDE - 1, Math.floor(Math.max(y0, y0 + dy) + r) + EDGE);
        for (let y = ya; y <= yb; y += 1) for (let x = xa; x <= xb; x += 1) { const u = x - EDGE - x0, v = y - EDGE - y0, q = Math.min(1, Math.max(0, (u * dx + v * dy) / m)), d = Math.hypot(u - q * dx, v - q * dy) / half, k = y * SIDE + x; if (d < flat[k]) flat[k] = d; }
      }
    }
    const steepest = l <= 3 ? 0.36 : l === 4 ? 0.45 : l === 5 ? 0.52 : 0.62;
    // Woods in patches of every size; a size finer than some samples makes the edge soft.
    const WAVES = [150, 64, 27, 11.5, 4.9, 2.1, 0.9, 0.38, 0.16, 0.07].map((km, o) => ({ f: R / (km * 1000), amp: 0.3 * 0.8 ** o, there: smooth(3, 7, (km * 1000) / step), o })), soften = 0.035 + 0.55 * Math.sqrt(WAVES.reduce((n, v) => n + (v.amp * (1 - v.there)) ** 2, 0));
    for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
      const k = y * SIDE + x; facePoint(f, a0 + ((x - EDGE) / CORE) * side, b0 + ((y - EDGE) / CORE) * side, P); const [px, py, pz] = P;
      if (ground[k] === G.LAKE) { kind[k] = LAND.FRESH; continue; }
      if (h[k] <= 0 && (l < 3 || ground[k] === G.SEA)) { kind[k] = LAND.SEA; continue; }
      const xa = Math.min(SIDE - 2, Math.max(1, x)), ya = Math.min(SIDE - 2, Math.max(1, y)), c = ya * SIDE + xa, g = Math.hypot(h[c + 1] - h[c - 1], h[c + SIDE] - h[c - SIDE]) / (2 * step), rain = soft(cw, x, y), sl = soft(cs, x, y), heat = soft(ch, x, y) - (6.5 * Math.max(0, h[k])) / 1000;
      let n = 0; for (const v of WAVES) if (v.there > 0) n += v.amp * v.there * snoise(hn, px * v.f + 3.7 * v.o, py * v.f - 1.9 * v.o, pz * v.f + 0.6 * v.o);
      const low = { stream: 1, lake: 0, sea: 0, up: (up[k] / 6100) * 8, run: () => 1, fp: Math.max(side / CORE, 2.4e-4) }, hollow = 1 - smooth(1, 26, up[k]);
      let who: keyof typeof LAND = HERE[lives(this.w, px, py, pz, heat, rain, ((sl * 0.2454) / 0.19583) * (this.w.eight ? 3 : 1), low)] ?? 'GRASS';
      if (heat < -9 + 5 * n) who = 'SNOW';
      if (g > steepest * (1 + 0.35 * n) && !(who === 'SNOW' && g < steepest * 1.5)) who = 'ROCK';
      else if (who === 'GRASS' || who === 'BROAD' || who === 'NEEDLE') {
        const s = (who === 'GRASS' ? -0.17 : 0.11) + 0.5 * smooth(0.05, 0.4, g) + 0.12 * hollow * (1 - smooth(0.02, 0.1, g)) - 0.75 * (1 - smooth(0.55, 1.05, flat[k] - 0.5 * n)) + n;
        cover[k] = Math.round(127 * smooth(-soften, soften, s)) + (who === 'NEEDLE' || (who === 'GRASS' && heat < 7) ? 128 : 0); who = 'GRASS'; if (flat[k] < 0.13 && n > 0.22 + flat[k]) who = 'MARSH';
      }
      kind[k] = LAND[who]; const s2 = Math.min(1, g); wet[k] = Math.round(255 * Math.min(1, Math.max(0, 0.5 - 0.5 * s2 + 0.2 * hollow * (1 - s2) + 0.25 * n)));
    }
    return { l, f, i, j, h, kind, wet, cover, lines };
  }
}

/** The thread's side: the list it was last told, the first first, a square at a time; a new list is heard between two. */
export function makeGrower(post: (m: FromGrow, over: Transferable[]) => void, later: (run: () => void) => void): (m: ToGrow) => void {
  let own: Grower | null = null, want: string[] = [], going = false;
  const go = (): void => {
    going = false; const name = want.shift(); if (name === undefined || own === null) return;
    const S = own.make(name), over = new Set<ArrayBuffer>(), copy = <T extends Float32Array | Float64Array | Uint8Array>(v: T): T => { const c = v.slice() as T; over.add(c.buffer as ArrayBuffer); return c; }, L = S.layers;
    // (Copies go over: what is grown here is asked again, for what lies under it.)
    post({ name, square: { ...S, h: copy(S.h), kind: copy(S.kind), wet: copy(S.wet), cover: copy(S.cover), lines: copy(S.lines), ...(L === undefined ? {} : { layers: { ...L, ...(Object.fromEntries(LAYERS.map((w) => [w, copy(L[w])])) as Pick<Layers, (typeof LAYERS)[number]>), knots: copy(L.knots) }, cut: copy(S.cut as Float32Array), up: copy(S.up as Float32Array) }) } }, [...over]);
    if (want.length > 0) { going = true; later(go); }
  };
  return (m) => {
    if (m.type === 'want') want = [...m.names]; else { own = m.type === 'world' ? new Grower(m.world) : Grower.prepared(m); want = []; }
    if (!going && want.length > 0) { going = true; later(go); }
  };
}
