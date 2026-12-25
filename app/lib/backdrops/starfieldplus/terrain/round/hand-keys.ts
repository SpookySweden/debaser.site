/**
 * THE HAND'S KEYS (docs/lanes/hand-on-the-land/BRIEF.md, 7): what a page needs so that somebody can raise a rock, lower the ground, take back what was done and hurry the clock; and a ring on the ground that shows how wide the hand is.
 * It knows no page: whoever owns the keys and the wheel says what was pressed (`down`, `up`, `wheel`), calls `step` before a picture is made ready and `draw` after it is drawn, and shows `words`. Until the hand is taken up (`on`) nothing is made
 * and nothing is asked.
 */
import { Hand, type Stroke } from './hand';
import { rounded, type HandStore } from './hand-store';
import { Lakes } from './lakes';
import { ROCK } from './raise';
import { Ahead } from './programs';
import type { Round } from './round';
import { RADIUS, dot, type Eye, type Square, type Three } from './squares';

export type HandKey = 'raise' | 'lower' | 'back' | 'hurry';
/** So many of the world's seconds go by in one of ours while the clock is hurried: an hour. */
const HURRY = 3600;
/** To point, any land will do that is drawn there: finer squares of a far place may not have grown yet, and a key that does nothing is worse than a rock a little aside. */
const POINTS = 2;
/** Points of the ring. */
const RING = 96;
/** A pit is dug a stroke at a time, so many a second, each so deep against its width. */
const PITS = 6, PIT = 0.06;
/** TAKING BACK GOES ON WHILE ITS KEY IS HELD: the second stroke so many seconds after the first, each wait then shorter than the last by so much, down to the shortest. (Ten seconds' pit, sixty strokes, is gone in some four.) */
const AGAIN = { first: 0.45, next: 0.22, less: 0.88, least: 0.03 };
const HEAD = '#version 300 es\nprecision highp float;\n';
const RINGS = { ring: [`${HEAD}layout(location = 0) in vec3 a; uniform mat3 uLook; uniform vec2 uLens; void main() { vec3 v = uLook * a; gl_Position = vec4(v.x * uLens.x, -v.y * uLens.y, 0, v.z); }`, `${HEAD}uniform vec3 uInk; out vec4 o; void main() { o = vec4(uInk, 1); }`] } as const;

export class HandKeys {
  /** The hand is out: only then does anything here cost anything. */
  on = false;
  /** Half as wide as the hand is set, metres. */
  half = 60;
  /** How far the world's clock has been hurried on, seconds. */
  ahead = 0;
  /** Where the hand points, in the hand's frame; null: at no ground. */
  aim: { x: number; y: number; z: number } | null = null;
  private readonly held = new Set<HandKey>();
  private rising: { x: number; y: number; up: number } | null = null;
  private wait = 0;
  private again: { left: number; next: number } = { left: 0, next: 0 };
  /** How many strokes this holding of the key has taken back. */
  taken = 0;
  private now = 0;
  private ring: { gl: WebGL2RenderingContext; made: Ahead; v: WebGLVertexArrayObject; b: WebGLBuffer } | null = null;
  /** `raw`: the land as nobody touched it. `store`, `place`: where strokes are kept, and under what name (`hand-store.ts`). */
  private readonly raw: (l: number, f: number, i: number, j: number) => Square | null;
  constructor(private readonly round: Round, raw: (l: number, f: number, i: number, j: number) => Square | null, private readonly at: Three, private readonly high: number, private readonly store: HandStore | null = null, private readonly place = '') { this.raw = (l, f, i, j) => (l > 8 ? null : raw(l, f, i, j)); /* (To point, land of 1.5 m a sample is fine enough; finer squares would be made for it all along the way.) */ }

  /** What was done here before comes back. The clock goes on from the last of it at the least: nobody finds a rock that hasn't risen yet. */
  async back(clock: number): Promise<number> { const L = (await this.store?.read(this.place)) ?? []; if (L.length === 0) return 0; const hand = this.hand(); for (const s of L) { if (s.rock === true) this.rocks(); hand.dig(s); this.ahead = Math.max(this.ahead, (s.at ?? 0) - clock); } return L.length; }
  private hand(): Hand { if (this.round.hand === null) { const h = new Hand(this.at, this.high); this.round.hand = h; if (this.round.near !== null) { h.call = this.round.near.call; this.round.near.hand = h; } } return this.round.hand; }
  private rocks(): Lakes { const h = this.hand(); return (h.lakes ??= new Lakes(h)); }

  down(key: HandKey): void { if (!this.on) return; if (key === 'back' && !this.held.has('back')) { this.taken = 0; this.again = { left: AGAIN.first, next: AGAIN.next }; this.takeBack(); } this.held.add(key); }
  up(key: HandKey): void { this.held.delete(key); if (key === 'raise') this.letGo(); }
  /** The page lost the keys (another window, the hand put away): what is rising stays as high as it is. */
  drop(): void { this.held.clear(); this.letGo(); }
  /** The wheel sets the width while the hand is out; false: it is the page's own. */
  wheel(steps: number): boolean { if (!this.on || this.rising !== null) return this.on; this.half = Math.min(ROCK.most, Math.max(ROCK.least, this.half * 1.12 ** steps)); return true; }
  /** How high a rock of that width may get. */
  get most(): number { return Math.min(ROCK.high, Math.max(ROCK.low, this.half * 0.45)); }

  private keep(s: Stroke): void { void this.store?.add(this.place, s); }
  private letGo(): void { if (this.rising === null) return; this.rising = null; const s = this.hand().letGo(this.now, rounded); if (s !== null) this.keep(s); }
  private takeBack(): void { const h = this.round.hand; if (h === null) return; const s = h.newest(); if (s !== null && h.takeBack(s)) { this.taken += 1; void this.store?.remove(this.place, s); } }
  /** ALL OF IT AT ONCE, what lies in the store from earlier days too. */
  takeAll(): void { this.letGo(); const h = this.round.hand; if (h !== null) for (let s = h.newest(); s !== null && h.takeBack(s); s = h.newest()); void this.store?.clear(this.place); }
  /** How many strokes stand and aren't on their way out. */
  get stands(): number { return this.round.hand?.stays ?? 0; }

  /** Where the way through a cell of the picture meets the ground: some two hundred heights are asked. */
  private pointed(eye: Eye, px: number, py: number): HandKeys['aim'] {
    const hand = this.hand(), [e, n, u] = hand.frame, a = (px - eye.w / 2) * eye.cell, b = (py - eye.h / 2) * eye.cell, d = [0, 1, 2].map((c) => eye.ahead[c] + a * eye.right[c] + b * eye.down[c]), l = Math.hypot(...d);
    const over = (t: number): { x: number; y: number; z: number; by: number } | null => { const p = [0, 1, 2].map((c) => eye.at[c] + (d[c] / l) * t), k = dot(p, u); if (k <= 0) return null; const x = (dot(p, e) / k) * RADIUS, y = (dot(p, n) / k) * RADIUS, g = hand.heightAt(x, y, this.raw, POINTS); return g === null ? null : { x, y, z: g.z, by: Math.sqrt(dot(p, p)) - RADIUS - g.z * eye.tall }; };
    let was = 0; for (let t = 0.8; t < 40_000; t *= 1.055) { const o = over(t); if (o === null) { was = t; continue; } if (o.by > 0) { was = t; continue; } let lo = was, hi = t, at = o; for (let k = 0; k < 10; k += 1) { const m = (lo + hi) / 2, q = over(m); if (q !== null && q.by <= 0) { hi = m; at = q; } else lo = m; } return { x: at.x, y: at.y, z: at.z }; }
    return null;
  }
  /** Before a picture is made ready. `px`, `py`: the cell pointed at; `clock`: the world's time, seconds, as the page has it. What it is now, hurried: the page's own clock may follow. */
  step(gl: WebGL2RenderingContext, eye: Eye, dt: number, clock: number, px = eye.w / 2, py = eye.h / 2): number {
    if (this.on && this.held.has('hurry')) this.ahead += dt * HURRY; this.now = clock + this.ahead; const lakes = this.round.hand?.lakes ?? null; if (lakes !== null) lakes.now = this.now; if (!this.on) return this.now;
    if (this.rising === null) this.aim = this.pointed(eye, px, py); const { aim } = this;
    if (this.held.has('raise') && aim !== null) { if (this.rising === null) { this.rocks(); this.round.readyRocks(gl); this.rising = { x: Math.round(aim.x * 100) / 100, y: Math.round(aim.y * 100) / 100, up: 0 }; this.half = Math.round(this.half * 100) / 100; } const r = this.rising; r.up = Math.min(this.most, r.up + dt * Math.max(3, this.most * 0.7)); this.hand().rise(r.x, r.y, this.half, r.up, this.most); }
    if (this.held.has('back')) { const a = this.again; a.left -= dt; while (a.left <= 0) { this.takeBack(); a.left += a.next; a.next = Math.max(AGAIN.least, a.next * AGAIN.less); } }
    if (this.held.has('lower') && aim !== null) { this.wait -= dt; if (this.wait <= 0) { this.wait = 1 / PITS; const s = rounded({ x: aim.x, y: aim.y, r: Math.min(this.half, 60), deep: Math.min(this.half, 60) * PIT, at: this.now }); this.hand().dig(s); this.keep(s); } }
    return this.now;
  }
  /** How the newest lake stands; nothing where there is none. */
  lake(): string { const L = this.round.hand?.lakes ?? null; if (L === null || L.list.length === 0) return ''; const q = L.stands(L.list.length - 1); if (q.basin === null) return ''; return q.full ? 'THE LAKE RUNS OVER' : `THE LAKE IS ${(q.level - q.basin.low).toFixed(1)} M DEEP, ${Math.max(0, q.basin.sill - q.level).toFixed(1)} M TO THE RIM`; }
  /** Where the newest lake lies for whoever looks: 'behind': beyond the rock that holds it; 'back': behind oneself; null: in sight, or there is none that stands. */
  hides(eye: Eye): 'behind' | 'back' | null {
    const hand = this.round.hand, L = hand?.lakes ?? null; if (hand === null || L === null || L.list.length === 0) return null; const k = L.list.length - 1, { basin: b, level, full } = L.stands(k), R = L.list[k].rocks; if (b === null || (!full && level - b.low < 2)) return null;
    const wide = Math.sqrt(b.from.length); let x = 0, y = 0, n = 0; for (let q = 0; q < b.from.length; q += 1) if (b.from[q] < level) { x += b.x0 + (q % wide) * b.one; y += b.y0 + Math.floor(q / wide) * b.one; n += 1; } if (n === 0) return null; x /= n; y /= n;
    const [e, m, u] = hand.frame, w = dot(eye.at, u), px = (dot(eye.at, e) / w) * RADIUS, py = (dot(eye.at, m) / w) * RADIUS, rx = R.reduce((s, r) => s + r.x, 0) / R.length, ry = R.reduce((s, r) => s + r.y, 0) / R.length;
    if ((x - px) * dot(eye.ahead, e) + (y - py) * dot(eye.ahead, m) < 0) return 'back'; return (x - rx) * (rx - px) + (y - ry) * (ry - py) > 0 ? 'behind' : null;
  }
  /** How high the rock is by now that is just rising (metres); null: none is. */
  get rises(): number | null { return this.rising?.up ?? null; }
  /** Words on keys, no pictures. `name`: what a key is called on this page. */
  words(name: Record<HandKey, string>): string {
    if (!this.on) return ''; const wide = Math.round(this.half * 2), s = this.rising, says = this.lake(), lake = says === '' ? '' : ` · ${says}`;
    return `${name.raise} RAISE ROCK${s === null ? '' : ` ${s.up.toFixed(0)} M`} · ${name.lower} LOWER · ${name.back} TAKE BACK · ${name.hurry} HURRY THE CLOCK · WHEEL ${wide} M WIDE${lake}`;
  }
  /**
   * THE RING'S PROGRAM IS MADE LIKE ALL OTHERS (`programs.ts`), beforehand and a bite at a time, and nothing is asked of it before the card says that it is done: asked at its first drawing, it held the page up for two thirds of a second.
   * Once a picture, before that is made ready. True: it can be drawn. Until then there is no ring.
   */
  ready(gl: WebGL2RenderingContext): boolean {
    if (gl.isContextLost()) return false;
    if (this.ring === null || this.ring.gl !== gl) { const v = gl.createVertexArray() as WebGLVertexArrayObject, b = gl.createBuffer() as WebGLBuffer; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(RING * 3), gl.STREAM_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0); gl.bindVertexArray(null); this.ring = { gl, made: new Ahead(gl, 'hand', RINGS, this.round.bites), v, b }; }
    const { made, v } = this.ring; if (!made.ready) made.look(() => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { into: null, w: 1, h: 1, corners: v, go: () => gl.drawArrays(gl.LINES, 0, 2) }; }); return made.ready;
  }
  /** The ring, over the picture that is there. */
  draw(gl: WebGL2RenderingContext, eye: Eye): void {
    if (!this.on || this.aim === null || !this.ready(gl) || this.ring === null) return; const hand = this.hand(), [e, n, u] = hand.frame, c = this.rising ?? this.aim, V = new Float32Array(RING * 3); let z = this.aim.z;
    for (let k = 0; k < RING; k += 1) { const a = (k / RING) * 2 * Math.PI, x = c.x + this.half * Math.cos(a), y = c.y + this.half * Math.sin(a), g = hand.heightAt(x, y, this.raw, POINTS); if (g !== null) z = g.z; const p = [0, 1, 2].map((i) => u[i] + (x * e[i] + y * n[i]) / RADIUS), l = Math.hypot(...p), r = RADIUS + (z + 0.25) * eye.tall; for (let i = 0; i < 3; i += 1) V[k * 3 + i] = (p[i] / l) * r - eye.at[i]; }
    const { made, v, b } = this.ring, { p, at } = made.done.ring, { right: R, down: D, ahead: A } = eye, busy = this.rising !== null; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(p); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STREAM_DRAW); gl.uniformMatrix3fv(at.uLook, false, [R[0], D[0], A[0], R[1], D[1], A[1], R[2], D[2], A[2]]); gl.uniform2f(at.uLens, 2 / (eye.w * eye.cell), 2 / (eye.h * eye.cell)); gl.uniform3f(at.uInk, busy ? 1 : 0.96, busy ? 0.78 : 0.94, busy ? 0.3 : 0.86); gl.drawArrays(busy ? gl.LINE_LOOP : gl.LINES, 0, RING); gl.bindVertexArray(null);
  }
}
