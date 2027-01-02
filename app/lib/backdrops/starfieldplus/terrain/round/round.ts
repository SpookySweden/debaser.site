/**
 * ROUND GROUND (docs/lanes/round-ground/BRIEF.md): one drawer for a world's land, from high orbit to the bank. The land under one is the same drawing all the way: a finer square comes in lying on the one above it, in its
 * colours, and rises into its own shape and its own colours by nearness (and never faster than `EASE`). Nothing on the site reads this yet.
 *
 * It is `land(gl, w, h)` of `last-hand.ts`: it draws into the bound canvas, over the sky that is there. The colour of the ground is worked out once for a square, into its SKIN, and only read after that; so a picture costs its
 * faces and three readings a look. All it holds on the card can be made again from the squares (`lost`).
 */
import { ABOVE, CHANCE, CORNER_TEXELS, PROGRAMS, SKIN, chancePairs, lakePrograms } from './words';
import { Choice } from './choose';
import { sideOf, type LandHelpers } from './land-helper';
import { Programs, type Program } from './programs';
import type { Near } from './near';
import type { Drawer, Hand } from './hand';
import { landHere } from './things-held';
import { ANYWHERE } from './things-switch';
import { RIVERS, paleOf, through, toLine } from './paper';
import { COUNTRY_ON } from './country-switch';
import { COUNTRY, FLOOR, SHEETS, THROWERS, airWay, airsAt, brooks, daysAt } from './paper-country';
import { Far, farStrength } from './far';
import { Crowns } from './crowns';
import { CROWNS_ON, LOOK_ON } from './crown-switch';
import { overOf } from './water-law';
import { GREAT } from './great-switch';
import type { Night } from './light-now';
import { SkinLight } from './light-skins';
import { nightFrom, tellNight } from './light-words';
import { bare, places, thrownBack, type Way } from './shade';
import { CORE, FAINT, FLOATS, FACES, RADIUS, SIDE, MESHES, comesIn, cornersOf, dot, makeNode, meshFor, meshIndex, nameOf, placeIn, splitAt, standAt, type Eye, type Node, type Pick, type Skin, type Square, type Three } from './squares';

/** Where squares come from: what is there now, or null; `ask` tells what is wanted next, the first the most. */
export type Source = { get(l: number, f: number, i: number, j: number): Square | null; ask(names: readonly string[]): void };
/** Everything about colour and light, as numbers: `inksFor`, `lightOn`, `airForCard` and the sky give them (`look.ts`). */
export type Look = { /** The map's inks in its three lights (paper.ts). */ paper: readonly number[]; /** The country's two woods (paper-country.ts). */ woods: readonly number[]; ink: Float32Array; grown: Float32Array; /** What lies close by, before what stands on it shades it (`MATTERS`). */ matters: Float32Array; sun: Three; sunInk: Three; skyInk: Three; there: Three; round: Three; /** What there is besides the sun and the day's sky (`light-now.ts`); none: a bench's own light, by day. */ night?: Night; air: { uAirClean: number[]; uAirLow: number[]; uAirBend: number[] } };
export type Knobs = { stepCells: number; deepest: number; faces: number; skins: number; ease: number; most: number; looks: number };
/** The most a picture may hold: this lane's budget (BRIEF, 1, and what the small chip said since). */
export const BUDGET = { faces: 300_000, skinLooks: 33_000 };
/** A step of the mesh is this many cells wide at the most (half that at the least), and wider only where `faces` would be passed; skins made new in a picture; seconds a square takes to rise; steps of 255 a cell may go in a picture while the eye is still; looks a cell at an edge. */
export const KNOBS: Knobs = { stepCells: 7, deepest: 11, faces: BUDGET.faces, skins: 2, ease: 0.9, most: 8, looks: 4 };
const SLOTS = 4096, LAYERS = 360, /** Pictures between two stores laid out. */ LAYS = 6, NEAR = 0.04, FAR = 2e8;

/** A river comes into sight where its own land is so many samples (and so, there, cells) across, and is wholly there at so many. By nearness alone. */
const PLAIN = [8, 44] as const;
/** The ground's grain is whole up to the first height over the ground (metres) and gone from the second on, where other drawings take over; it goes by the height's logarithm. */
const GRAIN = [120, 160] as const;
/** How calm a meadow is drawn (calm-words.ts): not at all for one who stands in it, wholly from 12 m up. */
export const calmFrom = (up: number): number => { const t = Math.min(1, Math.max(0, Math.log(Math.max(1, up) / 4) / Math.log(3))); return t * t * (3 - 2 * t); };
export const grainFrom = (up: number): number => { const t = Math.min(1, Math.max(0, Math.log(Math.max(1, up) / GRAIN[0]) / Math.log(GRAIN[1] / GRAIN[0]))); return 1 - t * t * (3 - 2 * t); };
/** Where a square of level 1 has its place among the 96. */
const broadAt = (f: number, i: number, j: number): number => f * 16 + j * 4 + i;
export type Told = { faces: number; nodes: number; made: number; corners: number; waiting: number; finest: number; step: number; faint: number; levels: number[] };

/** The programs without which no land is drawn. (`close` is the ground at one's feet; the dig's two are asked for at the first stroke; `count` only counts.) */
const NEEDED = Object.keys(PROGRAMS).filter((n) => !['close', 'dug', 'castDug', 'count'].includes(n));
export class Round {
  readonly roots: Node[] = [0, 1, 2, 3, 4, 5].map((f) => makeNode(0, f, 0, 0, null));
  readonly drawn: Pick[] = [];
  readonly missing: Pick[] = [];
  readonly shown: Pick[] = [];
  readonly held = new Set<Node>();
  /** Threads that make the finer land (`land-helper.ts`); null, or once one of them has failed: it comes from `source`, which then must have squares finer than the grown ones too. Set it before the first picture. */
  helpers: LandHelpers | null = null;
  /** Which pieces are drawn, and what is made ready (`choose.ts`). */
  readonly choice = new Choice(this);
  readonly told: Told = { faces: 0, nodes: 0, made: 0, corners: 0, waiting: 0, finest: 0, step: 0, faint: 0, levels: [] };
  knobs: Knobs = { ...KNOBS };
  /** What stands and lies there; null: the bare land. */
  near: Near | null = null;
  /** OVER THE CROWNS: the trees farther off than the grown ones (`crowns.ts`); null: a wood is its one ink. (With the switch off no program knows of them: `crown-switch.ts`.) */
  crowns: Crowns | null = CROWNS_ON ? new Crowns() : null;
  /** THINGS ANYWHERE: `near` is begun by itself wherever one comes down (`things-held.ts`), as soon as there are `helpers`. */
  anywhere = false;
  /** Who digs and heaps (`hand.ts`); null: nobody. Every square goes through it. */
  hand: Hand | null = null;
  /** Whose land it is just now: the helpers', or the page's own. Once something is dug the page makes all of it: a helper knows of no stroke, neither in a square nor in a row of corners. */
  get helped(): LandHelpers | null { const H = this.helpers; return H === null || H.failed || (this.hand !== null && this.hand.strokes.length > 0) ? null : H; }
  private raw = (l: number, f: number, i: number, j: number): Square | null => (this.helped ?? this.source).get(l, f, i, j);
  readonly squareOf = (l: number, f: number, i: number, j: number): Square | null => (this.hand === null ? this.raw(l, f, i, j) : this.hand.square(l, f, i, j, this.raw));
  /** ...and for whoever reads the land beside the drawer (`shade.ts`). */
  private readonly dugLand: Source = { get: (l, f, i, j) => this.squareOf(l, f, i, j), ask: (names) => (this.helped ?? this.source).ask(names) };
  private readonly drawer: Drawer = {
    roots: this.roots, has: (name) => this.skins.has(name), shown: this.shown,
    share: ({ node: n, far }) => { if (n.l === 0) return 0; return 1 - comesIn(((far + n.wide / 2) / splitAt(n.wide * 2, this.cell, this.step)) * (n.g === 2 * n.l + 1 ? 1 : 0.5), n.l); /* (as landV shares them out, vHow) */ },
    skin: (S, name) => { if (this.card !== null) this.bake(this.card.gl, S, name, (this.skins.get(name) as Skin).layer, false); },
    corners: (n, S, A) => { const base = cornersOf(n, S, A, this.row); this.drawer.row(n, this.row, base); },
    row: (n, row, base) => { if (this.card === null) return; this.base[n.slot] = base; this.sendCorners(this.card.gl, n.slot, row); },
  };
  /** THE HILLS' SHADE as the sun goes on (`light-skins.ts`). */
  readonly light = new SkinLight();
  private cell = 0.002;
  /** How calm the meadow is to be, by the eye's height. */
  calm = 0;
  readonly skins = new Map<string, Skin>();
  free: number[] = [];
  /** Places for a map's sheet that are free. */
  freeMaps: number[] = [];
  slots: (Node | null)[] = [];
  readonly base = new Float32Array(SLOTS);
  /** Nothing has been seen yet (the first pictures, a card given back, an eye that was put elsewhere): what comes needn't rise. */
  fresh = true;
  frame = 0;
  /** How many cells wide a step may be in this picture. */
  step = KNOBS.stepCells;
  /** How wrong, in cells, a node may be drawn with fewer corners. */
  faint: number = FAINT[0];
  card: { gl: WebGL2RenderingContext; programs: Programs; P: Record<string, Program>; /** A skin as one picture of whole numbers, before it is taken apart. */ whole: WebGLTexture; wholeFrame: WebGLFramebuffer; corners: WebGLTexture; h: WebGLTexture; skin: WebGLTexture[]; /** The map's sheets (paper.ts): being made, every square's, whose each is (as `places`), and the frame it is made in. */ sheet: WebGLTexture; mapPlaces: WebGLTexture; sheets: WebGLTexture; sheetFrame: WebGLFramebuffer; /** The country's sheets and what they are made from (paper-country.ts). */ lands: WebGLTexture; calm: WebGLTexture; calmFrame: WebGLFramebuffer; /** ...the ways to its rivers; the broad land of level 1, a place for each of its 96 squares. */ ways: WebGLTexture; wayFrame: WebGLFramebuffer; broad: WebGLTexture; layers: number; kind: WebGLTexture; river: WebGLTexture; rivers: WebGLTexture; /** The rivers' cuts (THE LAND'S RECORD), every skin's; and the frame they are drawn through. */ cuts: WebGLTexture; cutFrame: WebGLFramebuffer; /** The grain's chance numbers. */ chances: WebGLTexture; /** Each skin's square: its place on the face (of 1,024) and its level. */ places: WebGLTexture; lays: WebGLTexture[]; frames: WebGLFramebuffer[]; riverFrame: WebGLFramebuffer; copy: WebGLFramebuffer; /** The meshes' faces; and for each call of `land` its pieces (`lot`). */ index: WebGLBuffer; lots: ({ mesh: WebGLVertexArrayObject; each: WebGLBuffer; room: number } | undefined)[]; bars: WebGLVertexArrayObject; bar: WebGLBuffer; none: WebGLVertexArrayObject; /** Its own picture of the land, the one shown before, and their depth; made for a size. */ own: { w: number; h: number; t: WebGLTexture[]; f: WebGLFramebuffer[]; /** Where it is drawn, some looks a cell. */ m: WebGLFramebuffer; b: WebGLRenderbuffer[]; /** What lies under the water: the picture before it, and its depth. */ u: { t: WebGLTexture[]; f: WebGLFramebuffer } } | null } | null = null;
  row: Float32Array = new Float32Array(FLOATS);
  private rows = new Float32Array(SLOTS * 20);
  /** HOW HIGH THE SHADE STANDS over the land under the eye, anywhere on the ball (`far.ts`). */
  readonly far = new Far((l, f, i, j) => this.squareOf(l, f, i, j), (names) => (this.helped ?? this.source).ask(names));
  constructor(readonly source: Source, public look: Look) {}

  /** The card was lost, or is another: all of it is made again as it is asked for. */
  lost(): void {
    this.card = null; this.closeAt = 'no'; this.laid = 0; this.rocky = null; this.near?.lost(); this.crowns?.lost(); for (const s of this.skins.values()) s.gone = true; this.skins.clear(); this.choice.lost(); this.hand?.lost(); this.hand?.lakes?.lost(); this.free = []; this.slots = [];
    const clear = (n: Node): void => { n.slot = -1; n.risen = 0; n.kids?.forEach(clear); };
    this.far.lost(); this.roots.forEach(clear); this.fresh = true;
  }

  /** Its own picture is made anew (another number of looks at an edge). */
  sized(): void { if (this.card?.own) this.card.own.w = 0; }

  private start(gl: WebGL2RenderingContext): NonNullable<Round['card']> {
    if (this.card !== null && this.card.gl === gl) return this.card;
    if (this.card !== null) this.lost();
    gl.getExtension('EXT_color_buffer_float');
    const smooth = gl.getExtension('OES_texture_float_linear') !== null, programs = new Programs(gl, 'land', Object.entries(PROGRAMS).sort(([m], [n]) => Number(n === 'close') - Number(m === 'close'))), P = programs.done; // (The longest first: it takes longer than all the others together.)
    const layers = Math.min(LAYERS, gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS) as number || 256);
    const tex = (target: number, levels: number, format: number, w: number, h: number, d: number, min: number, mag: number): WebGLTexture => {
      const t = gl.createTexture() as WebGLTexture; gl.bindTexture(target, t);
      if (d > 0) gl.texStorage3D(target, levels, format, w, h, d); else gl.texStorage2D(target, levels, format, w, h);
      gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const T2 = gl.TEXTURE_2D, T3 = gl.TEXTURE_2D_ARRAY, N = gl.NEAREST, L = gl.LINEAR, frame = (...t: WebGLTexture[]): WebGLFramebuffer => { const f = gl.createFramebuffer() as WebGLFramebuffer; gl.bindFramebuffer(gl.FRAMEBUFFER, f); t.forEach((x, k) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, T2, x, 0)); gl.drawBuffers(t.map((_, k) => gl.COLOR_ATTACHMENT0 + k)); return f; };
    const corners = tex(T2, 1, gl.RGBA32F, CORNER_TEXELS, SLOTS, 0, N, N), h = tex(T3, 1, gl.R32F, SIDE, SIDE, layers, smooth ? L : N, smooth ? L : N), skin = [0, 1, 2].map(() => tex(T3, 3, gl.RGBA8, SKIN, SKIN, layers, gl.LINEAR_MIPMAP_LINEAR, L));
    const river = tex(T2, 1, gl.RGBA8, SKIN, SKIN, 0, N, N), rivers = tex(T3, 1, gl.RGBA8, SKIN, SKIN, layers, L, L), lays = [0, 1].map(() => tex(T2, 1, gl.RGBA32F, SIDE, SIDE, 0, N, N)), kind = tex(T2, 1, gl.RGBA8, SIDE, SIDE, 0, N, N), whole = tex(T2, 1, gl.RGBA32UI, SKIN, SKIN, 0, N, N), cuts = tex(T3, 1, gl.RG8, SKIN, SKIN, layers, L, L), sheet = tex(T2, 1, gl.RGBA8, SKIN, SKIN, 0, N, N), maps = Math.min(SHEETS, layers), sheets = tex(T3, 1, gl.RGBA8, SKIN, SKIN, maps, N, N), mapPlaces = tex(T2, 1, gl.RGBA16UI, maps, COUNTRY_ON ? 2 : 1, 0, N, N), ways = tex(T3, 1, gl.RGBA8, SKIN, SKIN, maps, L, L), broad = tex(T3, 1, gl.RGBA16F, SKIN, SKIN, 96, L, L), lands = tex(T3, 1, gl.RGBA8, SKIN, SKIN, COUNTRY_ON ? maps : 1, L, L), calm = tex(T2, 1, gl.RGBA8, SIDE, SIDE, 0, N, N), calmed = tex(T2, 1, gl.RGBA8, SKIN, SKIN, 0, N, N);
    const wayFrame = frame(sheet), wayDepth = gl.createRenderbuffer() as WebGLRenderbuffer; gl.bindRenderbuffer(gl.RENDERBUFFER, wayDepth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, SKIN, SKIN); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, wayDepth);
    const dots = tex(T2, 1, gl.RG8, CHANCE, CHANCE, 0, L, L); gl.texParameteri(T2, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(T2, gl.TEXTURE_WRAP_T, gl.REPEAT); gl.texSubImage2D(T2, 0, 0, 0, CHANCE, CHANCE, gl.RG, gl.UNSIGNED_BYTE, chancePairs()); const places = tex(T2, 1, gl.RGBA16UI, layers, 1, 0, N, N);
    const index = gl.createBuffer() as WebGLBuffer; gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, meshIndex(), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
    const bars = gl.createVertexArray() as WebGLVertexArrayObject, bar = gl.createBuffer() as WebGLBuffer; gl.bindVertexArray(bars); gl.bindBuffer(gl.ARRAY_BUFFER, bar); for (let k = 0; k < 2; k += 1) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, k === 0 ? 4 : 2, gl.FLOAT, false, 24, k * 16); gl.vertexAttribDivisor(k, 1); }
    this.card = { gl, programs, P, whole, wholeFrame: frame(whole), corners, h, skin, layers, kind, river, rivers, chances: dots, places, lays, frames: [4, 3, 3].map((n) => { const f = gl.createFramebuffer() as WebGLFramebuffer; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.drawBuffers(Array.from({ length: n }, (_, k) => gl.COLOR_ATTACHMENT0 + k)); return f; }), riverFrame: frame(river), cuts, cutFrame: gl.createFramebuffer() as WebGLFramebuffer, sheet, sheets, mapPlaces, sheetFrame: frame(sheet), lands, calm, calmFrame: frame(calmed), ways, wayFrame, broad, copy: gl.createFramebuffer() as WebGLFramebuffer, index, lots: [], bars, bar, none: gl.createVertexArray() as WebGLVertexArrayObject, own: null };
    this.free = Array.from({ length: layers }, (_, k) => layers - 1 - k); this.freeMaps = Array.from({ length: maps }, (_, k) => maps - 1 - k); this.slots = Array.from({ length: SLOTS }, () => null);
    return this.card;
  }

  /** A square's skin made, all at once: its rivers, itself, and it made smaller twice. */
  bake(gl: WebGL2RenderingContext, S: Square, name: string, layer: number, again: boolean): void {
    const c = this.card as NonNullable<Round['card']>, step = ((2 / 4 ** S.l) * RADIUS) / CORE, { look } = this;
    gl.activeTexture(gl.TEXTURE0);
    let map = this.skins.get(name)?.map ?? -1; const cuts: number[] = [];
    if (!again) { gl.bindTexture(gl.TEXTURE_2D, c.places); gl.texSubImage2D(gl.TEXTURE_2D, 0, layer, 0, 1, 1, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, new Uint16Array([S.i & 1023, S.j & 1023, S.l, S.l === 1 ? broadAt(S.f, S.i, S.j) : S.l === 2 ? broadAt(S.f, S.i >> 2, S.j >> 2) : 0])); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.h); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, SIDE, SIDE, 1, gl.RED, gl.FLOAT, S.h); }
    gl.bindTexture(gl.TEXTURE_2D, c.kind); const { both, lay0, lay1 } = S.ready === undefined ? sideOf(S) : { both: S.ready.kind, lay0: S.ready.lays?.[0] ?? null, lay1: S.ready.lays?.[1] ?? null }; // (Side by side already where a helper made it, the land's or the hand's.)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIDE, SIDE, gl.RGBA, gl.UNSIGNED_BYTE, both); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    if (S.paper === undefined || S.l > 1) {
    // Its rivers: which are drawn, and how wide, by how many samples across their own land is, and so by nearness alone.
const bars: number[] = [], L = S.lines; for (let k = 0; k < L.length; k += 6) { const water = Math.sqrt(L[k + 5]), across = water / step; if (across < PLAIN[0]) continue; bars.push(L[k], L[k + 1], L[k + 2], L[k + 3], L[k + 4] / step, Math.min(1, (across - PLAIN[0]) / (PLAIN[1] - PLAIN[0])) ** 0.8); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.riverFrame); gl.viewport(0, 0, SKIN, SKIN); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (bars.length > 0) { gl.useProgram(c.P.river.p); gl.bindVertexArray(c.bars); gl.bindBuffer(gl.ARRAY_BUFFER, c.bar); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from(bars), gl.STREAM_DRAW); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bars.length / 6); gl.disable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); }
    // THE LAND'S RECORD: the cuts those rivers lie in (levels 2 to 4 have any, and no look asks for one of a finer level: words.ts, `cutHere`).
    if (S.l < 5) { const C = S.cuts; if (C !== undefined) for (let k = 0; k < C.length; k += 1) if (C[k] > 0 && Math.sqrt(L[k * 6 + 5]) / step >= PLAIN[0]) cuts.push(L[k * 6], L[k * 6 + 1], L[k * 6 + 2], L[k * 6 + 3], L[k * 6 + 4] / step, Math.min(1, C[k] / step / 2));
      this.cutsInto(gl, S.l, S.f, S.i, S.j, layer, Float32Array.from(cuts)); }
    }
    // THE BALL AND THE MAP: its sheet, where it has one.
    // (It knows nothing of the sun. And levels 0 and 1 are never drawn but as a map: they need no other skin.)
    if (S.paper !== undefined && S.l <= COUNTRY.levels && map < 0) { map = this.freeMaps.pop() as number; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.mapPlaces); gl.texSubImage2D(gl.TEXTURE_2D, 0, map, 0, 1, 1, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, new Uint16Array([S.i & 1023, S.j & 1023, S.l, S.l === 1 ? broadAt(S.f, S.i, S.j) : S.l === 2 ? broadAt(S.f, S.i >> 2, S.j >> 2) : 0])); if (COUNTRY_ON) gl.texSubImage2D(gl.TEXTURE_2D, 0, map, 1, 1, 1, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, new Uint16Array([layer, 0, 0, 0])); /* (and where its skin lies, for the country's fine slopes) */ const { p, at } = c.P.sheet, side = 2 / 4 ** S.l; gl.useProgram(p); gl.bindVertexArray(c.none); [[gl.TEXTURE_2D_ARRAY, c.h, 'uH'], [gl.TEXTURE_2D, c.kind, 'uKind']].forEach(([t, x, u], k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(t as number, x as WebGLTexture); gl.uniform1i(at[u as string], k); });
      gl.uniform1f(at.uLayer, layer); gl.uniform1f(at.uStep, step); gl.uniform3f(at.uAt, -1 + S.i * side, -1 + S.j * side, side / CORE); gl.bindFramebuffer(gl.FRAMEBUFFER, c.sheetFrame); gl.viewport(0, 0, SKIN, SKIN); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.sheets); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, map, 0, 0, SKIN, SKIN);
      { const { p: p2, at: at2 } = c.P.ways, L = S.courses ?? [], bars: number[] = []; for (let k = 0; k < L.length; k += 5) if (Math.sqrt(L[k + 4]) >= (step * RIVERS.from) / 8) bars.push(L[k], L[k + 1], L[k + 2], L[k + 3], Math.sqrt(L[k + 4]) * (COUNTRY_ON ? 2 ** brooks(S.l) : 1), 0); // (No cell sees a sample of this level over some seven cells wide.)
        gl.bindFramebuffer(gl.FRAMEBUFFER, c.wayFrame); gl.depthMask(true); gl.clearColor(0.5, 0.5, 0, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (bars.length > 0) { gl.useProgram(p2); gl.uniform3f(at2.uAt, -1 + S.i * side, -1 + S.j * side, side / CORE); gl.bindVertexArray(c.bars); gl.bindBuffer(gl.ARRAY_BUFFER, c.bar); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from(bars), gl.STREAM_DRAW); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bars.length / 6); gl.disable(gl.DEPTH_TEST); }
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.ways); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, map, 0, 0, SKIN, SKIN); }
      if (S.l === 1) { const { p: p2, at: at2 } = c.P.broad, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, c.broad, 0, broadAt(S.f, S.i, S.j)); gl.useProgram(p2); gl.bindVertexArray(c.none); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.h); gl.uniform1i(at2.uH, 0); gl.uniform1f(at2.uLayer, layer); gl.uniform1f(at2.uStep, step); gl.uniform3f(at2.uAt, -1 + S.i * side, -1 + S.j * side, side / CORE); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteFramebuffer(f); } }
    if (S.paper !== undefined && S.l < 2) { this.choice.made(name, layer, S, map); this.hand?.madeSkin(name); this.told.made += 1; return; }
    if (COUNTRY_ON && map >= 0) { this.told_[map] = S.calm === undefined ? 0 : 1; if (S.calm !== undefined) this.country(gl, S, layer, map, step); }
    // The skin itself. (The first lays the stores out by itself: `lay`.)
    this.laid = null;
    const near_ = S.layers !== undefined, { p, at } = near_ ? c.P.close : c.P.skin, side = 2 / 4 ** S.l, F = FACES[S.f], layers = new Float32Array(ABOVE + 1), place = new Float32Array((ABOVE + 1) * 3); let many = 0; const names: string[] = [name];
    gl.useProgram(p); gl.bindVertexArray(c.none);
    for (let e = 0; e <= ABOVE && e <= S.l; e += 1) { const k = 4 ** e, i = Math.floor(S.i / k), j = Math.floor(S.j / k), s = e === 0 ? layer : this.skins.get(nameOf(S.l - e, S.f, i, j))?.layer; if (s === undefined) break; if (e > 0) names.push(nameOf(S.l - e, S.f, i, j)); layers[e] = s; place[e * 3] = ((S.i - i * k) * CORE) / k; place[e * 3 + 1] = ((S.j - j * k) * CORE) / k; place[e * 3 + 2] = 1 / k; many += 1; }
    [[gl.TEXTURE_2D_ARRAY, c.h, 'uH'], [gl.TEXTURE_2D, c.kind, 'uKind'], [gl.TEXTURE_2D, c.river, 'uRiver'], [gl.TEXTURE_2D_ARRAY, c.skin[1], 'uB']].forEach(([t, x, u], k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(t as number, x as WebGLTexture); gl.uniform1i(at[u as string], k); });
    gl.uniform1i(at.uMany, many); gl.uniform1fv(at.uLayer, layers); gl.uniform3fv(at.uPlace, place); gl.uniform1f(at.uStep, step); gl.uniform3f(at.uAt, -1 + S.i * side, -1 + S.j * side, side / CORE);
    if (this.hand === null) gl.uniform1i(at.uStrokes, 0); else this.hand.tellSkin(gl, at, S, names);
    gl.uniform4f(at.uParent, many > 1 ? place[3] : 0, many > 1 ? place[4] : 0, 0, many > 1 ? layers[1] : -1);
    gl.uniform4f(at.uSun, look.sun[0], look.sun[1], look.sun[2], COUNTRY_ON ? 1 : tallAt(splitAt(side * RADIUS, 0.0025, this.knobs.stepCells) * 0.5)); // (THE COUNTRY: shadows are thrown by the true land, however tall it is drawn.)
    if (S.layers !== undefined && S.cut !== undefined && S.up !== undefined) {
      const N = S.layers, A = lay0 as Float32Array, B = lay1 as Float32Array, net = 8192;
      [[c.lays[0], A, 'uLay0'], [c.lays[1], B, 'uLay1']].forEach(([t, v, u], k) => { gl.activeTexture(gl.TEXTURE5 + k); gl.bindTexture(gl.TEXTURE_2D, t as WebGLTexture); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIDE, SIDE, gl.RGBA, gl.FLOAT, v as Float32Array); gl.uniform1i(at[u as string], 5 + k); });
      const a = N.along * N.per, b = N.over * N.per; gl.uniform4f(at.uPlaceIn, (S.i * CORE * a) % net, (S.j * CORE * b) % net, a, b);
      const I = new Float32Array(54); I.set(look.matters.subarray(0, 39)); for (let k = 13; k < 18; k += 1) I.set(look.ink.subarray(24, 27), k * 3); gl.uniform3fv(at.INKS, I); gl.activeTexture(gl.TEXTURE0);
    }
    gl.uniform1f(at.uCalm, this.calm); gl.uniform3fv(at.uInk, look.ink); gl.uniform3fv(at.uGrown, look.grown);
    // Four sizes of patch, fixed to the ground (24, 6, 1.5 and 0.4 m): each there only where it is some samples wide.
    const every = new Float32Array(4), from = new Float32Array(4), lattice = new Float32Array(8);
    for (let o = 0; o < 4; o += 1) { const wide = 4 * 4 ** (S.l - 7 - o); every[o] = 1 / Math.max(1e-6, wide); from[o] = Math.min(1, Math.max(0, (wide - 1.5) / 2)); const u = (S.i * CORE) / wide, v = (S.j * CORE) / wide; lattice[o * 2] = u % 65536; lattice[o * 2 + 1] = v % 65536; }
    gl.uniform2i(at.uBase, (S.i * CORE) % 1048576, (S.j * CORE) % 1048576); gl.uniform1f(at.uGrain, S.l >= 8 ? 1 : 0); gl.uniform1fv(at.uEvery, every); gl.uniform1fv(at.uFrom, from); gl.uniform2fv(at.uLattice, lattice); gl.uniform4f(at.uOut, F[0], F[1], F[2], 0); gl.uniform4f(at.uRight, F[3], F[4], F[5], 0); gl.uniform4f(at.uUp, F[6], F[7], F[8], 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.wholeFrame); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Taken apart into the skin's four, and made smaller twice, each time out of the packed sheet and straight into its layer: nothing is copied. (A sheet can't be read out of the same store it is drawn into.)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.whole); gl.useProgram(c.P.apart.p); gl.uniform1i(c.P.apart.at.uU, 0);
    for (let m = 0; m < 3; m += 1) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, c.frames[m]); (m === 0 ? [c.skin[0], c.skin[1], c.rivers, c.skin[2]] : c.skin).forEach((t, k) => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, t, m, layer));
      if (m === 1) { gl.useProgram(c.P.half.p); gl.uniform1i(c.P.half.at.uU, 0); } if (m > 0) gl.uniform1i(c.P.half.at.uM, m); gl.viewport(0, 0, SKIN >> m, SKIN >> m); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    this.choice.made(name, layer, S, map); this.light.made(this.skins.get(name), S, cuts); this.hand?.madeSkin(name);
    this.told.made += 1;
  }

  /** ...the cuts drawn, each with the side of it that the sun falls on (again as the sun goes on: `light-skins.ts`). `wide`: six numbers a stretch. */
  cutsInto(gl: WebGL2RenderingContext, l: number, f: number, i: number, j: number, layer: number, wide: Float32Array): void {
    const c = this.card as NonNullable<Round['card']>, step = ((2 / 4 ** l) * RADIUS) / CORE, F = FACES[f], a = -1 + (2 * i + 1) / 4 ** l, b = -1 + (2 * j + 1) / 4 ** l, up = [0, 1, 2].map((k) => F[k] + a * F[3 + k] + b * F[6 + k]), l2 = Math.hypot(...up), sun = this.look.sun, high = (sun[0] * up[0] + sun[1] * up[1] + sun[2] * up[2]) / l2, flat = sun.map((v, k) => v - (high * up[k]) / l2), x = flat[0] * F[3] + flat[1] * F[4] + flat[2] * F[5], y = flat[0] * F[6] + flat[1] * F[7] + flat[2] * F[8], len = Math.hypot(x, y) || 1;
    /* (Straight into its layer: nothing is copied.) */ gl.bindFramebuffer(gl.FRAMEBUFFER, c.cutFrame); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, c.cuts, 0, layer); gl.viewport(0, 0, SKIN, SKIN); gl.clearColor(0.5, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (wide.length > 0) { gl.useProgram(c.P.cut.p); gl.uniform2f(c.P.cut.at.uWay, x / len, y / len); gl.uniform1f(c.P.cut.at.uDeep, 2 * step * 0.62); gl.bindVertexArray(c.bars); gl.bindBuffer(gl.ARRAY_BUFFER, c.bar); gl.bufferData(gl.ARRAY_BUFFER, wide, gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, wide.length / 6); }
  }
  /** (For `light-skins.ts`, which mustn't ask this file for a sum while it is being read.) */
  readonly tallOf = tallAt;
  /**
   * THE STORES ARE LAID OUT BEFOREHAND. A card finds the room for a store (35 MB each for the inks) only when something is first drawn into it. From orbit only the map is drawn, so the first ground was drawn just as one began to fall, into
   * four of them at once: a third of a second without a picture. So one cell of nothing goes into each, a few pictures apart, as soon as the drawer is there.
   */
  private lay(c: NonNullable<Round['card']>): void {
    if (this.laid === null || c.gl.isContextLost()) return; this.laid += 1; if (this.laid % LAYS !== 0) return;
    const { gl } = c, one = [c.cuts, c.skin[0], c.skin[1], c.skin[2], c.rivers][this.laid / LAYS - 1]; if (one === undefined) { this.laid = null; return; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.cutFrame); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, one, 0, 0); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.flush();
  }
  /** Pictures since there is a drawer; null: all are laid out, or the first ground has been made (which lays them out itself). */
  private laid: number | null = 0;

  /** Asks the programs still out whether they are done. False: some without which no land can be drawn aren't. */
  private awake(): boolean { const c = this.card; if (c === null) return false; c.programs.look(); this.lay(c); this.tryClose(c.gl); this.rocky?.look(); return c.programs.has(NEEDED); }
  /**
   * THE FIRST USE OF `close` COUNTS AS WELL as its making: a card may put a program together only when it is drawn with. So it draws one cell of nothing as soon as it is there, and no ground is made with it before the card says that this is done.
   * (A card that can't say when a program is ready is waited for as ever: there it counts at once.)
   */
  private closeAt: 'no' | 'used' | WebGLSync = 'no';
  private tryClose(gl: WebGL2RenderingContext): void {
    const c = this.card; if (c === null || this.closeAt === 'used' || c.P.close === undefined || gl.isContextLost()) return;
    if (!c.programs.says) { this.closeAt = 'used'; return; }
    if (this.closeAt !== 'no') { if (gl.getSyncParameter(this.closeAt, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(this.closeAt); this.closeAt = 'used'; } return; }
    const { p, at } = c.P.close; gl.useProgram(p); gl.bindVertexArray(c.none); ([[gl.TEXTURE_2D_ARRAY, c.h, 'uH', 0], [gl.TEXTURE_2D, c.kind, 'uKind', 1], [gl.TEXTURE_2D, c.river, 'uRiver', 2], [gl.TEXTURE_2D_ARRAY, c.skin[1], 'uB', 3], [gl.TEXTURE_2D, c.lays[0], 'uLay0', 5], [gl.TEXTURE_2D, c.lays[1], 'uLay1', 6]] as const).forEach(([t, x, u, k]) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(t, x); gl.uniform1i(at[u], k); });
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, c.wholeFrame); gl.viewport(0, 0, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
    this.closeAt = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) ?? 'used'; gl.flush();
  }
  /** Can the ground at one's feet be made by now? (Whoever steers the fall asks: until then no lower than the ground before it is good for.) */
  get closeReady(): boolean { return this.closeAt === 'used'; }
  /** IS THERE A DRAWER YET? Whoever shows the land asks this, and shows what he has until then: at a first visit its programs take some seconds, in the background. */
  get ready(): boolean { return this.card !== null && this.card.programs.has(NEEDED); }
  /** Can a square's skin be made just now? (The ground at one's feet has the longest program: until it is done such a square waits, and the one over it is drawn, as for any that is late.) */
  bakes(S: Square): boolean { return this.card !== null && (S.layers === undefined ? this.card.P.skin !== undefined : this.closeReady); }
  /** The second programs (`lake-words.ts`), for land that a rock or a lake touches: asked for when the first rock rises, or beforehand by whoever takes the rock in hand; they come in the background like all others (`programs.ts`). Until one is there such a piece is drawn by the dig's or the plain one: the rock stands, its blocks and the lake's water come with it. */
  private rocky: Programs | null = null;
  readyRocks(gl: WebGL2RenderingContext): void { if (this.rocky === null || this.rocky.gl !== gl) this.rocky = new Programs(gl, 'rocks', Object.entries(lakePrograms())); }
  /** One of them, if it is done. */
  private rock(gl: WebGL2RenderingContext, name: 'land' | 'cast' | 'count' | 'paper'): Program | undefined { this.readyRocks(gl); return (this.rocky as Programs).done[name]; }
  /** (THE COUNTRY) Whether the square in each place for a sheet came with its calm ground. One that didn't (the packed world's, `public/land`) is the line's own to draw where the map ends, or it would be inked from an empty sheet. */
  private readonly told_ = new Uint8Array(SHEETS);
  /** THE COUNTRY's sheet of a square (paper-country.ts): its woods, its calm ground, the shadows thrown on it by the true land, here and in the squares above it. */
  private country(gl: WebGL2RenderingContext, S: Square, layer: number, map: number, step: number): void {
    const c = this.card as NonNullable<Round['card']>, { p, at } = c.P.country, side = 2 / 4 ** S.l, F = FACES[S.f], layers = new Float32Array(THROWERS + 1), place = new Float32Array((THROWERS + 1) * 3); let many = 0;
    for (let e = 0; e <= THROWERS && e <= S.l; e += 1) { const k = 4 ** e, i = Math.floor(S.i / k), j = Math.floor(S.j / k), s = e === 0 ? layer : this.skins.get(nameOf(S.l - e, S.f, i, j))?.layer; if (s === undefined) break; layers[e] = s; place.set([((S.i - i * k) * CORE) / k, ((S.j - j * k) * CORE) / k, 1 / k], e * 3); many += 1; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.calm); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIDE, SIDE, gl.RGBA, gl.UNSIGNED_BYTE, S.calm as Uint8Array); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.h);
    gl.useProgram(p); gl.bindVertexArray(c.none); gl.uniform1i(at.uGround, 0); gl.uniform1i(at.uH, 1); gl.uniform1i(at.uMany, many); gl.uniform1fv(at.uLayer, layers); gl.uniform3fv(at.uPlace, place); gl.uniform1f(at.uStep, step); gl.uniform3f(at.uAt, -1 + S.i * side, -1 + S.j * side, side / CORE); gl.uniform3fv(at.uSun, this.look.sun); gl.uniform3f(at.uOut, F[0], F[1], F[2]); gl.uniform3f(at.uRight, F[3], F[4], F[5]); gl.uniform3f(at.uUp, F[6], F[7], F[8]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.sheetFrame); gl.viewport(0, 0, SKIN, SKIN); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.sheet); gl.useProgram(c.P.calmed.p); gl.uniform1i(c.P.calmed.at.uLaid, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, c.calmFrame); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.lands); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, map, 0, 0, SKIN, SKIN);
  }

  /** One node's corners onto the card (`choose.ts`). */
  sendCorners(gl: WebGL2RenderingContext, slot: number, row: Float32Array): void { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, (this.card as NonNullable<Round['card']>).corners); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, slot, CORNER_TEXELS, 1, gl.RGBA, gl.FLOAT, row); }
  /** One picture's work before it is drawn: `dt` seconds since the last. What is drawn, what is made ready and what is given up for it: `choose.ts`. Its canvas or frame is bound again after. */
  prepare(gl: WebGL2RenderingContext, eye: Eye, dt: number, into: WebGLFramebuffer | null = null, most = this.knobs.skins): void {
    this.start(gl); this.far.dt = dt; if (this.near !== null) this.near.far = this.far; if (gl.isContextLost()) return;
    if (!this.awake()) { this.told.waiting = 1; gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.viewport(0, 0, eye.w, eye.h); return; } // (Its programs aren't translated yet: nothing is chosen, made or drawn, and nobody waits.)
    this.calm = calmFrom(eye.up ?? 0); this.cell = eye.cell; if (this.hand !== null) { this.hand.go(dt); this.hand.sink(this.roots); if (this.hand.fresh) this.choice.wake(); } // (What is dug changes how low and how high a piece is, and so what is chosen.)
    this.choice.prepare(gl, eye, dt, most); this.light.prepare(gl, this, this.card as NonNullable<Round['card']>, eye, dt, most > this.knobs.skins); this.hand?.water?.go(dt, this.raw, (names) => (this.helped ?? this.source).ask(names)); this.hand?.lakes?.work(this.raw, (names) => (this.helped ?? this.source).ask(names)); this.hand?.keep(this.drawer, this.raw, eye.at, this.look.sun);
    gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.viewport(0, 0, eye.w, eye.h);
  }

  /** What takes sun and sky from the land (`shade.ts`), or that nothing does. (A program must have something of each kind to read, so its six are told apart even then.) */
  private shadeFor(gl: WebGL2RenderingContext, at: Program['at'], eye: Eye): void {
    const n = this.near, s = n?.shade ?? null; if (n !== null && s !== null && n.told.near) { s.tell(gl, at, true, n.back(this.look)); return; }
    if (!GREAT) { places(gl, at); gl.uniform4f(at.uShadeOn, 0, 0, 0, 0); return; }
    const high = dot(this.look.sun, eye.at) / Math.sqrt(dot(eye.at, eye.at)); bare(gl, at, this.far, this.shaded(eye), high, thrownBack(this.look, high, this.thrown));
  }
  private readonly thrown: Three = [0, 0, 0];
  /** OVER THE CROWNS: what the crowns shade, from so many metres off on; a picture that no other shares a place with, so a place of its own. */
  private crownsFor(gl: WebGL2RenderingContext, at: Program['at'], from: number): void { if (!at.uCrownMap) return; if (this.crowns !== null) this.crowns.tell(gl, at, 16, from); else { gl.uniform1i(at.uCrownMap, 16); gl.uniform1f(at.uCrownOn, 0); } }
  /** Is the land's shade wanted there? (`shadows` off, to measure without: nowhere.) */
  private shaded(eye: Eye): boolean { return GREAT && farStrength(eye.up ?? 0) > 0 && this.near?.shadows !== false; }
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
    const c = this.card; if (c === null || c.gl !== gl || gl.isContextLost() || !this.ready) return;
    const own = this.ownFor(gl, eye.w, eye.h), now = `${eye.at}|${eye.ahead}|${eye.right}|${COUNTRY_ON ? eye.rest : eye.tall}|${eye.cell}`, still = this.was === now && this.hand?.fresh !== true && this.hand?.lakes?.moves() !== true; this.was = now; /* (What is dug is there at once, it doesn't come softly.) */ if (this.hand !== null) this.hand.fresh = false; if (ANYWHERE && this.anywhere) { this.near = landHere(gl, this.near, this.helpers, eye); if (this.near !== null) this.near.far = this.far; } if (this.near !== null) { this.near.land = this.dugLand; this.near.cast = (way) => this.cast(gl, eye, way); this.risen(); if (this.near.shade !== null) this.near.shade.told.far = false; this.near.prepare(gl, eye, this.lit(eye)); }
    if (CROWNS_ON) { if (this.near !== null) this.near.crowned = this.crowns !== null; this.crowns?.prepare(gl, eye, this.look, this.dugLand, this.fresh); } // (OVER THE CROWNS)
    // (THE BALL AND THE MAP: while all of it is map a cell is looked at once, so no cell is half of two inks; and nothing near is there to draw.)
    const map = this.shown.length > 0 && this.shown.every((v) => this.onMap(v, eye) && (!COUNTRY_ON || v.far * eye.cell >= 12)), look = this.lit(eye), on = map ? own.u.f : own.m;
    if (!map && this.shaded(eye) && this.near?.shade?.told.far !== true) this.far.prepare(gl, eye.at, this.look.sun, eye.up ?? 0, COUNTRY_ON ? 1 : eye.tall /* (THE COUNTRY: the land's shade by the true land: how tall it stands goes by how far off it lies, and what is drawn by these words lies nearer than 3 km, where it is true. The country's sheets have the hills' shade beyond.) */, farStrength(eye.up ?? 0) > 0.25); /* (Where nothing is made ready, the land's own shade all the same.) */
    gl.bindFramebuffer(gl.FRAMEBUFFER, on); gl.viewport(0, 0, eye.w, eye.h); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!map) this.near?.draw(gl, eye, look); this.land(gl, eye); if (CROWNS_ON && !map) this.crowns?.draw(gl, eye, this.look, this.near?.told.near ? this.near.swap(eye) : 0, (at) => this.shadeFor(gl, at, eye)); // (What stands before the land first: what it hides is then never worked out.)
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
  private risen(): void { if (this.near?.shade) this.near.shade.moves = this.told.corners > 0 || this.drawn.some(({ node: n }) => n.risen < 1); let some = this.told.corners > 0; for (const { node: n, far } of this.drawn) if (n.risen < 1 && far < 60) { some = true; break; } if (this.near?.shade) this.near.shade.risesHere = some; if (this.moving && !some) this.near?.shade?.landed(); this.moving = some; }
  /** Is this node drawn as a map (paper.ts)? By its nearness alone, a whole node at a time. */
  private onMap({ node: n, far }: Pick, eye: Eye): boolean { return n.l <= COUNTRY.levels && (n.l < 2 || far * eye.cell >= COUNTRY.to) && (this.choice.skinOf(n)?.map ?? -1) >= 0 && (!COUNTRY_ON || far * eye.cell >= COUNTRY.from || this.told_[this.choice.skinOf(n)?.map ?? 0] === 1); }
  /** What of the land lies in a square of the sun's, into it. How many faces. */
  private cast(gl: WebGL2RenderingContext, eye: Eye, way: Way): number { const { faces, nodes, levels, finest, step, faint } = this.told; this.land(gl, eye, false, way); const n = this.told.faces; Object.assign(this.told, { faces, nodes, levels, finest, step, faint }); return n; }
  /** Whether this card can keep what lies past either end of its depth (`EXT_depth_clamp`), asked once. */
  private ends: { gl: WebGL2RenderingContext; clamp: number | null } | null = null;
  /**
   * The pieces drawn by one call, in a store of their own that begins with them. (They lay one lot after another in ONE store, and each call was told where its lot begins: on a real card, by Direct3D, some calls then drew nothing, and whole pieces of ground were missing
   * while land came in; the same picture drawn by software had them all. A store that was made anew in place, `bufferData` once more, did the same from then on: so one that gets too small is given up, and another made.)
   */
  private lot(gl: WebGL2RenderingContext, c: NonNullable<Round['card']>, m: number, rows: Float32Array, from: number, many: number): void {
    let L = c.lots[m]; if (L === undefined || L.room < many) { if (L !== undefined) { gl.deleteVertexArray(L.mesh); gl.deleteBuffer(L.each); } L = c.lots[m] = { mesh: gl.createVertexArray() as WebGLVertexArrayObject, each: gl.createBuffer() as WebGLBuffer, room: Math.max(32, 2 ** Math.ceil(Math.log2(many))) }; gl.bindVertexArray(L.mesh); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.index); gl.bindBuffer(gl.ARRAY_BUFFER, L.each); gl.bufferData(gl.ARRAY_BUFFER, L.room * 80, gl.DYNAMIC_DRAW); for (let k = 0; k < 5; k += 1) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 80, k * 16); gl.vertexAttribDivisor(k, 1); } }
    gl.bindVertexArray(L.mesh); gl.bindBuffer(gl.ARRAY_BUFFER, L.each); gl.bufferSubData(gl.ARRAY_BUFFER, 0, rows, from * 20, many * 20);
  }
  /** The faces themselves, into what is bound, with its depth. `count`: each look adds one step of red instead. `way`: seen from the sun instead, what lies in that square. */
  land(gl: WebGL2RenderingContext, eye: Eye, count = false, way: Way | null = null): void {
    const c = this.card; if (c === null || c.gl !== gl || gl.isContextLost()) return;
    const { rows, told, hand } = this; let look = this.look, q = 0, faces = 0; told.levels = []; told.finest = 0; told.step = this.step; told.faint = this.faint;
    // (THE BALL AND THE MAP: the near nodes in the line's own drawing first, then those that are map, each kind of mesh together.)
    const lakes = hand?.lakes ?? null, lots = [...MESHES, ...MESHES, ...MESHES, ...MESHES, ...MESHES].map(() => 0), P = MESHES.length, map = this.shown.map((v) => !count && way === null && this.onMap(v, eye));
    // (And last the pieces that lack a stroke, with the dig's words: `hand.ts`, lacks. All others go without.)
    const lacks = this.shown.map(({ node: n }, k) => { if (hand === null || hand.many === 0 || map[k]) return false; const a = this.choice.skinOver(n); return hand.lacks(n.l, n.f, n.si, n.sj, Math.min(hand.nodeAge(n), hand.skinAge(n.square), a === null ? 0 : hand.skinAge(a.name))); });
    // (After them what a rock or a lake touches, by a program that is made when the first rock rises: `lake-words.ts`.)
    const part = lakes === null ? null : this.shown.map(({ node: n }, k) => (lakes.touches(n) ? (map[k] ? 4 : 3) : map[k] ? 1 : lacks[k] ? 2 : 0)), parts = lakes === null ? 3 : 5;
    const meshes = this.shown.map((v) => meshFor(v, eye, this.faint)); for (let m = 0; m < parts * P; m += 1) for (let w = 0; w < this.shown.length; w += 1) { const pick = this.shown[w];
      const n = pick.node; if (meshes[w] !== m % P || (part !== null ? part[w] : map[w] ? 1 : lacks[w] ? 2 : 0) !== Math.floor(m / P) || (way !== null && pick.far > way.wide * 1.5)) continue;
      const s = this.choice.skinOf(n), a = this.choice.skinOver(n); if (s === null || a === null || n.slot < 0 || q >= SLOTS) continue;
      const above = hand === null || n.l < 2 ? '' : nameOf(n.l - 2, n.f, n.si >> 4, n.sj >> 4), base = this.base[n.slot], out = RADIUS + eye.rest, stands = COUNTRY_ON ? standAt(Math.hypot(n.mid[0] * out - eye.at[0], n.mid[1] * out - eye.at[1], n.mid[2] * out - eye.at[2])) : n.risen, r = COUNTRY_ON ? out + (base - eye.rest) * stands : RADIUS + base * eye.tall, { step, x, y } = placeIn(n), o = q * 20, fades = n.l === 0 ? -1 : n.g === 2 * n.l + 1 ? 1 : 0;
      rows[o] = n.mid[0] * r - eye.at[0]; rows[o + 1] = n.mid[1] * r - eye.at[1]; rows[o + 2] = n.mid[2] * r - eye.at[2]; rows[o + 3] = n.slot + (hand === null ? 0 : 4096 * hand.nodeAge(n)) + Math.min(0.96, Math.max(0, (0.99995 - dot(s.sun, look.sun)) * 1200)); /* (and how far the sun has gone on since its skin was made) */
      rows[o + 4] = n.mid[0]; rows[o + 5] = n.mid[1]; rows[o + 6] = n.mid[2]; rows[o + 7] = n.g === 0 ? 1e12 : splitAt(n.wide * 2, eye.cell, this.step);
      rows[o + 8] = s.layer + (hand === null ? 0 : 512 * (hand.skinAge(n.square) + 33 * hand.skinAge(above))); rows[o + 9] = x; rows[o + 10] = y; rows[o + 11] = step; rows[o + 12] = n.risen; rows[o + 13] = stands; rows[o + 14] = n.f + 8 * n.l; rows[o + 15] = fades; rows[o + 16] = base; rows[o + 17] = a.layer + (hand === null ? 0 : 512 * hand.skinAge(a.name) + 32768 * (this.skins.get(above)?.layer ?? 511)); rows[o + 18] = (n.si & 3) * (CORE / 4); rows[o + 19] = (n.sj & 3) * (CORE / 4);
      if (map[w]) { rows[o + 8] = COUNTRY_ON ? rows[o + 8] + s.map - s.layer : s.map; rows[o + 17] = COUNTRY_ON ? rows[o + 17] + a.map - a.layer : a.map; } // (A map's node reads the sheets, which have their own store. How many strokes each has stays beside it: `lake-words.ts`.)
      q += 1; lots[m] += 1; faces += MESHES[m % P].faces; told.levels[n.l] = (told.levels[n.l] ?? 0) + 1; told.finest = Math.max(told.finest, n.g);
    }
    told.nodes = q; told.faces = faces; if (q === 0) return;
    const A = 2 / Math.log2(FAR / NEAR), E = eye.at, high = Math.sqrt(dot(E, E)) - RADIUS; let from = 0;
    for (let kind = 0; kind < parts; kind += 1) { const paper = kind === 1 || kind === 4, dug = kind === 2, laked = kind > 2;
    if (!lots.some((n, k) => n > 0 && Math.floor(k / P) === kind)) continue;
    const { p, at } = (laked ? this.rock(gl, way !== null ? 'cast' : count ? 'count' : paper ? 'paper' : 'land') : undefined) ?? (way !== null ? ((dug || laked ? c.P.castDug : null) ?? c.P.cast) : count ? c.P.count : paper ? c.P.paper : (dug || laked ? c.P.dug : null) ?? c.P.land); gl.useProgram(p); look = paper ? this.look : this.lit(eye); if (COUNTRY_ON) { gl.uniform1f(at.uCell, eye.cell); gl.uniform1f(at.uAirs, airsAt(eye.up ?? 0)); gl.uniform3f(at.uWoodBy, look.woods[3] / look.ink[12], look.woods[4] / look.ink[13], look.woods[5] / look.ink[14]); }
    if (paper) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.sheets); gl.uniform1i(at.uSheet, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.ways); gl.uniform1i(at.uWays, 2); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.broad); gl.uniform1i(at.uBroad, 5); gl.uniform3fv(at.uPale, paleOf(look.paper)); gl.uniform3fv(at.uInks, look.paper); if (!COUNTRY_ON) gl.uniform3fv(at.uTurn, toLine(look.paper, look.ink)); else { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.lands); gl.uniform1i(at.uLand, 4); gl.uniform3fv(at.uWoods, look.woods); gl.uniform1f(at.uAirWay, airWay(eye.up ?? 0)); gl.uniform1f(at.uAirs, airsAt(eye.up ?? 0)); gl.uniform1f(at.uDays, daysAt(eye.up ?? 0)); } /* (THE COUNTRY) */ gl.uniform1f(at.uCell, eye.cell); gl.uniform3fv(at.uThrough, through(look.air)); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.corners); gl.uniform1i(at.uCorners, 0); if (!paper) (['uA', 'uB'] as const).forEach((u, k) => { gl.activeTexture(gl.TEXTURE1 + k); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.skin[k]); gl.uniform1i(at[u], k + 1); }); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.rivers); gl.uniform1i(at.uW, 3); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.skin[2]); gl.uniform1i(at.uK, 7); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.cuts); gl.uniform1i(at.uCut, 6); gl.uniform3fv(at.uKinds, [0, 4, 8, 1, 13].flatMap((k) => [look.ink[k * 3], look.ink[k * 3 + 1], look.ink[k * 3 + 2]])); /* (THE LAND'S RECORD) */ if (CROWNS_ON && this.crowns !== null && !paper) gl.uniform3fv(at.uWoodFloor, floorOf(look)); /* (OVER THE CROWNS: under single trees both sides of the border have the country's own floor) */ gl.uniform3f(at.uWater, look.ink[39], look.ink[40], look.ink[41]); gl.uniform3f(at.uShallow, look.ink[42], look.ink[43], look.ink[44]); gl.uniform3f(at.uSea, look.ink[45], look.ink[46], look.ink[47]);
    if (paper) { if (COUNTRY_ON) { this.shadeFor(gl, at, eye); /* (THE COUNTRY: the trees' shadows on it; on a map alone none fall) */ gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.skin[1]); gl.uniform1i(at.uFine, 7); /* (8 to 13 are the near things' shadows') */ if (CROWNS_ON) this.crownsFor(gl, at, 1); } } else if (way === null) { this.shadeFor(gl, at, eye); if (CROWNS_ON) this.crownsFor(gl, at, this.near?.told.near ? this.near.swap(eye) : 1); } else this.near?.square(gl, at, way);
    gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, c.chances); gl.uniform1i(at.uChances, 14); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, paper ? c.mapPlaces : c.places); gl.uniform1i(at.uPlaces, 15); gl.uniform1f(at.uGrain, grainFrom(eye.up ?? 0)); gl.uniform1f(at.uCalm, calmFrom(eye.up ?? 0));
    if (hand === null) gl.uniform1i(at.uStrokes, 0); else { hand.tell(gl, at, eye.at); const M = look.matters; gl.uniform3f(at.uSoil, M[12], M[13], M[14]); if ((hand.many > 0 || laked) && !paper) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.h); } } if (!paper) gl.uniform1i(at.uH, 5);
    if (laked) { /* (The country's own sheet lies at 4, so on paper the lakes' maps lie at 6, where the land has its cuts, and the heights at 13, where the land has its sheet of leaves.) */ if (COUNTRY_ON && paper) { gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.h); gl.uniform1i(at.uH, 13); } (lakes as NonNullable<typeof lakes>).tell(gl, at, eye.at, COUNTRY_ON && paper ? 6 : 4); const I = look.ink; gl.uniform3f(at.uStone, I[24], I[25], I[26]); gl.uniform3f(at.uGravel, I[51], I[52], I[53]); const g_ = look.grown; gl.uniform3f(at.uReed, (g_[9] + g_[12]) * 0.5, (g_[10] + g_[13]) * 0.5, (g_[11] + g_[14]) * 0.5); gl.uniform3f(COUNTRY_ON && paper ? at.uShore : at.uPale, I[27] * 0.4 + 0.55, I[28] * 0.4 + 0.53, I[29] * 0.4 + 0.48); }
    const face = this.near?.face(eye) ?? null; if (face === null) gl.uniform4f(at.uFace, 0, 0, 0, 0); else gl.uniform4f(at.uFace, ...face);
    const { right: R, down: D, ahead: H } = eye; gl.uniformMatrix3fv(at.uLook, false, [R[0], D[0], H[0], R[1], D[1], H[1], R[2], D[2], H[2]]); gl.uniform4f(at.uLens, 2 / (eye.w * eye.cell), 2 / (eye.h * eye.cell), A, -1 - A * Math.log2(NEAR));
    gl.uniform4f(at.uEye, Math.max(0, high / 1000), COUNTRY_ON ? eye.rest : eye.tall, SKIRT, 0); gl.uniform3f(at.uFrom, E[0] / 1000, E[1] / 1000, E[2] / 1000); if (!COUNTRY_ON) gl.uniform1f(at.uTall, eye.tall); gl.uniform3fv(at.uSun, look.sun); gl.uniform3fv(at.uRights, FACES.flatMap((v) => v.slice(3, 6))); gl.uniform3fv(at.uFaceUps, FACES.flatMap((v) => v.slice(6, 9)));
    if (LOOK_ON) { const o = overOf(look.there); gl.uniform3f(at.uOver, o[0], o[1], o[2]); }
    gl.uniform3fv(at.uSunInk, look.sunInk); gl.uniform3fv(at.uSkyInk, look.skyInk); gl.uniform3fv(at.uThere, look.there); gl.uniform3fv(at.uRound, look.round); gl.uniform4fv(at.uAirClean, look.air.uAirClean); gl.uniform4fv(at.uAirLow, look.air.uAirLow); gl.uniform2fv(at.uAirBend, look.air.uAirBend); if (way === null) tellNight(gl, at, look, null, nightFrom(eye.up ?? 0));
    /* (Nothing is cut off for lying too near or too far: of a great face close by, its depth told at its corners alone, parts come out past either end.) */ if (this.ends?.gl !== gl) this.ends = { gl, clamp: (gl.getExtension('EXT_depth_clamp') as { DEPTH_CLAMP_EXT: number } | null)?.DEPTH_CLAMP_EXT ?? null }; if (this.ends.clamp !== null && way === null) gl.enable(this.ends.clamp);
    gl.disable(gl.CULL_FACE); gl.depthMask(true); if (count) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); } else gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    for (let m = kind * P; m < (kind + 1) * P; from += lots[m], m += 1) if (lots[m] > 0) { this.lot(gl, c, m, rows, from, lots[m]); gl.drawElementsInstanced(gl.TRIANGLES, MESHES[m % P].faces * 3, gl.UNSIGNED_SHORT, MESHES[m % P].from * 2, lots[m]); }
    }
    gl.disable(gl.BLEND); gl.bindVertexArray(null); if (this.ends !== null && this.ends.clamp !== null) gl.disable(this.ends.clamp); if (this.near?.shade) this.near.shade.clear(gl); else { gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); gl.activeTexture(gl.TEXTURE0); }
  }
}
/** OVER THE CROWNS: the floor under single trees, which is the country's, as so many times the line's own ink of wood. */
const floorOf = (l: Look): number[] => [0, 1, 2].map((c) => (l.woods[6 + c] * FLOOR) / l.ink[12 + c]);
/** How far a skirt hangs down, against the distance from which its node is its parent's shape. (At 0.012 a real card showed single cells of sky where pieces of different fineness meet.) */
export const SKIRT = 0.05;

/**
 * HOW TALL THE LAND IS DRAWN, by the eye's height over the ground (metres): the site's ten times from high orbit, the bench's 3 at 400 km, 2 at 40, 1.25 at 4, and true from 200 m down. One smooth curve of the height's logarithm that only climbs.
 */
const GLIDE = [[2.3, 1], [3.6, 1.25], [4.6, 2], [5.6, 3], [6.9, 10], [7.3, 10]] as const;
export function tallAt(up: number): number {
  const x = Math.log10(Math.max(1, up)), n = GLIDE.length; if (x <= GLIDE[0][0]) return 1; if (x >= GLIDE[n - 1][0]) return GLIDE[n - 1][1];
  const rise = GLIDE.slice(1).map((p, k) => (p[1] - GLIDE[k][1]) / (p[0] - GLIDE[k][0])), lean = GLIDE.map((_, k) => (k === 0 || k === n - 1 || rise[k - 1] * rise[k] <= 0 ? 0 : (2 * rise[k - 1] * rise[k]) / (rise[k - 1] + rise[k])));
  let k = 0; while (x > GLIDE[k + 1][0]) k += 1;
  const w = GLIDE[k + 1][0] - GLIDE[k][0], t = (x - GLIDE[k][0]) / w, a = t * t;
  return (1 + 2 * t) * (1 - t) * (1 - t) * GLIDE[k][1] + t * (1 - t) * (1 - t) * w * lean[k] + a * (3 - 2 * t) * GLIDE[k + 1][1] + a * (t - 1) * w * lean[k + 1];
}
/** An eye over (or before) a place of the ball. `up`: metres over the ground there; `ground`: that ground's height; `back`: metres it stands back from it along its way. The eye rides on the land as it is drawn under it. `rest`: the broad height of the land round it (squares.ts `restAt`). */
export function eyeAt(place: Three, ground: number, up: number, yaw: number, pitch: number, wide: number, w: number, h: number, back = 0, rest = 0): Eye {
  const l = Math.hypot(place[0], place[2]), e: Three = [place[2] / l, 0, -place[0] / l], n: Three = [place[1] * e[2], place[2] * e[0] - place[0] * e[2], -place[1] * e[0]], high = Math.max(0, ground), tall = COUNTRY_ON ? standAt(up) : tallAt(up); if (!COUNTRY_ON) rest = 0;
  const way = (a: number, b: number, c: number): Three => [0, 1, 2].map((i) => a * e[i] + b * n[i] + c * place[i]) as Three, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), r = COUNTRY_ON ? RADIUS + rest + (high - rest) * tall + up : RADIUS + high * tall + up, along = way(cy, sy, 0);
  return { at: place.map((v, i) => v * r - along[i] * back) as Three, ahead: way(cy * cp, sy * cp, sp), right: way(sy, -cy, 0), down: way(cy * sp, sy * sp, -cp), cell: (2 * Math.tan((wide * Math.PI) / 360)) / w, w, h, tall, rest, up };
}
