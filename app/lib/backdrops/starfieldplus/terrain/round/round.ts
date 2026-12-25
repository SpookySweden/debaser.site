/**
 * ROUND GROUND (docs/lanes/round-ground/BRIEF.md): one drawer for a world's land, from high orbit to the bank. The land under one is the same drawing all the way: a finer square comes in lying on the one above it, in its
 * colours, and rises into its own shape and its own colours by nearness (and never faster than `EASE`). Nothing on the site reads this yet.
 *
 * It is `land(gl, w, h)` of `last-hand.ts`: it draws into the bound canvas, over the sky that is there. The colour of the ground is worked out once for a square, into its SKIN, and only read after that; so a picture costs its
 * faces and three readings a look. All it holds on the card can be made again from the squares (`lost`).
 */
import { ABOVE, CHANCE, CORNER_TEXELS, PROGRAMS, SKIN, chancePairs } from './words';
import type { Near } from './near';
import { RIVERS, paleOf, through } from './paper';
import { COUNTRY, THROWERS, airWay, airsAt, brooks } from './paper-country';
import { places, type Way } from './shade';
import { CORE, FAINT, FLOATS, FACES, RADIUS, SIDE, MESHES, cornersOf, dot, makeNode, meshFor, meshIndex, nameOf, pick, placeIn, splitAt, standAt, unhidden, type Eye, type Node, type Pick, type Square, type Three } from './squares';

/** Where squares come from: what is there now, or null; `ask` tells what is wanted next, the first the most. */
export type Source = { get(l: number, f: number, i: number, j: number): Square | null; ask(names: readonly string[]): void };
/** Everything about colour and light, as numbers: `inksFor`, `lightOn`, `airForCard` and the sky give them (`look.ts`). */
export type Look = { /** The map's inks in its three lights (paper.ts). */ paper: readonly number[]; /** The country's two woods (paper-country.ts). */ woods: readonly number[]; ink: Float32Array; grown: Float32Array; /** What lies close by, before what stands on it shades it (`MATTERS`). */ matters: Float32Array; sun: Three; sunInk: Three; skyInk: Three; there: Three; round: Three; air: { uAirClean: number[]; uAirLow: number[]; uAirBend: number[] } };
export type Knobs = { stepCells: number; deepest: number; faces: number; skins: number; ease: number; most: number; looks: number };
/** The most a picture may hold: this lane's budget (BRIEF, 1, and what the small chip said since). */
export const BUDGET = { faces: 300_000, skinLooks: 33_000 };
/** A step of the mesh is this many cells wide at the most (half that at the least), and wider only where `faces` would be passed; skins made new in a picture; seconds a square takes to rise; steps of 255 a cell may go in a picture while the eye is still; looks a cell at an edge. */
export const KNOBS: Knobs = { stepCells: 7, deepest: 11, faces: BUDGET.faces, skins: 2, ease: 0.9, most: 8, looks: 4 };
const SLOTS = 4096, LAYERS = 400, NEAR = 0.04, FAR = 2e8, CORNERS_A_PICTURE = 32;

/** A river comes into sight where its own land is so many samples (and so, there, cells) across, and is wholly there at so many. By nearness alone. */
const PLAIN = [8, 44] as const;
/** The ground's grain is whole up to the first height over the ground (metres) and gone from the second on, where other drawings take over; it goes by the height's logarithm. */
const GRAIN = [120, 160] as const;
export const grainFrom = (up: number): number => { const t = Math.min(1, Math.max(0, Math.log(Math.max(1, up) / GRAIN[0]) / Math.log(GRAIN[1] / GRAIN[0]))); return 1 - t * t * (3 - 2 * t); };
/** Where a square of level 1 has its place among the 96. */
const broadAt = (f: number, i: number, j: number): number => f * 16 + j * 4 + i;
type Skin = { /** Where its map's sheet lies among the sheets (there are as many as skins, or a far coarse piece would lose its place to near ones); -1: it has none. */ map: number; layer: number; seen: number; sun: Three; name: string };
type Program = { p: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };
export type Told = { faces: number; nodes: number; made: number; corners: number; waiting: number; finest: number; step: number; faint: number; levels: number[] };

/** The longest unseen goes first; but one of the coarsest (levels 0 to 2) some twenty seconds later, for it is wanted again from nearly everywhere, and without it a far horizon stands in one great piece. */
const keptTill = (s: Skin): number => s.seen + (s.name[1] === '/' && s.name < '3' ? 1200 : 0);

export class Round {
  readonly roots: Node[] = [0, 1, 2, 3, 4, 5].map((f) => makeNode(0, f, 0, 0, null));
  readonly drawn: Pick[] = [];
  readonly missing: Pick[] = [];
  readonly shown: Pick[] = [];
  private held = new Set<Node>();
  readonly told: Told = { faces: 0, nodes: 0, made: 0, corners: 0, waiting: 0, finest: 0, step: 0, faint: 0, levels: [] };
  knobs: Knobs = { ...KNOBS };
  /** What stands and lies there; null: the bare land. */
  near: Near | null = null;
  private skins = new Map<string, Skin>();
  private free: number[] = [];
  private freeMaps: number[] = [];
  private slots: (Node | null)[] = [];
  private base = new Float32Array(SLOTS);
  /** Nothing has been seen yet (the first pictures, a card given back, an eye that was put elsewhere): what comes needn't rise. */
  fresh = true;
  private frame = 0;
  /** How many cells wide a step may be in this picture. */
  private step = KNOBS.stepCells;
  /** How wrong, in cells, a node may be drawn with fewer corners. */
  private faint: number = FAINT[0];
  private card: { gl: WebGL2RenderingContext; P: Record<string, Program>; corners: WebGLTexture; h: WebGLTexture; skin: WebGLTexture[]; /** The map's sheets (paper.ts): being made, every square's, whose each is (as `places`), and the frame it is made in. */ sheet: WebGLTexture; mapPlaces: WebGLTexture; sheets: WebGLTexture; sheetFrame: WebGLFramebuffer; /** The country's sheets and what they are made from (paper-country.ts). */ lands: WebGLTexture; calm: WebGLTexture; calmFrame: WebGLFramebuffer; /** ...the ways to its rivers; the broad land of level 1, a place for each of its 96 squares. */ ways: WebGLTexture; wayFrame: WebGLFramebuffer; broad: WebGLTexture; layers: number; kind: WebGLTexture; river: WebGLTexture; rivers: WebGLTexture; /** The rivers' cuts (THE LAND'S RECORD): being made, and every skin's; and the frame it is made in. */ cut: WebGLTexture; cuts: WebGLTexture; cutFrame: WebGLFramebuffer; /** The grain's chance numbers. */ chances: WebGLTexture; /** Each skin's square: its place on the face (of 1,024) and its level. */ places: WebGLTexture; lays: WebGLTexture[]; half: WebGLTexture[][]; frames: WebGLFramebuffer[]; riverFrame: WebGLFramebuffer; copy: WebGLFramebuffer; mesh: WebGLVertexArrayObject; each: WebGLBuffer; bars: WebGLVertexArrayObject; bar: WebGLBuffer; none: WebGLVertexArrayObject; /** Its own picture of the land, the one shown before, and their depth; made for a size. */ own: { w: number; h: number; t: WebGLTexture[]; f: WebGLFramebuffer[]; /** Where it is drawn, some looks a cell. */ m: WebGLFramebuffer; b: WebGLRenderbuffer[]; /** What lies under the water: the picture before it, and its depth. */ u: { t: WebGLTexture[]; f: WebGLFramebuffer } } | null } | null = null;
  private row = new Float32Array(FLOATS);
  private rows = new Float32Array(SLOTS * 20);
  constructor(readonly source: Source, public look: Look) {}

  /** The card was lost, or is another: all of it is made again as it is asked for. */
  lost(): void {
    this.card = null; this.near?.lost(); this.skins.clear(); this.free = []; this.slots = [];
    const clear = (n: Node): void => { n.slot = -1; n.risen = 0; n.kids?.forEach(clear); };
    this.roots.forEach(clear); this.fresh = true;
  }

  /** Its own picture is made anew (another number of looks at an edge). */
  sized(): void { if (this.card?.own) this.card.own.w = 0; }

  private start(gl: WebGL2RenderingContext): NonNullable<Round['card']> {
    if (this.card !== null && this.card.gl === gl) return this.card;
    if (this.card !== null) this.lost();
    gl.getExtension('EXT_color_buffer_float');
    const smooth = gl.getExtension('OES_texture_float_linear') !== null, P: Record<string, Program> = {};
    for (const [name, [v, f]] of Object.entries(PROGRAMS)) {
      const p = gl.createProgram() as WebGLProgram;
      for (const [kind, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const s = gl.createShader(kind) as WebGLShader; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); }
      gl.linkProgram(p);
      if (gl.getProgramParameter(p, gl.LINK_STATUS) !== true && !gl.isContextLost()) throw new Error(`${name}: ${gl.getProgramInfoLog(p)} ${(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join(' ')}`);
      const at: Program['at'] = {}, many = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
      for (let k = 0; k < (many || 0); k += 1) { const u = gl.getActiveUniform(p, k); if (u !== null) at[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name); }
      P[name] = { p, at };
    }
    const layers = Math.min(LAYERS, gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS) as number || 256);
    const tex = (target: number, levels: number, format: number, w: number, h: number, d: number, min: number, mag: number): WebGLTexture => {
      const t = gl.createTexture() as WebGLTexture; gl.bindTexture(target, t);
      if (d > 0) gl.texStorage3D(target, levels, format, w, h, d); else gl.texStorage2D(target, levels, format, w, h);
      gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const T2 = gl.TEXTURE_2D, T3 = gl.TEXTURE_2D_ARRAY, N = gl.NEAREST, L = gl.LINEAR, frame = (...t: WebGLTexture[]): WebGLFramebuffer => { const f = gl.createFramebuffer() as WebGLFramebuffer; gl.bindFramebuffer(gl.FRAMEBUFFER, f); t.forEach((x, k) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, T2, x, 0)); gl.drawBuffers(t.map((_, k) => gl.COLOR_ATTACHMENT0 + k)); return f; };
    const corners = tex(T2, 1, gl.RGBA32F, CORNER_TEXELS, SLOTS, 0, N, N), h = tex(T3, 1, gl.R32F, SIDE, SIDE, layers, smooth ? L : N, smooth ? L : N), skin = [0, 1, 2].map(() => tex(T3, 3, gl.RGBA8, SKIN, SKIN, layers, gl.LINEAR_MIPMAP_LINEAR, L));
    const half = [SKIN, SKIN / 2, SKIN / 4].map((s) => [0, 1, 2].map(() => tex(T2, 1, gl.RGBA8, s, s, 0, N, N))), river = tex(T2, 1, gl.RGBA8, SKIN, SKIN, 0, N, N), rivers = tex(T3, 1, gl.RGBA8, SKIN, SKIN, layers, L, L), lays = [0, 1].map(() => tex(T2, 1, gl.RGBA32F, SIDE, SIDE, 0, N, N)), kind = tex(T2, 1, gl.RGBA8, SIDE, SIDE, 0, N, N), wets = tex(T2, 1, gl.RGBA8, SKIN, SKIN, 0, N, N), cut = tex(T2, 1, gl.RG8, SKIN, SKIN, 0, N, N), cuts = tex(T3, 1, gl.RG8, SKIN, SKIN, layers, L, L), sheet = tex(T2, 1, gl.RGBA8, SKIN, SKIN, 0, N, N), sheets = tex(T3, 1, gl.RGBA8, SKIN, SKIN, layers, N, N), mapPlaces = tex(T2, 1, gl.RGBA16UI, layers, 2, 0, N, N), ways = tex(T3, 1, gl.RGBA8, SKIN, SKIN, layers, L, L), broad = tex(T3, 1, gl.RGBA16F, SKIN, SKIN, 96, L, L), lands = tex(T3, 1, gl.RGBA8, SKIN, SKIN, layers, L, L), calm = tex(T2, 1, gl.RGBA8, SIDE, SIDE, 0, N, N), calmed = tex(T2, 1, gl.RGBA8, SKIN, SKIN, 0, N, N);
    const wayFrame = frame(sheet), wayDepth = gl.createRenderbuffer() as WebGLRenderbuffer; gl.bindRenderbuffer(gl.RENDERBUFFER, wayDepth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, SKIN, SKIN); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, wayDepth);
    const dots = tex(T2, 1, gl.RG8, CHANCE, CHANCE, 0, L, L); gl.texParameteri(T2, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(T2, gl.TEXTURE_WRAP_T, gl.REPEAT); gl.texSubImage2D(T2, 0, 0, 0, CHANCE, CHANCE, gl.RG, gl.UNSIGNED_BYTE, chancePairs()); const places = tex(T2, 1, gl.RGBA16UI, layers, 1, 0, N, N);
    const mesh = gl.createVertexArray() as WebGLVertexArrayObject, each = gl.createBuffer() as WebGLBuffer, index = gl.createBuffer(); gl.bindVertexArray(mesh); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, meshIndex(), gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, each); gl.bufferData(gl.ARRAY_BUFFER, this.rows.byteLength, gl.DYNAMIC_DRAW);
    for (let k = 0; k < 5; k += 1) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 80, k * 16); gl.vertexAttribDivisor(k, 1); }
    const bars = gl.createVertexArray() as WebGLVertexArrayObject, bar = gl.createBuffer() as WebGLBuffer; gl.bindVertexArray(bars); gl.bindBuffer(gl.ARRAY_BUFFER, bar); for (let k = 0; k < 2; k += 1) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, k === 0 ? 4 : 2, gl.FLOAT, false, 24, k * 16); gl.vertexAttribDivisor(k, 1); }
    this.card = { gl, P, corners, h, skin, layers, kind, river, rivers, chances: dots, places, lays, half, frames: half.map((t, m) => (m === 0 ? frame(t[0], t[1], wets, t[2]) : frame(...t))), riverFrame: frame(river), cut, cuts, cutFrame: frame(cut), sheet, sheets, mapPlaces, sheetFrame: frame(sheet), lands, calm, calmFrame: frame(calmed), ways, wayFrame, broad, copy: gl.createFramebuffer() as WebGLFramebuffer, mesh, each, bars, bar, none: gl.createVertexArray() as WebGLVertexArrayObject, own: null };
    this.free = Array.from({ length: layers }, (_, k) => layers - 1 - k); this.freeMaps = Array.from({ length: layers }, (_, k) => layers - 1 - k); this.slots = Array.from({ length: SLOTS }, () => null);
    return this.card;
  }

  /** In which picture a node was last drawn, whole or a quarter of it. */
  private shownAt = new WeakMap<Node, number>();
  private touch(n: Node): void {
    for (let q: Node | null = n; q !== null && q.seen !== this.frame; q = q.parent) { q.seen = this.frame; const s = this.skins.get(q.square); if (s !== undefined) s.seen = this.frame; }
  }
  private slotFor(): number {
    let best = -1, old = this.frame; // (The coarsest nodes some twenty seconds later than others, as their skins: `keptTill`.)
    for (let k = 0; k < SLOTS; k += 1) { const n = this.slots[k]; if (n === null) return k; const seen = n.seen + (n.g < 6 ? 1200 : 0); if (n.seen < this.frame && (best < 0 || seen < old) && n.kids?.some((c) => c.slot >= 0) !== true) { old = seen; best = k; } }
    const n = best < 0 ? null : this.slots[best]; if (n !== null) { n.slot = -1; n.risen = 0; }
    return best;
  }
  private layerFor(): number {
    const f = this.free.pop(); if (f !== undefined) return f;
    let best: Skin | null = null; for (const s of this.skins.values()) if (s.seen < this.frame - 1 && (best === null || keptTill(s) < keptTill(best))) best = s;
    if (best === null) return -1;
    this.drop(best); return this.free.pop() as number;
  }
  private drop(s: Skin): void { this.skins.delete(s.name); this.free.push(s.layer); if (s.map >= 0) this.freeMaps.push(s.map); }
  /** Is there room for one more sheet? If not, the one longest unseen gives its place. */
  private roomForMap(): boolean {
    if (this.freeMaps.length > 0) return true;
    let best: Skin | null = null; for (const s of this.skins.values()) if (s.map >= 0 && s.seen < this.frame - 1 && (best === null || keptTill(s) < keptTill(best))) best = s;
    if (best === null) return false; this.drop(best); return true;
  }

  /** A square's skin made, all at once: its rivers, itself, and it made smaller twice. */
  private bake(gl: WebGL2RenderingContext, S: Square, name: string, layer: number, again: boolean): void {
    const c = this.card as NonNullable<Round['card']>, step = ((2 / 4 ** S.l) * RADIUS) / CORE, { look } = this;
    let map = this.skins.get(name)?.map ?? -1; gl.activeTexture(gl.TEXTURE0);
    if (!again) { gl.bindTexture(gl.TEXTURE_2D, c.places); gl.texSubImage2D(gl.TEXTURE_2D, 0, layer, 0, 1, 1, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, new Uint16Array([S.i & 1023, S.j & 1023, S.l, 0])); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.h); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, SIDE, SIDE, 1, gl.RED, gl.FLOAT, S.h); }
    gl.bindTexture(gl.TEXTURE_2D, c.kind); const both = new Uint8Array(SIDE * SIDE * 4); for (let k = 0; k < SIDE * SIDE; k += 1) { both[k * 4] = S.kind[k]; both[k * 4 + 1] = S.wet[k]; both[k * 4 + 2] = S.cover[k]; if (S.paper !== undefined) both[k * 4 + 3] = S.paper[k]; }
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIDE, SIDE, gl.RGBA, gl.UNSIGNED_BYTE, both); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    if (S.paper === undefined || S.l > 1) {
    // Its rivers: which are drawn, and how wide, by how many samples across their own land is, and so by nearness alone.
const bars: number[] = [], L = S.lines; for (let k = 0; k < L.length; k += 6) { const water = Math.sqrt(L[k + 5]), across = water / step; if (across < PLAIN[0]) continue; bars.push(L[k], L[k + 1], L[k + 2], L[k + 3], L[k + 4] / step, Math.min(1, (across - PLAIN[0]) / (PLAIN[1] - PLAIN[0])) ** 0.8); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.riverFrame); gl.viewport(0, 0, SKIN, SKIN); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (bars.length > 0) { gl.useProgram(c.P.river.p); gl.bindVertexArray(c.bars); gl.bindBuffer(gl.ARRAY_BUFFER, c.bar); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from(bars), gl.STREAM_DRAW); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bars.length / 6); gl.disable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); }
    // THE LAND'S RECORD: the cuts those rivers lie in (levels 2 to 4 have any).
    { const wide: number[] = [], C = S.cuts, F = FACES[S.f], a = -1 + (2 * S.i + 1) / 4 ** S.l, b = -1 + (2 * S.j + 1) / 4 ** S.l, up = [0, 1, 2].map((k) => F[k] + a * F[3 + k] + b * F[6 + k]), l2 = Math.hypot(...up), sun = look.sun, high = (sun[0] * up[0] + sun[1] * up[1] + sun[2] * up[2]) / l2, flat = sun.map((v, k) => v - (high * up[k]) / l2), x = flat[0] * F[3] + flat[1] * F[4] + flat[2] * F[5], y = flat[0] * F[6] + flat[1] * F[7] + flat[2] * F[8], len = Math.hypot(x, y) || 1;
      if (C !== undefined) for (let k = 0; k < C.length; k += 1) if (C[k] > 0 && Math.sqrt(L[k * 6 + 5]) / step >= PLAIN[0]) wide.push(L[k * 6], L[k * 6 + 1], L[k * 6 + 2], L[k * 6 + 3], L[k * 6 + 4] / step, Math.min(1, C[k] / step / 2));
      gl.bindFramebuffer(gl.FRAMEBUFFER, c.cutFrame); gl.viewport(0, 0, SKIN, SKIN); gl.clearColor(0.5, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (wide.length > 0) { gl.useProgram(c.P.cut.p); gl.uniform2f(c.P.cut.at.uWay, x / len, y / len); gl.uniform1f(c.P.cut.at.uDeep, 2 * step * 0.62); gl.bindVertexArray(c.bars); gl.bindBuffer(gl.ARRAY_BUFFER, c.bar); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from(wide), gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, wide.length / 6); }
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.cuts); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, 0, 0, SKIN, SKIN); }
    }
    // THE BALL AND THE MAP: its sheet, where it has one.
    // (It knows nothing of the sun. And levels 0 and 1 are never drawn but as a map: they need no other skin.)
    if (S.paper !== undefined && !again) { map = this.freeMaps.pop() as number; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.mapPlaces); gl.texSubImage2D(gl.TEXTURE_2D, 0, map, 0, 1, 1, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, new Uint16Array([S.i & 1023, S.j & 1023, S.l, S.l === 1 ? broadAt(S.f, S.i, S.j) : S.l === 2 ? broadAt(S.f, S.i >> 2, S.j >> 2) : 0])); gl.texSubImage2D(gl.TEXTURE_2D, 0, map, 1, 1, 1, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, new Uint16Array([layer, 0, 0, 0])); /* (and where its skin lies, for the country's fine slopes) */ const { p, at } = c.P.sheet, side = 2 / 4 ** S.l; gl.useProgram(p); gl.bindVertexArray(c.none); [[gl.TEXTURE_2D_ARRAY, c.h, 'uH'], [gl.TEXTURE_2D, c.kind, 'uKind']].forEach(([t, x, u], k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(t as number, x as WebGLTexture); gl.uniform1i(at[u as string], k); });
      gl.uniform1f(at.uLayer, layer); gl.uniform1f(at.uStep, step); gl.uniform3f(at.uAt, -1 + S.i * side, -1 + S.j * side, side / CORE); gl.bindFramebuffer(gl.FRAMEBUFFER, c.sheetFrame); gl.viewport(0, 0, SKIN, SKIN); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.sheets); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, map, 0, 0, SKIN, SKIN);
      { const { p: p2, at: at2 } = c.P.ways, L = S.courses ?? [], bars: number[] = []; for (let k = 0; k < L.length; k += 5) if (Math.sqrt(L[k + 4]) >= (step * RIVERS.from) / 8) bars.push(L[k], L[k + 1], L[k + 2], L[k + 3], Math.sqrt(L[k + 4]) * 2 ** brooks(S.l), 0); // (No cell sees a sample of this level over some seven cells wide.)
        gl.bindFramebuffer(gl.FRAMEBUFFER, c.wayFrame); gl.depthMask(true); gl.clearColor(0.5, 0.5, 0, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (bars.length > 0) { gl.useProgram(p2); gl.uniform3f(at2.uAt, -1 + S.i * side, -1 + S.j * side, side / CORE); gl.bindVertexArray(c.bars); gl.bindBuffer(gl.ARRAY_BUFFER, c.bar); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from(bars), gl.STREAM_DRAW); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bars.length / 6); gl.disable(gl.DEPTH_TEST); }
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.ways); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, map, 0, 0, SKIN, SKIN); }
      if (S.l === 1) { const { p: p2, at: at2 } = c.P.broad, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, c.broad, 0, broadAt(S.f, S.i, S.j)); gl.useProgram(p2); gl.bindVertexArray(c.none); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.h); gl.uniform1i(at2.uH, 0); gl.uniform1f(at2.uLayer, layer); gl.uniform1f(at2.uStep, step); gl.uniform3f(at2.uAt, -1 + S.i * side, -1 + S.j * side, side / CORE); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteFramebuffer(f); } }
    if (S.paper !== undefined && S.l < 2) { this.skins.set(name, { map, layer, seen: this.frame, sun: [...look.sun], name }); this.told.made += 1; return; }
    if (S.calm !== undefined && map >= 0) this.country(gl, S, layer, map, step);
    // The skin itself.
    const near_ = S.layers !== undefined, { p, at } = near_ ? c.P.close : c.P.skin, side = 2 / 4 ** S.l, F = FACES[S.f], layers = new Float32Array(ABOVE + 1), place = new Float32Array((ABOVE + 1) * 3); let many = 0;
    gl.useProgram(p); gl.bindVertexArray(c.none);
    for (let e = 0; e <= ABOVE && e <= S.l; e += 1) { const k = 4 ** e, i = Math.floor(S.i / k), j = Math.floor(S.j / k), s = e === 0 ? layer : this.skins.get(nameOf(S.l - e, S.f, i, j))?.layer; if (s === undefined) break; layers[e] = s; place[e * 3] = ((S.i - i * k) * CORE) / k; place[e * 3 + 1] = ((S.j - j * k) * CORE) / k; place[e * 3 + 2] = 1 / k; many += 1; }
    [[gl.TEXTURE_2D_ARRAY, c.h, 'uH'], [gl.TEXTURE_2D, c.kind, 'uKind'], [gl.TEXTURE_2D, c.river, 'uRiver'], [gl.TEXTURE_2D_ARRAY, c.skin[1], 'uB']].forEach(([t, x, u], k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(t as number, x as WebGLTexture); gl.uniform1i(at[u as string], k); });
    gl.uniform1i(at.uMany, many); gl.uniform1fv(at.uLayer, layers); gl.uniform3fv(at.uPlace, place); gl.uniform1f(at.uStep, step); gl.uniform3f(at.uAt, -1 + S.i * side, -1 + S.j * side, side / CORE);
    gl.uniform4f(at.uParent, many > 1 ? place[3] : 0, many > 1 ? place[4] : 0, 0, many > 1 ? layers[1] : -1);
    gl.uniform4f(at.uSun, look.sun[0], look.sun[1], look.sun[2], 1); // (Shadows are thrown by the true land, however tall it is drawn.)
    if (S.layers !== undefined && S.cut !== undefined && S.up !== undefined) {
      const N = S.layers, A = new Float32Array(SIDE * SIDE * 4), B = new Float32Array(SIDE * SIDE * 4), net = 8192; for (let k = 0, o = 0; k < SIDE * SIDE; k += 1, o += 4) { A[o] = N.soil[k]; A[o + 1] = N.sand[k]; A[o + 2] = N.gravel[k]; A[o + 3] = S.cut[k]; B[o] = N.sun[k]; B[o + 1] = N.wet[k]; B[o + 2] = N.worn[k]; B[o + 3] = S.up[k]; }
      [[c.lays[0], A, 'uLay0'], [c.lays[1], B, 'uLay1']].forEach(([t, v, u], k) => { gl.activeTexture(gl.TEXTURE5 + k); gl.bindTexture(gl.TEXTURE_2D, t as WebGLTexture); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIDE, SIDE, gl.RGBA, gl.FLOAT, v as Float32Array); gl.uniform1i(at[u as string], 5 + k); });
      const a = N.along * N.per, b = N.over * N.per; gl.uniform4f(at.uPlaceIn, (S.i * CORE * a) % net, (S.j * CORE * b) % net, a, b);
      const I = new Float32Array(54); I.set(look.matters.subarray(0, 39)); for (let k = 13; k < 18; k += 1) I.set(look.ink.subarray(24, 27), k * 3); gl.uniform3fv(at.INKS, I); gl.activeTexture(gl.TEXTURE0);
    }
    gl.uniform3fv(at.uInk, look.ink); gl.uniform3fv(at.uGrown, look.grown);
    // Four sizes of patch, fixed to the ground (24, 6, 1.5 and 0.4 m): each there only where it is some samples wide.
    const every = new Float32Array(4), from = new Float32Array(4), lattice = new Float32Array(8);
    for (let o = 0; o < 4; o += 1) { const wide = 4 * 4 ** (S.l - 7 - o); every[o] = 1 / Math.max(1e-6, wide); from[o] = Math.min(1, Math.max(0, (wide - 1.5) / 2)); const u = (S.i * CORE) / wide, v = (S.j * CORE) / wide; lattice[o * 2] = u % 65536; lattice[o * 2 + 1] = v % 65536; }
    gl.uniform2i(at.uBase, (S.i * CORE) % 1048576, (S.j * CORE) % 1048576); gl.uniform1f(at.uGrain, S.l >= 8 ? 1 : 0); gl.uniform1fv(at.uEvery, every); gl.uniform1fv(at.uFrom, from); gl.uniform2fv(at.uLattice, lattice); gl.uniform4f(at.uOut, F[0], F[1], F[2], 0); gl.uniform4f(at.uRight, F[3], F[4], F[5], 0); gl.uniform4f(at.uUp, F[6], F[7], F[8], 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.frames[0]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(c.P.half.p); for (let k = 0; k < 3; k += 1) gl.uniform1i(c.P.half.at[`uP${k}`], k);
    for (let m = 1; m < 3; m += 1) { for (let k = 0; k < 3; k += 1) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, c.half[m - 1][k]); } gl.bindFramebuffer(gl.FRAMEBUFFER, c.frames[m]); gl.viewport(0, 0, SKIN >> m, SKIN >> m); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.activeTexture(gl.TEXTURE0);
    for (let m = 0; m < 3; m += 1) { gl.bindFramebuffer(gl.FRAMEBUFFER, c.frames[m]); for (let k = 0; k < 3; k += 1) { gl.readBuffer(gl.COLOR_ATTACHMENT0 + (m === 0 && k === 2 ? 3 : k)); /* (THE LAND'S RECORD: the third is what lies there, as shares) */ gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.skin[k]); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, m, 0, 0, layer, 0, 0, SKIN >> m, SKIN >> m); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.frames[0]); gl.readBuffer(gl.COLOR_ATTACHMENT2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.rivers); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, 0, 0, SKIN, SKIN);
    this.skins.set(name, { map, layer, seen: this.frame, sun: [...look.sun], name });
    this.told.made += 1;
  }

  /** THE COUNTRY's sheet of a square (paper-country.ts): its woods, its calm ground, the shadows thrown on it by the true land, here and in the squares above it. */
  private country(gl: WebGL2RenderingContext, S: Square, layer: number, map: number, step: number): void {
    const c = this.card as NonNullable<Round['card']>, { p, at } = c.P.country, side = 2 / 4 ** S.l, F = FACES[S.f], layers = new Float32Array(THROWERS + 1), place = new Float32Array((THROWERS + 1) * 3); let many = 0;
    for (let e = 0; e <= THROWERS && e <= S.l; e += 1) { const k = 4 ** e, i = Math.floor(S.i / k), j = Math.floor(S.j / k), s = e === 0 ? layer : this.skins.get(nameOf(S.l - e, S.f, i, j))?.layer; if (s === undefined) break; layers[e] = s; place.set([((S.i - i * k) * CORE) / k, ((S.j - j * k) * CORE) / k, 1 / k], e * 3); many += 1; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.calm); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIDE, SIDE, gl.RGBA, gl.UNSIGNED_BYTE, S.calm as Uint8Array); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.h);
    gl.useProgram(p); gl.bindVertexArray(c.none); gl.uniform1i(at.uGround, 0); gl.uniform1i(at.uH, 1); gl.uniform1i(at.uMany, many); gl.uniform1fv(at.uLayer, layers); gl.uniform3fv(at.uPlace, place); gl.uniform1f(at.uStep, step); gl.uniform3f(at.uAt, -1 + S.i * side, -1 + S.j * side, side / CORE); gl.uniform3fv(at.uSun, this.look.sun); gl.uniform3f(at.uOut, F[0], F[1], F[2]); gl.uniform3f(at.uRight, F[3], F[4], F[5]); gl.uniform3f(at.uUp, F[6], F[7], F[8]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.sheetFrame); gl.viewport(0, 0, SKIN, SKIN); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.sheet); gl.useProgram(c.P.calmed.p); gl.uniform1i(c.P.calmed.at.uLaid, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, c.calmFrame); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.lands); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, map, 0, 0, SKIN, SKIN);
  }

  /** What is missing is made, as much of it as a picture may; the rest is asked for. `most`: skins, when not the knob's (a still waits for all). */
  private fetch(gl: WebGL2RenderingContext, most: number): void {
    const c = this.card as NonNullable<Round['card']>, ask: string[] = []; const more = this.fresh ? 3 : 1; let skins = most * more, corners = most > this.knobs.skins ? SLOTS : CORNERS_A_PICTURE * more; // (Nothing is shown yet: a card given back may fill faster.)
   
    const get = (l: number, f: number, i: number, j: number): Square | null => { const s = this.source.get(l, f, i, j); if (s === null) ask.push(nameOf(l, f, i, j)); return s; };
    for (const { node: n, far } of this.missing) {
      const S = get(n.l, n.f, n.si, n.sj), up = n.parent; if (S === null) continue;
      if (up !== null) this.touch(up);
      if (!this.skins.has(n.square) && skins > 0) { if (n.l > 0 && !this.skins.has(nameOf(n.l - 1, n.f, n.si >> 2, n.sj >> 2))) continue; if (S.paper !== undefined && !this.roomForMap()) continue; const layer = this.layerFor(); if (layer < 0) continue; this.bake(gl, S, n.square, layer, false); skins -= 1; }
      if (n.slot < 0 && corners > 0) {
        const A = up === null ? null : get(up.l, up.f, up.si, up.sj); if (up !== null && A === null) continue;
        n.seen = this.frame; const slot = this.slotFor(); if (slot < 0) continue; this.base[slot] = cornersOf(n, S, A, this.row); this.slots[slot] = n; n.slot = slot; n.risen = up === null || this.fresh || far >= 1e9 ? 1 : 0; /* (past the edge nobody sees it come) */ corners -= 1; this.told.corners += 1;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.corners); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, slot, CORNER_TEXELS, 1, gl.RGBA, gl.FLOAT, this.row);
      }
    }
    // The sun has gone on: the oldest shadows first, with what is left.
    if (skins > 0 && this.told.waiting === 0) { let old: Pick | null = null, off = 0.99995; for (const p of this.drawn) { const s = this.skins.get(p.node.square); if (s !== undefined) { const d = dot(s.sun, this.look.sun); if (d < off) { off = d; old = p; } } } if (old !== null) { const n = (old as Pick).node, S = this.source.get(n.l, n.f, n.si, n.sj); if (S !== null) this.bake(gl, S, n.square, (this.skins.get(n.square) as Skin).layer, true); } }
    if (ask.length > 0) this.source.ask(ask);
    this.told.waiting = this.missing.filter((m) => m.far < 1e9).length;
  }

  private facesOf(eye: Eye): number { let s = 0; for (const p of this.shown) s += MESHES[meshFor(p, eye, this.faint)].faces; return s; }
  private ready = (n: Node): boolean => n.slot >= 0 && this.skins.has(n.square);

  /** One picture's work before it is drawn: `dt` seconds since the last. Its canvas or frame is bound again after. */
  prepare(gl: WebGL2RenderingContext, eye: Eye, dt: number, into: WebGLFramebuffer | null = null, most = this.knobs.skins): void {
    this.start(gl); if (gl.isContextLost()) return;
    this.frame += 1; this.told.made = this.told.corners = 0;
    // THE BUDGET IS NEVER PASSED: where there is too much land in sight, first flat nodes may do with fewer corners, then all steps grow a little wider; and both go back when they may.
    // They go back only as far as still fits, tried now and then: else a full picture would swing to and fro with the eye still.
    const look = (): void => { pick(this.roots, eye, this.step, this.knobs.deepest, this.ready, this.drawn, this.missing, this.held); unhidden(this.drawn, eye, this.shown); }, over = (): boolean => this.facesOf(eye) > this.knobs.faces;
    look();
    // (Where nothing was shown a picture ago, neither a piece nor what it lies on, nobody sees it come: it is whole at once, and so are its kids that are there.)
    for (let turn = 0, some = true; some && turn < 12; turn += 1) { some = false; for (const { node: n } of this.drawn) if (n.risen < 1) { let q: Node | null = n; while (q !== null && this.shownAt.get(q) !== this.frame - 1) q = q.parent; if (q === null) { n.risen = 1; some = true; } } if (some) look(); }
    if (over()) for (let t = 0; t < 40; t += 1) { while (over() && this.faint < FAINT[1]) this.faint = Math.min(FAINT[1], this.faint + 0.01); if (!over()) break; this.step *= 1.03; look(); }
    else if (this.step > this.knobs.stepCells) { if (this.frame % 6 === 0) { const was = this.step; this.step = Math.max(this.knobs.stepCells, was * 0.93); look(); if (over()) { this.step = was; look(); } } }
    else if (this.faint > FAINT[0]) { const was = this.faint; this.faint = Math.max(FAINT[0], was - 0.004); if (over()) this.faint = was; }
    for (const p of this.drawn) this.touch(p.node);
    this.fetch(gl, most);
    // (One that should have given way to its kids long ago is behind: it rises the faster, up to six times, the farther behind it is.)
    for (const { node: n } of this.drawn) this.shownAt.set(n, this.frame);
    for (const { node: n, part, far } of this.drawn) if (part < 0 && n.risen < 1 && !this.held.has(n)) n.risen = Math.min(1, n.risen + (dt / this.knobs.ease) * Math.min(6, Math.max(1, (splitAt(n.wide, eye.cell, this.step) / Math.max(1e-3, far) / 1.8) ** 2)));
    if (this.fresh && this.told.waiting === 0 && this.drawn.length > 0) this.fresh = false;
    gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.viewport(0, 0, eye.w, eye.h);
  }

  /** What takes sun and sky from the land (`shade.ts`), or that nothing does. (A program must have something of each kind to read, so its six are told apart even then.) */
  private shadeFor(gl: WebGL2RenderingContext, at: Program['at']): void { const n = this.near, s = n?.shade ?? null; if (n === null || s === null || !n.told.near) { places(gl, at); gl.uniform4f(at.uShadeOn, 0, 0, 0, 0); return; } s.tell(gl, at, true, n.back(this.look)); }
  /** Where the eye was in the last picture, as text: the same, and it is still. */
  private was = '';
  private ownFor(gl: WebGL2RenderingContext, w: number, h: number): NonNullable<NonNullable<Round['card']>['own']> {
    const c = this.card as NonNullable<Round['card']>; if (c.own !== null && c.own.w === w && c.own.h === h) return c.own;
    if (c.own !== null) { c.own.t.forEach((t) => gl.deleteTexture(t)); c.own.u.t.forEach((t) => gl.deleteTexture(t)); [...c.own.f, c.own.m, c.own.u.f].forEach((f) => gl.deleteFramebuffer(f)); c.own.b.forEach((b) => gl.deleteRenderbuffer(b)); }
    gl.activeTexture(gl.TEXTURE0); const looks = Math.min(this.knobs.looks, gl.getParameter(gl.MAX_SAMPLES) as number), m = gl.createFramebuffer() as WebGLFramebuffer; gl.bindFramebuffer(gl.FRAMEBUFFER, m);
    const b = ([[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]] as const).map(([kind, where]) => { const r = gl.createRenderbuffer() as WebGLRenderbuffer; gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, looks, kind, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, where, gl.RENDERBUFFER, r); return r; });
    const t = [0, 1, 2].map(() => { const x = gl.createTexture() as WebGLTexture; gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return x; });
    const f = t.map((x) => { const q = gl.createFramebuffer() as WebGLFramebuffer; gl.bindFramebuffer(gl.FRAMEBUFFER, q); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); return q; });
    const under = ([[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]] as const).map(([kind]) => { const x = gl.createTexture() as WebGLTexture; gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, kind, w, h); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST); return x; }), uf = gl.createFramebuffer() as WebGLFramebuffer; gl.bindFramebuffer(gl.FRAMEBUFFER, uf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, under[0], 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, under[1], 0);
    this.was = ''; return (c.own = { w, h, t, f, m, b, u: { t: under, f: uf } });
  }
  /** The land over what is in `into`. It is drawn by itself first; a cell it doesn't cover is left as it is. */
  draw(gl: WebGL2RenderingContext, eye: Eye, into: WebGLFramebuffer | null = null): void {
    const c = this.card; if (c === null || c.gl !== gl || gl.isContextLost()) return;
    const own = this.ownFor(gl, eye.w, eye.h), now = `${eye.at}|${eye.ahead}|${eye.right}|${eye.rest}`, still = this.was === now; this.was = now; if (this.near !== null) { this.near.land = this.source; this.near.cast = (way) => this.cast(gl, eye, way); this.risen(); this.near.prepare(gl, eye, this.lit(eye)); }
    // (THE BALL AND THE MAP: while all of it is map a cell is looked at once, so no cell is half of two inks; and nothing near is there to draw.)
    const map = this.shown.length > 0 && this.shown.every((v) => this.onMap(v, eye) && v.far * eye.cell >= 12), look = this.lit(eye), on = map ? own.u.f : own.m;
    gl.bindFramebuffer(gl.FRAMEBUFFER, on); gl.viewport(0, 0, eye.w, eye.h); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!map) this.near?.draw(gl, eye, look); this.land(gl, eye); // (What stands before the land first: what it hides is then never worked out.)
    // The water last, over what lies under it: it reads the picture as it is so far.
    if (!map && this.near !== null && this.near.wets(eye)) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, own.m); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, own.u.f); gl.blitFramebuffer(0, 0, eye.w, eye.h, 0, 0, eye.w, eye.h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, own.m); this.near.water(gl, eye, look, own.u.t); }
    const copy = (from: WebGLFramebuffer, to: WebGLFramebuffer): void => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to); gl.blitFramebuffer(0, 0, eye.w, eye.h, 0, 0, eye.w, eye.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); };
    copy(on, own.f[0]);
    // What is shown is kept (own.f[1]), for the next picture to go on from while the eye is still.
    const { p, at } = c.P.lay, bind = (now2: WebGLTexture, was: WebGLTexture, most: number): void => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, was); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, now2); gl.uniform1f(at.uMost, most); };
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(p); gl.bindVertexArray(c.none); gl.uniform1i(at.uNow, 0); gl.uniform1i(at.uWas, 1);
    if (still && !this.fresh) { bind(own.t[0], own.t[1], (this.knobs.most + 0.25) / 255); gl.bindFramebuffer(gl.FRAMEBUFFER, own.f[2]); gl.drawArrays(gl.TRIANGLES, 0, 3); own.t = [own.t[0], own.t[2], own.t[1]]; own.f = [own.f[0], own.f[2], own.f[1]]; } else copy(own.f[0], own.f[1]);
    bind(own.t[1], own.t[2], 1); gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }

  /** THE COUNTRY'S DAYLIGHT for what the line itself draws, land and near things alike: by day level ground is its own ink, however low the sun stands (its shadows say how low), so a meadow doesn't know how high over it one is. From high up, and toward night, the light as it is. */
  private lit(eye: Eye): Look {
    const l = this.look, up = Math.sqrt(dot(eye.at, eye.at)), z = dot(eye.at, l.sun) / up, day = Math.min(1, Math.max(0, (z + 0.12) / 0.22)), much = day * day * (3 - 2 * day) * airsAt(eye.up ?? 0), high = Math.min(1.25, Math.max(0, z) * 1.22), W = [0.2126, 0.7152, 0.0722], level = W.reduce((s, w, c) => s + w * (l.skyInk[c] + high * l.sunInk[c]), 0), k = 1 + (1 / Math.max(0.25, level) - 1) * much;
    return Math.abs(k - 1) < 0.004 ? l : { ...l, sunInk: l.sunInk.map((v) => v * k) as Three, skyInk: l.skyInk.map((v) => v * k) as Three };
  }
  /** Land has come or risen close by: once all of it lies still, the near square of the sun's is made with it. */
  private moving = false;
  private risen(): void { let some = this.told.corners > 0; for (const { node: n, far } of this.drawn) if (n.risen < 1 && far < 60) { some = true; break; } if (this.moving && !some) this.near?.shade?.landed(); this.moving = some; }
  /** Is this node drawn as a map (paper.ts)? By its nearness alone, a whole node at a time. */
  private onMap({ node: n, far }: Pick, eye: Eye): boolean { return n.l <= COUNTRY.levels && (n.l < 2 || far * eye.cell >= COUNTRY.to) && (this.skins.get(n.square)?.map ?? -1) >= 0; }
  /** What of the land lies in a square of the sun's, into it. How many faces. */
  private cast(gl: WebGL2RenderingContext, eye: Eye, way: Way): number { const { faces, nodes, levels, finest, step, faint } = this.told; this.land(gl, eye, false, way); const n = this.told.faces; Object.assign(this.told, { faces, nodes, levels, finest, step, faint }); return n; }
  /** The faces themselves, into what is bound, with its depth. `count`: each look adds one step of red instead. `way`: seen from the sun instead, what lies in that square. */
  land(gl: WebGL2RenderingContext, eye: Eye, count = false, way: Way | null = null): void {
    const c = this.card; if (c === null || c.gl !== gl || gl.isContextLost()) return;
    const { rows, told } = this; let look = this.look, q = 0, faces = 0; told.levels = []; told.finest = 0; told.step = this.step; told.faint = this.faint;
    // (THE BALL AND THE MAP: the near nodes in the line's own drawing first, then those that are map, each kind of mesh together.)
    const lots = [...MESHES, ...MESHES].map(() => 0), P = MESHES.length, map = this.shown.map((v) => !count && way === null && this.onMap(v, eye));
    const meshes = this.shown.map((v) => meshFor(v, eye, this.faint)); for (let m = 0; m < 2 * P; m += 1) for (let w = 0; w < this.shown.length; w += 1) { const pick = this.shown[w];
      const n = pick.node; if (meshes[w] !== m % P || map[w] !== (m >= P) || (way !== null && pick.far > way.wide * 1.5)) continue;
      const s = this.skins.get(n.square), a = n.l === 0 ? s : this.skins.get(nameOf(n.l - 1, n.f, n.si >> 2, n.sj >> 2)); if (s === undefined || a === undefined || n.slot < 0 || q >= SLOTS) continue;
      const base = this.base[n.slot], out = RADIUS + eye.rest, stands = standAt(Math.hypot(n.mid[0] * out - eye.at[0], n.mid[1] * out - eye.at[1], n.mid[2] * out - eye.at[2])), r = out + (base - eye.rest) * stands, { step, x, y } = placeIn(n), o = q * 20, fades = n.l === 0 ? -1 : n.g === 2 * n.l + 1 ? 1 : 0;
      rows[o] = n.mid[0] * r - eye.at[0]; rows[o + 1] = n.mid[1] * r - eye.at[1]; rows[o + 2] = n.mid[2] * r - eye.at[2]; rows[o + 3] = n.slot + Math.min(0.96, Math.max(0, (0.99995 - dot(s.sun, look.sun)) * 1200)); /* (and how far the sun has gone on since its skin was made) */
      rows[o + 4] = n.mid[0]; rows[o + 5] = n.mid[1]; rows[o + 6] = n.mid[2]; rows[o + 7] = n.g === 0 ? 1e12 : splitAt(n.wide * 2, eye.cell, this.step);
      rows[o + 8] = s.layer; rows[o + 9] = x; rows[o + 10] = y; rows[o + 11] = step; rows[o + 12] = n.risen; rows[o + 13] = stands; rows[o + 14] = n.f; rows[o + 15] = fades; rows[o + 16] = base; rows[o + 17] = a.layer; rows[o + 18] = (n.si & 3) * (CORE / 4); rows[o + 19] = (n.sj & 3) * (CORE / 4);
      if (m >= P) { rows[o + 8] = s.map; rows[o + 17] = a.map; } // (A map's node reads the sheets, which have their own store.)
      q += 1; lots[m] += 1; faces += MESHES[m % P].faces; told.levels[n.l] = (told.levels[n.l] ?? 0) + 1; told.finest = Math.max(told.finest, n.g);
    }
    told.nodes = q; told.faces = faces; if (q === 0) return;
    const A = 2 / Math.log2(FAR / NEAR), E = eye.at, high = Math.sqrt(dot(E, E)) - RADIUS; let from = 0;
    gl.bindVertexArray(c.mesh); gl.bindBuffer(gl.ARRAY_BUFFER, c.each); gl.bufferSubData(gl.ARRAY_BUFFER, 0, rows, 0, q * 20);
    for (const paper of [false, true]) {
    if (!lots.some((n, k) => n > 0 && (k >= P) === paper)) continue;
    const { p, at } = way !== null ? c.P.cast : count ? c.P.count : paper ? c.P.paper : c.P.land; gl.useProgram(p); look = paper ? this.look : this.lit(eye);
    if (paper) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.sheets); gl.uniform1i(at.uSheet, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.ways); gl.uniform1i(at.uWays, 2); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.broad); gl.uniform1i(at.uBroad, 5); gl.uniform3fv(at.uPale, paleOf(look.paper)); gl.uniform3fv(at.uInks, look.paper); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.lands); gl.uniform1i(at.uLand, 4); gl.uniform3fv(at.uWoods, look.woods); gl.uniform1f(at.uAirWay, airWay(eye.up ?? 0));  /* (THE COUNTRY) */  gl.uniform3fv(at.uThrough, through(look.air)); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.corners); gl.uniform1i(at.uCorners, 0); if (!paper) (['uA', 'uB'] as const).forEach((u, k) => { gl.activeTexture(gl.TEXTURE1 + k); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.skin[k]); gl.uniform1i(at[u], k + 1); }); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.rivers); gl.uniform1i(at.uW, 3); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.skin[2]); gl.uniform1i(at.uK, 7); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.cuts); gl.uniform1i(at.uCut, 6); gl.uniform3fv(at.uKinds, [0, 4, 8, 1, 13].flatMap((k) => [look.ink[k * 3], look.ink[k * 3 + 1], look.ink[k * 3 + 2]])); /* (THE LAND'S RECORD) */ gl.uniform3f(at.uWater, look.ink[39], look.ink[40], look.ink[41]); gl.uniform3f(at.uShallow, look.ink[42], look.ink[43], look.ink[44]); gl.uniform3f(at.uSea, look.ink[45], look.ink[46], look.ink[47]);
    gl.uniform1f(at.uCell, eye.cell); gl.uniform1f(at.uAirs, airsAt(eye.up ?? 0));
    if (paper) { this.shadeFor(gl, at); /* (THE COUNTRY: the trees' shadows on it) */ gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.skin[1]); gl.uniform1i(at.uFine, 7); /* (8 to 13 are the near things' shadows') */ } else if (way === null) this.shadeFor(gl, at); else this.near?.square(gl, at, way);
    gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, c.chances); gl.uniform1i(at.uChances, 14); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, paper ? c.mapPlaces : c.places); gl.uniform1i(at.uPlaces, 15); gl.uniform1f(at.uGrain, grainFrom(eye.up ?? 0));
    const face = this.near?.face(eye) ?? null; if (face === null) gl.uniform4f(at.uFace, 0, 0, 0, 0); else gl.uniform4f(at.uFace, ...face);
    const { right: R, down: D, ahead: H } = eye; gl.uniformMatrix3fv(at.uLook, false, [R[0], D[0], H[0], R[1], D[1], H[1], R[2], D[2], H[2]]); gl.uniform4f(at.uLens, 2 / (eye.w * eye.cell), 2 / (eye.h * eye.cell), A, -1 - A * Math.log2(NEAR));
    gl.uniform4f(at.uEye, Math.max(0, high / 1000), eye.rest, SKIRT, 0); gl.uniform3f(at.uFrom, E[0] / 1000, E[1] / 1000, E[2] / 1000);  gl.uniform3fv(at.uSun, look.sun); gl.uniform3fv(at.uRights, FACES.flatMap((v) => v.slice(3, 6))); gl.uniform3fv(at.uFaceUps, FACES.flatMap((v) => v.slice(6, 9)));
    gl.uniform3fv(at.uSunInk, look.sunInk); gl.uniform3fv(at.uSkyInk, look.skyInk); gl.uniform3fv(at.uThere, look.there); gl.uniform3fv(at.uRound, look.round); gl.uniform4fv(at.uAirClean, look.air.uAirClean); gl.uniform4fv(at.uAirLow, look.air.uAirLow); gl.uniform2fv(at.uAirBend, look.air.uAirBend);
    gl.disable(gl.CULL_FACE); gl.depthMask(true); if (count) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); } else gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    for (let m = paper ? P : 0; m < (paper ? 2 * P : P); from += lots[m], m += 1) if (lots[m] > 0) { for (let k = 0; k < 5; k += 1) gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 80, from * 80 + k * 16); gl.drawElementsInstanced(gl.TRIANGLES, MESHES[m % P].faces * 3, gl.UNSIGNED_SHORT, MESHES[m % P].from * 2, lots[m]); }
    }
    gl.disable(gl.BLEND); gl.bindVertexArray(null); this.near?.shade?.clear(gl);
  }
}
/** How far a skirt hangs down, against the distance from which its node is its parent's shape. */
export const SKIRT = 0.012;

/** An eye over (or before) a place of the ball. `up`: metres over the ground there; `ground`: that ground's height; `back`: metres it stands back from it along its way. The eye rides on the land as it is drawn under it. `rest`: the broad height of the land round it (squares.ts `restAt`). */
export function eyeAt(place: Three, ground: number, up: number, yaw: number, pitch: number, wide: number, w: number, h: number, back = 0, rest = 0): Eye {
  const l = Math.hypot(place[0], place[2]), e: Three = [place[2] / l, 0, -place[0] / l], n: Three = [place[1] * e[2], place[2] * e[0] - place[0] * e[2], -place[1] * e[0]], high = Math.max(0, ground);
  const way = (a: number, b: number, c: number): Three => [0, 1, 2].map((i) => a * e[i] + b * n[i] + c * place[i]) as Three, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), r = RADIUS + rest + (high - rest) * standAt(up) + up, along = way(cy, sy, 0);
  return { at: place.map((v, i) => v * r - along[i] * back) as Three, ahead: way(cy * cp, sy * cp, sp), right: way(sy, -cy, 0), down: way(cy * sp, sy * sp, -cp), cell: (2 * Math.tan((wide * Math.PI) / 360)) / w, w, h, rest, up };
}
