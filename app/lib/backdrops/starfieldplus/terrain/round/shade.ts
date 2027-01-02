/**
 * GROUND SHADOWS (docs/lanes/ground-shadows/BRIEF.md): one sun, one shadow, from the blade to the mountain, and the sky's light in the shade.
 *
 * Three reaches that go over into one another. NEAR: all that stands within some twenty metres, by its true shape, two centimetres a sample. MIDDLE: trees, bushes and great stones round about, by the largest of their leaves, each as much broader as makes up
 * for the others; it asks nothing of the eye, so it stays as it is while one walks and turns. FAR: the land itself (`far.ts`). Whatever is drawn asks all three through `sunOn` (`shade-words.ts`).
 *
 * A square is made anew where the sun has gone on or the eye has left its middle, a part of it each picture, and shown when it is whole; then it glides from the last one to it. Who digs or fells has it whole in the very next picture.
 */
import { GONE, LEAVES, SLOTS, WOOD, type CallUp } from './call-up';
import { COUNTRY_ON } from './country-switch';
import { Far, frameOf } from './far';
import { FarFirst } from './far-first';
import { GREAT } from './great-switch';
import type { Part, Things } from './near';
import type { Look } from './round';
import { Roof } from './roof';
import { RADIUS, dot, type Eye, type Square, type Three } from './squares';

/** A list of things as `near.ts` draws it: where each kind begins, how many, and the numbers. */
export type Drawn = { start: Uint32Array; many: Uint32Array; buffer: WebGLBuffer | null };
/** A square of the sun's: its middle and three ways in the place's frame, half its width, and how far toward the sun and away from it anything throws into it. */
export type Way = { middle: Three; su: Three; sv: Three; to: Three; wide: number; deep: number };
export const NEAR_REACH = 18, MIDDLE_REACH = 420;
/** Which leaves the middle reach takes, as a share: one in twenty, 37 cm long. */
export const FEW = 0.05;
const SIZE = [2048, 2048] as const, DEEP = [170, 900] as const;
/** From so many times the smallest near square on the land is left out of it (some 14 metres up). */
const STILL = 2.1;
const RUNS = [0.2, 0.5] as const, cosOf = (d: number): number => Math.cos((d * Math.PI) / 180);
/** The sun's half width as a slope: half a degree across. */
export const DISC = 0.00465;
const wayOf = (to: Three): Pick<Way, 'su' | 'sv' | 'to'> => { const h = Math.hypot(to[0], to[1]) || 1e-6; return { to: [...to], su: [-to[1] / h, to[0] / h, 0], sv: [(-to[0] * to[2]) / h, (-to[1] * to[2]) / h, h] }; };

/** One reach: two layers shown and one that is being made. */
class Reach {
  now: { way: Way; layer: number; /** The land is in it too. */ land: boolean } | null = null; was: { way: Way; layer: number } | null = null; glide = 1; private took = 1; private since = 0;
  job: { way: Way; layer: number; left: Uint32Array; at: Uint32Array; begun: boolean; /** The land is still to be drawn into it. */ land: boolean; holds: boolean } | null = null;
  list: WebGLBuffer | null = null;
  constructor(readonly size: number) {}
  lost(): void { this.now = this.was = null; this.job = null; this.glide = 1; this.list = null; }
  begin(way: Way, call: Pick<CallUp, 'start' | 'many'>, land = false): void { this.job = { way, layer: [0, 1, 2].find((l) => l !== this.now?.layer && l !== this.was?.layer) ?? 0, left: call.many.slice(), at: call.start.slice(), begun: false, land, holds: land }; }
  /** What was being made is whole. `at once`: nothing of the last is shown any more. */
  done(once: boolean): void { const j = this.job; if (j === null) return; this.was = this.now; this.now = { way: j.way, layer: j.layer, land: j.holds }; this.glide = once || this.was === null ? 1 : 0; this.took = Math.max(2, Math.min(40, this.since)); this.since = 0; this.job = null; }
  /** (Where pictures are few it is over in half a second all the same, or the sun would be far on by then.) */
  tick(dt: number): void { this.since += 1; if (this.glide < 1) this.glide = Math.min(1, this.glide + Math.max(1 / this.took, dt / 0.6)); }
}

export type ShadeCard = { gl: WebGL2RenderingContext; shade: WebGLTexture[]; frame: WebGLFramebuffer; compare: WebGLSampler; raw: WebGLSampler };
/** What draws a list into the square that is bound: near.ts, with its own programs. How many faces it was. */
export type Draw = (list: Drawn, way: Way, size: number, middle: boolean) => number;

export class Shade {
  readonly near = new Reach(SIZE[0]); readonly middle = new Reach(SIZE[1]); readonly far: Far; roof: Pick<Roof, 'lost' | 'texture' | 'change' | 'early' | 'prepare' | 'middle' | 'reach'>;
  /** The most faces drawn into the squares in a picture. */
  most = 120_000;
  readonly told = { faces: 0, passes: 0, near: false, middle: false, /** The land's own shade had its share of this picture. */ far: false };
  /** Half the sun's width as a slope; a near or great sun has more. */
  disc = DISC;
  on = true;
  private card: ShadeCard | null = null;
  private eye: Three = [0, 0, 0]; private sun: Three = [0, 0, 1]; private changed = false; private strength = 0; private readonly base: number;
  private ids = new Uint32Array(1 << 15);
  private readonly F: readonly [Three, Three, Three];
  /** (`great-switch.ts`: while the great shadow is off, the far reach as it was before it; `far` is then asked nothing.) */
  private readonly first: FarFirst | null;
  constructor(readonly things: Things, readonly parts: readonly Part[], readonly call: CallUp, get: (l: number, f: number, i: number, j: number) => Square | null, ask: (names: readonly string[]) => void, far: Far | null = null) {
    const q = things.at, l = Math.hypot(q[0], q[2]), e: Three = [q[2] / l, 0, -q[0] / l]; this.F = [e, [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]], [q[0], q[1], q[2]]];
    this.base = Math.round(things.water?.level ?? parts[0]?.lo ?? 0); this.far = far ?? new Far(get, ask); this.far.home = frameOf(q, this.base); this.first = GREAT ? null : new FarFirst(q, this.base, get, ask); this.roof = new Roof(call, parts, this.base);
  }
  lost(): void { this.card = null; this.near.lost(); this.middle.lost(); this.far.lost(); this.first?.lost(); this.roof.lost(); }
  /** THINGS ANYWHERE: a frame whose ways go along with the eye (`things-held.ts`, stand); null: it stays as it is where one landed, and the ball bends away under it. */
  axes: readonly [Three, Three, Three] | null = null;
  /** Its places on the card given back. */
  end(gl: WebGL2RenderingContext): void { const c = this.card; if (c !== null && c.gl === gl) { for (const t of c.shade) gl.deleteTexture(t); gl.deleteFramebuffer(c.frame); gl.deleteSampler(c.compare); gl.deleteSampler(c.raw); for (const r of [this.near, this.middle]) gl.deleteBuffer(r.list); } this.card = null; this.near.lost(); this.middle.lost(); this.roof.lost(); }
  /** The sheet of what stands over each place, told while one is still far off. */
  early(): boolean { return this.roof.early(); }
  /** Somebody dug, heaped or felled there. */
  /** The land close by lies still again. */
  landed(): void { this.stale = true; }
  /** Land is on its way up or down somewhere (`round.ts` says so): the nets were told with other ground than what is drawn. */
  moves = false;
  /** ...and so close by: then the near square is told without the land, or its coarser, higher ground throws a shade over the finer that comes in under it. */
  risesHere = false;
  private stale = false;
  /** WHILE THE SUN RUNS a square is good until it has gone on by so much (degrees: near, middle), for each glides from the last to the new all that while; as soon as it stands each is made as exact as ever. */
  private readonly ran: Three = [0, 0, 1]; private nearLast = false;
  /** Where, all of it together. */
  private where: [number, number, number, number] | null = null;
  /** `what`: the ground dug (`hand.ts`), a tree falling, or something that changed for good. */
  change(x: number, y: number, r: number, what: 'dug' | 'falls' | 'lies' | 'rock' = 'lies'): void { const g = this.where, m = r + 7; this.where = g === null ? [x - m, y - m, x + m, y + m] : [Math.min(g[0], x - m), Math.min(g[1], y - m), Math.max(g[2], x + m), Math.max(g[3], y + m)]; this.changed = true; if (what === 'lies') this.roof.change(x, y, r); const far = this.first ?? this.far; if (what === 'rock') far.rocked(); else if (what !== 'falls') far.dug(); }

  private start(gl: WebGL2RenderingContext): ShadeCard {
    if (this.card !== null && this.card.gl === gl) return this.card; if (this.card !== null) this.lost(); gl.activeTexture(gl.TEXTURE8);
    const shade = SIZE.map((s) => { const t = gl.createTexture() as WebGLTexture; gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT16, s, s, 3); return t; }), sampler = (compare: boolean): WebGLSampler => { const s = gl.createSampler() as WebGLSampler, f = compare ? gl.LINEAR : gl.NEAREST; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, compare ? gl.COMPARE_REF_TO_TEXTURE : gl.NONE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]] as const) gl.samplerParameteri(s, k, v); return s; };
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); for (const r of [this.near, this.middle]) r.list = gl.createBuffer() as WebGLBuffer; return (this.card = { gl, shade, frame: gl.createFramebuffer() as WebGLFramebuffer, compare: sampler(true), raw: sampler(false) });
  }

  /** THE MIDDLE'S LIST: out of the far-off list of every tree the largest leaves and the wood, and all great stones, wherever they stand in the sun's square. */
  private round({ su, sv, to, middle: m, wide, deep }: Way): void {
    const { cut } = this.call, { box, reach, from, first } = cut, need = 1 / Math.sqrt(FEW * 1.3), start = this.wide.start, many = this.wide.many; many.fill(0); let n = 0;
    for (const slot of [2, WOOD + 1, LEAVES + 3]) {
      start[slot] = n; const what = slot === 2 ? 'stone' : slot < LEAVES ? 'wood' : 'leaf', least = what === 'stone' ? 0.6 : what === 'wood' ? 0.05 / 0.08 : need;
      for (let k = 0; k < this.parts.length; k += 1) {
        const p = this.parts[k]; if (p.what !== what || (what === 'stone' ? (p.most as number) < 0.6 : p.thin !== 1)) continue;
        for (let t = first[k]; t < first[k + 1]; t += 1) {
          const o = t * 6, hx = (box[o + 3] - box[o]) / 2, hy = (box[o + 4] - box[o + 1]) / 2, hz = (box[o + 5] - box[o + 2]) / 2; if (hx < 0) continue; const x = box[o] + hx - m[0], y = box[o + 1] + hy - m[1], z = box[o + 2] + hz - m[2], more = wide + 0.5;
          if (Math.abs(x * su[0] + y * su[1]) > more + hx * Math.abs(su[0]) + hy * Math.abs(su[1]) || Math.abs(x * sv[0] + y * sv[1] + z * sv[2]) > more + hx * Math.abs(sv[0]) + hy * Math.abs(sv[1]) + hz * sv[2] || Math.abs(x * to[0] + y * to[1] + z * to[2]) > deep + hx + hy + hz) continue;
          const a = from[t], e = from[t + 1]; if (n + e - a > this.ids.length) { const w = new Uint32Array(this.ids.length * 2); w.set(this.ids); this.ids = w; } for (let i = a; i < e && (what !== 'stone' ? reach[i] > least : cut.few === undefined ? Math.abs(cut.rows[i * 8 + 3]) > 0.5 : Math.abs((cut.few[t] as Float32Array)[(cut.fewAt as Uint32Array)[t] + (i - a) * 4 + 3]) > 0.5); i += 1) if (cut.few !== undefined || cut.rows[i * 8 + 2] > GONE / 2) this.ids[n++] = i + this.call.tagOf(t, i - a);
        }
      }
      many[slot] = n - start[slot];
    }
    this.wide.n = n;
  }
  private readonly wide = { start: new Uint32Array(SLOTS), many: new Uint32Array(SLOTS), n: 0 };
  private readonly slice: Drawn = { start: new Uint32Array(SLOTS), many: new Uint32Array(SLOTS), buffer: null };

  /** So much of what is being made, into its layer. True: it is whole. */
  private go(c: ShadeCard, r: Reach, which: 0 | 1, draw: Draw, most: number, cast: ((way: Way) => number) | null = null): boolean {
    const { gl } = c, j = r.job as NonNullable<Reach['job']>; gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); gl.bindFramebuffer(gl.FRAMEBUFFER, c.frame); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, c.shade[which], 0, j.layer); gl.viewport(0, 0, r.size, r.size); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    if (!j.begun) { gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); j.begun = true; } let left = most; if (j.land && cast !== null) { j.land = false; const n = cast(j.way); this.told.faces += n; left -= n; if (left <= 0) return false; gl.bindFramebuffer(gl.FRAMEBUFFER, c.frame); } const s = this.slice; s.buffer = r.list; s.many.fill(0); let whole = true;
    // (A thing is some two to 320 faces; so many of each a time.)
    for (let g = 0; g < SLOTS && left > 0; g += 1) { if (j.left[g] === 0) continue; const each = g < 3 ? 320 >> (g * 2) : g < 5 ? 2 : g < WOOD ? 6 : 2, n = Math.min(j.left[g], Math.max(64, Math.floor(left / each))); s.start[g] = j.at[g]; s.many[g] = n; j.at[g] += n; j.left[g] -= n; left -= n * each; }
    this.told.faces += draw(s, j.way, r.size, which === 1); for (let g = 0; g < SLOTS; g += 1) if (j.left[g] > 0) whole = false; return whole;
  }
  private keep(gl: WebGL2RenderingContext, r: Reach, ids: Uint32Array, n: number): void { gl.bindBuffer(gl.ARRAY_BUFFER, r.list); gl.bufferData(gl.ARRAY_BUFFER, ids, gl.STREAM_DRAW, 0, Math.max(1, n)); gl.bindBuffer(gl.ARRAY_BUFFER, null); }

  /** One picture's share. `E`: the eye in the frame, over the sea as near.ts has it; `ahead`: where it looks; `floor`: the ground's height under it; `list`: makes the list of all that throws into the near square (`call`). */
  prepare(gl: WebGL2RenderingContext, eye: Eye, E: Three, ahead: Three, floor: number, sun: Three, light: Three, list: (way: Way) => number, draw: Draw, cast: ((way: Way) => number) | null): void {
    const c = this.start(gl), told = this.told; told.faces = 0; told.passes = 0; told.near = told.middle = told.far = false; const up = Math.max(1, E[2] - floor); this.sun = sun; if (this.axes !== null) { for (let k = 0; k < 3; k += 1) for (let v = 0; v < 3; v += 1) this.F[k][v] = this.axes[k][v]; this.eye = [E[0], E[1], E[2]]; } else this.eye = [dot(eye.at, this.F[0]), dot(eye.at, this.F[1]), dot(eye.at, this.F[2]) - RADIUS];
    this.strength = this.on ? strengthAt(up) : 0; if (!this.on) return; if (up > HIGHEST) { this.first?.early(this.eye[0], this.eye[1]); return; } if (sun[2] < -0.08) { this.roof.prepare(gl); return; } /* (Told again from some four degrees before sunrise on: begun with the sun, the first shades of a day were those of the evening before.) */
    this.roof.prepare(gl); const now = this.strength > 0.25; /* (Coming down all of it is begun before it counts, a part each picture; put down close by it is there at once.) */ if (this.first !== null) { this.first.dt = this.far.dt; this.first.moves = this.moves; this.first.prepare(gl, this.eye[0], this.eye[1], sun, now); told.passes = this.first.told.passes; } else { this.far.prepare(gl, eye.at, light, up, COUNTRY_ON ? 1 : eye.tall, now); told.far = true; told.passes = this.far.told.passes; } for (const r of [this.near, this.middle]) r.tick(this.far.dt);
    // THE NEAR SQUARE lies round one's feet, a little ahead, wider by steps the higher one is. Turning the head hardly moves it.
    const low = Math.max(sun[2], 0.03), S: Three = [sun[0], sun[1], low], l = Math.hypot(...S), way = wayOf(S.map((v) => v / l) as Three), step = 2 ** Math.max(0, Math.ceil(Math.log2(up / 7) * 2) / 2), wide = NEAR_REACH * step, flat = Math.hypot(ahead[0], ahead[1]) || 1, on = Math.min(wide * 0.45, wide), feet: Three = [E[0] + (ahead[0] / flat) * on, E[1] + (ahead[1] / flat) * on, floor];
    const runs = dot(this.ran, sun) < 0.9999999999, may_ = runs ? [cosOf(RUNS[0]), cosOf(RUNS[1])] : [0.9999998, 0.9999998]; for (let k = 0; k < 3; k += 1) this.ran[k] = sun[k];
    const stands = (r: Reach, w: number, at: Three, may: number): boolean => { const g = r.job?.way ?? r.now?.way; return g !== undefined && g.wide === w && Math.hypot(g.middle[0] - at[0], g.middle[1] - at[1]) < may && Math.abs(g.middle[2] - at[2]) < w && dot(g.to, way.to) > may_[r === this.near ? 0 : 1]; };
    const about: Three = [E[0], E[1], floor], reach = MIDDLE_REACH * Math.max(1, Math.min(1.5, up / 90));
    // (Where the sun goes on so far in a picture that the near square is due in each, the two take turns: else the middle one never came to its own.)
    const gives = runs && this.nearLast && !this.stale && this.near.now !== null && this.middle.now !== null && (this.middle.job !== null || !stands(this.middle, reach, about, reach * 0.12));
    if (this.changed) this.mend(c, floor, list, draw, cast);
    const once = this.near.now === null && now; let left = once ? 1e9 : this.most * (runs ? Math.min(2.5, Math.max(1, this.far.dt / 0.04)) : 1) /* (while it runs, more where pictures are few) */; const nearWay = (): Way => ({ ...way, middle: snapped(feet, way, (2 * wide) / SIZE[0]), wide, deep: DEEP[0] * Math.max(1, step * 0.7) });
    const lies = cast !== null && !this.risesHere && step < STILL; if (!lies && this.near.now?.land === true) { const w = nearWay(), n = list(w); this.near.job = null; this.near.begin(w, this.call); this.keep(gl, this.near, this.call.ids, n); this.go(c, this.near, 0, draw, 1e9); this.near.done(true); told.near = true; left -= told.faces; } else if (!lies && this.near.job?.holds === true) this.near.job = null;
    if (!gives && this.near.job === null && (this.near.now === null || this.stale || !stands(this.near, wide, feet, wide * 0.16))) { const w = nearWay(), n = list(w); this.stale = false; this.near.begin(w, this.call, lies); this.keep(gl, this.near, this.call.ids, n); }
    if (!gives && this.near.job !== null) { if (this.go(c, this.near, 0, draw, left, cast)) this.near.done(once); told.near = true; left -= told.faces; } this.nearLast = told.near;
    const all = this.middle.now === null && now; if (this.middle.job === null && (this.middle.now === null || (!told.near && !stands(this.middle, reach, about, reach * 0.12)))) { const w: Way = { ...way, middle: snapped(about, way, (2 * reach) / SIZE[1]), wide: reach, deep: DEEP[1] }; this.round(w); this.middle.begin(w, this.wide); this.keep(gl, this.middle, this.ids, this.wide.n); }
    if (this.middle.job !== null && (all || left > 2000)) { if (this.go(c, this.middle, 1, draw, all ? 1e9 : left)) this.middle.done(all); told.middle = true; }
  }
  /** WHAT WAS DUG OR FELLED is gone from both squares in this very picture: the piece of them it can have thrown into is wiped and told anew, no more. What was being made meanwhile is begun again. */
  private mend(c: ShadeCard, floor: number, list: (way: Way) => number, draw: Draw, cast: ((way: Way) => number) | null): void {
    const { gl } = c, [x0, y0, x1, y1] = this.where ?? [0, 0, 0, 0], low = floor - 60, tall = floor + 90; this.changed = false; this.where = null;
    [this.near, this.middle].forEach((r, which) => {
      r.job = null; const g = r.now; if (g === null) return; r.glide = 1; const { way } = g, M = way.middle, span = (a: Three): [number, number] => { let lo = 1e9, hi = -1e9; for (let k = 0; k < 8; k += 1) { const v = ((k & 1 ? x1 : x0) - M[0]) * a[0] + ((k & 2 ? y1 : y0) - M[1]) * a[1] + ((k & 4 ? tall : low) - M[2]) * a[2]; lo = Math.min(lo, v); hi = Math.max(hi, v); } return [Math.max(-way.wide, lo), Math.min(way.wide, hi)]; };
      const [u0, u1] = span(way.su), [v0, v1] = span(way.sv); if (u1 <= u0 || v1 <= v0) return; const u = (u0 + u1) / 2, v = (v0 + v1) / 2, part: Way = { ...way, middle: [0, 1, 2].map((k) => M[k] + way.su[k] * u + way.sv[k] * v) as Three, wide: Math.max(u1 - u0, v1 - v0) / 2 + 1 }, at = (w: number): number => ((w / way.wide) * 0.5 + 0.5) * r.size;
      if (which === 0) { const n = list(part); this.keep(gl, r, this.call.ids, n); r.begin(way, this.call, cast !== null && g.land); } else { this.round(part); r.begin(way, this.wide); this.keep(gl, r, this.ids, this.wide.n); }
      const j = r.job as Reach['job']; if (j === null) return; (j as { layer: number }).layer = g.layer; gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(at(u0)), Math.floor(at(v0)), Math.ceil(at(u1)) - Math.floor(at(u0)), Math.ceil(at(v1)) - Math.floor(at(v0))); this.go(c, r, which as 0 | 1, draw, 1e9, cast); gl.disable(gl.SCISSOR_TEST); r.job = null;
    });
  }

  private readonly rows = new Float32Array(48);
  /** All that `shade-words.ts` asks, for a program that is in use. `axes`: the frame's east, north and up in the program's own ways (null: they are the frame's own). `back`: what the lit ground throws back. */
  tell(gl: WebGL2RenderingContext, at: Record<string, WebGLUniformLocation | null>, land: boolean, back: ArrayLike<number>): void {
    const c = this.card, first = this.first?.tell() ?? null, far = (this.first === null ? this.far.tell() : first) !== null, ready = this.sun[2] < -0.02 || (far && this.near.now !== null && this.middle.now !== null), high = GREAT && this.strength <= 0, out = (v: Three): Three => (land ? ([0, 1, 2].map((k) => v[0] * this.F[0][k] + v[1] * this.F[1][k] + v[2] * this.F[2][k]) as Three) : v), E = this.eye, day = this.sun[2] >= -0.02 && (high || (this.near.now !== null && this.middle.now !== null));
    /* (From higher up the squares count for nothing and are no longer waited for; the land's shade stays.) */
    gl.uniform4f(at.uShadeOn, c === null || (high ? !far && day : !ready) ? 0 : !GREAT ? this.strength : this.on ? this.far.strength : 0, day ? 1 : 0, this.disc, this.strength); places(gl, at); if (at.uRoofAt) gl.uniform3f(at.uRoofAt, this.roof.middle[0], this.roof.middle[1], this.roof.reach); if (c === null) return;
    [out([1, 0, 0]), out([0, 1, 0]), out([0, 0, 1])].forEach((a, k) => { const n = (['uFx', 'uFy', 'uFz'] as const)[k]; if (at[n]) gl.uniform4f(at[n] as WebGLUniformLocation, a[0], a[1], a[2], E[k] - (k === 2 ? this.base : 0)); }); if (at.uBack) gl.uniform3f(at.uBack, back[0], back[1], back[2]);
    const V = this.rows, layers = [0, 0, 0, 0], sizes = [1, 1, 1, 1], deeps = [1, 1, 1, 1]; [this.near.was, this.near.now, this.middle.was, this.middle.now].forEach((g0, k) => { const r = k < 2 ? this.near : this.middle, g = g0 ?? r.now; if (g === null) return; const { way, layer } = g, d = [way.middle[0] - E[0], way.middle[1] - E[1], way.middle[2] - (E[2] + (this.axes !== null ? 0 : (E[0] * E[0] + E[1] * E[1]) / (2 * RADIUS)))]; layers[k] = layer; sizes[k] = way.wide; deeps[k] = way.deep; [way.su, way.sv, way.to].forEach((a, m) => { const s = m < 2 ? 0.5 / way.wide : -0.5 / way.deep, o = out(a); for (let q = 0; q < 3; q += 1) V[k * 12 + m * 4 + q] = o[q] * s; V[k * 12 + m * 4 + 3] = 0.5 - (a[0] * d[0] + a[1] * d[1] + a[2] * d[2]) * s; }); });
    gl.uniform4fv(at.uSq, V); gl.uniform4f(at.uSqLayer, layers[0], layers[1], layers[2], layers[3]); gl.uniform4f(at.uSqWide, sizes[0], sizes[1], sizes[2], sizes[3]); gl.uniform4f(at.uSqDeep, deeps[0], deeps[1], deeps[2], deeps[3]); gl.uniform2f(at.uSqGlide, this.near.glide, this.middle.glide);
    if (this.first === null) this.far.put(gl, at, land ? null : (v) => [dot(v, this.F[0]), dot(v, this.F[1]), dot(v, this.F[2])], this.disc, 12);
    else {
      const flat = Math.max(1e-3, Math.hypot(this.sun[0], this.sun[1])), tan = this.sun[2] / flat; if (first !== null) { gl.uniform4fv(at.uFarNets, first.nets); gl.uniform4f(at.uFarHow, first.base - this.base, first.loose, first.glide, this.disc * (1 + tan * tan)); gl.uniform3f(at.uFarSun, this.sun[0] / flat, this.sun[1] / flat, tan); } else gl.uniform4f(at.uFarHow, 0, 0, 1, 0);
      gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D_ARRAY, first?.texture ?? null);
    }
    [c.shade[0], c.shade[1], c.shade[0], c.shade[1]].forEach((t, k) => { gl.activeTexture(gl.TEXTURE8 + k); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.bindSampler(8 + k, k < 2 ? c.compare : c.raw); }); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, this.roof.texture); gl.activeTexture(gl.TEXTURE0);
  }
  /** Nothing of it is left bound. */
  clear(gl: WebGL2RenderingContext): void { for (let k = 0; k < 6; k += 1) { gl.activeTexture(gl.TEXTURE8 + k); gl.bindTexture(k < 5 ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, null); gl.bindSampler(8 + k, null); } gl.activeTexture(gl.TEXTURE0); }
}
/** Over so many metres nothing of it is made; and how much of all this there is, so high over the ground. */
export const HIGHEST = 2600;
export const strengthAt = (up: number): number => Math.min(1, Math.max(0, (1300 - up) / 700));
/** THE LAND'S SHADE ALONE, for the land's program where nothing near is made ready (`round.ts`): the squares and the sheet of leaves are told to lie nowhere. `high`: how high the sun stands there, as its sine. */
const NONE = new Float32Array(48);
export function bare(gl: WebGL2RenderingContext, at: Record<string, WebGLUniformLocation | null>, far: Far, on: boolean, high: number, back: ArrayLike<number>): void {
  places(gl, at); const day = high >= -0.02, known = far.put(gl, at, null, DISC, 12); gl.uniform4f(at.uShadeOn, on && (known || !day) ? far.strength : 0, day ? 1 : 0, DISC, 0); gl.uniform3f(at.uBack, back[0], back[1], back[2]);
  gl.uniform4fv(at.uSq, NONE); gl.uniform2f(at.uSqGlide, 1, 1); for (const n of ['uFx', 'uFy', 'uFz']) if (at[n]) gl.uniform4f(at[n] as WebGLUniformLocation, 0, 0, 0, 1e9);
}
/** What the lit ground and the leaves about a place throw back, where no sky reaches: the meadow's own ink in the light there is. */
export function thrownBack(look: Look, high: number, out: Three): Three { const g = look.grown, up = Math.max(0, high); for (let c = 0; c < 3; c += 1) out[c] = (g[c] * 0.7 + g[3 + c] * 0.3) * (look.skyInk[c] * 0.6 + look.sunInk[c] * 0.67 * up) * 1.4; return out; }
/** Where a program finds the six pictures: each of its own, bound or not, or a card won't draw with it. */
export function places(gl: WebGL2RenderingContext, at: Record<string, WebGLUniformLocation | null>): void { ['uShadeN', 'uShadeM', 'uShadeNz', 'uShadeMz', 'uFar', 'uRoof'].forEach((n, k) => { if (at[n]) gl.uniform1i(at[n] as WebGLUniformLocation, 8 + k); }); }
/** A square's middle put on whole samples, so that nothing swims as one walks. */
function snapped(at: Three, w: Pick<Way, 'su' | 'sv' | 'to'>, step: number): Three { const n = [w.su, w.sv, w.to].map((a) => Math.floor(dot(at, a) / step) * step); return [0, 1, 2].map((k) => n[0] * w.su[k] + n[1] * w.sv[k] + n[2] * w.to[k]) as Three; }
