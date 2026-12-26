/**
 * THE RECORD, ALIVE (docs/lanes/record-alive/BRIEF.md): what lies on the land, made where the land is grown. A square of levels 2 to 8 whole, as the drawer takes it (`round/squares.ts` Square): heights, kinds, how wet, how much wood, rivers and the
 * cuts they lie in, on levels 2 and 3 the map's inks, on level 8 METRE's layers. The sums are the bench's, moved over as they are (`Temp/round-ground/world.cjs` grow, `Temp/land-record/record.cjs`): byte for byte (`Temp/check-record-alive.cjs`). No law stands here: what
 * grows where is told by `life.ts`, `leads.ts`, `steep-table.ts`, and dealt by `shares.ts`.
 *
 * ALL IN STEPS (a generator), so that whoever runs it can hear a message in between. A step gives nothing, or the names of pieces of land it can't go on without: they must be there before the next step is asked for. The same square whoever asks, in
 * whatever order: what is remembered here is only what would be reckoned again.
 */
import { smallSheet, type Face } from '../round/afar';
import { between } from '../metre/field';
import { LAYER, layersFor, leadsOfMetre, serves } from '../metre/by-record';
import { kindOf } from '../metre/kinds';
import type { Metre } from '../metre/make';
import { metric } from '../metre/net';
import { pileAt } from '../metre/kinds';
import { hash32, snoise } from '../noise';
import { LAYERS, dig, type Layers } from '../round/bed';
import { LAND } from '../round/finer';
import { COUNTRY_ON } from '../round/country-switch';
import { NUMBER, leadOf, nearOf, paperOf } from '../round/paper';
import { countryOf } from '../round/paper-country';
import { bedsOf, hardIn, type Beds } from '../round/rock-words';
import { CORE, EDGE, FACES, RADIUS as R, SIDE, dot, facePoint, nameOf, type Square, type Three } from '../round/squares';
import { ACROSS, EDGE as PIECE, KEEPS, SIZE, WHO, nameOf as pieceOf, faceIn, onFace, ON, pieceAt, whereIs, whoAt } from './ball';
import { GROUND as G, aboveOf, channelOf, riversOf, type Above } from './deep';
import { read } from './grid';
import { HALO, RAST, SOIL_BESIDE, BESIDE, WATERS, cutOf, digsAt, hangsWithin, leadsOf, rubbleSum, smooth, soilWithin, steepWithin, strawOf, wallsOf, wetnessOf, whiteWithin, type Land as Causes } from './leads';
import { lives } from './life';
import type { Land } from './pieces';
import { LAW } from './rock-switch';
import { SKY, skyAt } from './rough';
import { GRID, faceAbove, handOver, letGo, sharesAbove, type FaceAbove } from './record-above';
import { coursesBy } from './record-file';
import { ALL_OUTRIGHT, K, KINDS, LAND_KINDS as Q, MANY, REACH, WHOLE, WIDE, deal, leader, leadsOfParts, living, mixed, overlapped, toldNothing } from './shares';

/** Warmth, rain and COUNTRY's slope are asked every eighth sample, so many a side. */
const M = 21;
const EIGHT = 8;
const N = SIDE * SIDE;
/** Woods and old burns come in patches of these sizes (kilometres). */
const WAVES_KM = [150, 64, 27, 11.5, 4.9, 2.1, 0.9, 0.38, 0.16, 0.07];
/** Who lives there by the law of life, as one of the record's kinds. */
const HERE: Readonly<Record<string, string>> = { TUNDRA: 'MOSS', GRASS: 'GRASS', SAVANNA: 'STRAW', BOREAL: 'NEEDLE', FOREST: 'BROAD', JUNGLE: 'BROAD', WETLAND: 'MARSH', COLD_DESERT: 'CRUST', HOT_DESERT: 'SAND' };
const FOR: Readonly<Record<string, number>> = { MOSS: K.MOSS, STRAW: K.STRAW, MARSH: K.MARSH, CRUST: K.CRUST, SAND: K.SAND };
const INK: Readonly<Record<string, keyof typeof LAND>> = { ROCK: 'ROCK', SCREE: 'SCREE', SAND: 'SAND', SOIL: 'SOIL', STRAW: 'STRAW', MEADOW: 'GRASS', MARSH: 'MARSH', MOSS: 'MOSS', CRUST: 'CRUST', SNOW: 'SNOW', ICE: 'ICE', FRESH: 'FRESH', SEA: 'SEA' };
const AS = KINDS.map((k) => LAND[INK[k] ?? 'GRASS']);
/** What METRE says lies there (`metre/make.ts` LIES), as the drawer's kinds. */
const LIES: readonly (keyof typeof LAND)[] = ['ROCK', 'GRAVEL', 'SCREE', 'SAND', 'SOIL', 'GRASS', 'STRAW', 'HEATH', 'SEDGE', 'REED', 'SNOW', 'SOIL', 'SOIL', 'ICE', 'ROCK', 'SOIL', 'SAND', 'MOSS', 'SEA', 'FRESH'];
/** METRE's level. */
export const NEAREST = 8;
/** So far past a piece of METRE's, in its own widths, the trees that may shade it are asked how much of their ground is wood. */
const TREES_ROUND = 0.7;
const sizeOf = (l: number): number => ((2 / 4 ** l) * R) / CORE;

/** THE BALL FROM ABOVE (`record-above.ts`): a face of it is asked for like a piece of land, by this name (0 to 5). */
export const FACE_FROM = -10;
export const faceName = (f: number): number => FACE_FROM - f;
export const faceOfName = (n: number): number => FACE_FROM - n;
/** What a step asks for: pieces of land (their names in `ball.ts`), or faces of the ball, that must be there before the next. */
export type Asks = readonly number[] | undefined;
type Steps<T> = Generator<Asks, T>;

const BALL: readonly string[] = [0, 1, 2, 3, 4, 5].flatMap((f) => [nameOf(0, f, 0, 0), ...Array.from({ length: 16 }, (_, k) => nameOf(1, f, k >> 2, k & 3))]);
/** A square's land HALO samples past itself on every side, so that two neighbours tell the same of their rim. `lines`: the rivers round it that count (five to a stretch: from, to, water). */
type Wide = { h: Float32Array; up: Float32Array; ground: Uint8Array; water: Float32Array; cs: Float32Array; ch: Float32Array; cw: Float32Array; lines: Float32Array; /** Its own rivers as they are drawn, six to a stretch. */ own: Float32Array };
/** ...of which its children ask only this. */
export type Handed = { h: Float32Array; lines: Float32Array };
/** The shares of level 1 kept for good, for all finer ground is dealt from them: a sample's kinds as two bytes, then how much of each but the last. (0.06 MB a square, laid out 0.28.) */
function tight(u: Uint8Array): Uint8Array {
  const out = new Uint8Array(N * (2 + Q)); let at = 0;
  for (let o = 0; o < u.length; o += MANY) { let mask = 0, last = -1; const head = at; at += 2; for (let q = 0; q < MANY; q += 1) if (u[o + q] > 0) { mask |= 1 << q; if (last >= 0) out[at++] = u[o + last]; last = q; } out[head] = mask & 255; out[head + 1] = mask >> 8; }
  return out.slice(0, at);
}
function loose(t: Uint8Array): Uint8Array {
  const out = new Uint8Array(N * MANY); let at = 0;
  for (let o = 0; o < out.length; o += MANY) { let mask = t[at] + t[at + 1] * 256, rest = WHOLE; at += 2; for (let q = 0; mask > 0; q += 1, mask >>= 1) if ((mask & 1) === 1) { const v = mask === 1 ? rest : t[at++]; out[o + q] = v; rest -= v; } }
  return out;
}
type Known = { o: Causes; water: Uint8Array; rain: Float32Array; sl: Float32Array; n: Float32Array };
type Place = { l: number; f: number; i: number; j: number; side: number; a0: number; b0: number; step: number };
const placeOf = (l: number, f: number, i: number, j: number): Place => { const side = 2 / 4 ** l; return { l, f, i, j, side, a0: -1 + i * side, b0: -1 + j * side, step: (side * R) / CORE }; };

/** The square of level 0 the small sheet comes with. */
const LAST = nameOf(0, 5, 0, 0);
/** How many rows of samples are one step. */
const ROWS = 12;
/** So many squares' shares, and so many squares' land, are remembered for their children: 0.28 and 0.12 MB each. */
const SHARES = 28;
const WIDES = 60;

/** Its rivers for the map, five to a stretch, out of a square's own (six to a stretch). */
function coursesOf(A: Float32Array): Float32Array {
  const courses = new Float32Array((A.length / 6) * 5); for (let k = 0, o = 0; k < A.length; k += 6, o += 5) { courses[o] = A[k]; courses[o + 1] = A[k + 1]; courses[o + 2] = A[k + 2]; courses[o + 3] = A[k + 3]; courses[o + 4] = A[k + 5]; } return courses;
}
/** THE COUNTRY's calm ground and its woods, for the finished square (`round/paper-country.ts` countryOf): out of the same shares its inks are, so the page draws what the bench does. */
const calmOf = (S: Square, u: Uint8Array, hard: Uint8Array | null = null): Uint8Array => countryOf(S.l, u, (S.paper as Uint8Array).map(nearOf), S.courses as Float32Array, leadOf, NUMBER.FRESH, hard);

export class RecordMade {
  private readonly told = new Map<string, Uint8Array>();
  private readonly handed = new Map<string, Handed>();
  private readonly rivers = new Map<number, Float64Array>();
  /** The pieces the square in hand reads: whoever lets land go asks here first. (Whoever goes on with a square puts that one's set here before.) */
  holds = new Set<number>();
  /** `top`: the shares of level 1 out of the site's own file (`record-file.ts`); null: any other world, whose ball is told from above (`record-above.ts`). */
  constructor(readonly land: Land, private readonly top: ((f: number, i: number, j: number) => Uint8Array) | null) { land.wood = (x, y, z) => this.woodAt(x, y, z); }
  /** METRE's pieces (whoever grows them puts them here, and lets them go), and level 7's shares for their trees. */
  readonly metres = new Map<number, Metre>();
  private readonly woods = new Map<string, Uint8Array>();

  /* ---- THE BALL FROM ABOVE: levels 0 and 1 of a world that has no file. */
  private readonly tops = new Map<string, Uint8Array>();
  private readonly rolls: (((l: number, f: number, i: number, j: number) => Float32Array) | undefined)[] = [];
  /** (Level 0 as it was made here, until the small sheet is made of it.) */
  private readonly lows = new Map<number, Face>();
  private readonly faces = new Set<number>();
  hasFace(f: number): boolean { return this.faces.has(f); }
  /** A face that has been told (`tellFace`), here or by the other helper, and its great rivers. */
  takeFace(f: number, face: FaceAbove, courses: Float32Array): void { handOver(this.land, f, face); this.faces.add(f); this.rolls[f] ??= coursesBy(courses); }
  /** The faces go, 8 MB each: once all of the ball is told and none of its squares is being made. (Asked for again, they are told again.) */
  letFacesGo(): void { if (this.faces.size > 0) { letGo(this.land); this.faces.clear(); } }
  /** The squares of the ball whose shares nobody has told yet; none where they came as a file. */
  untold(): string[] { return this.top !== null || this.tops.size === BALL.length ? [] : BALL.filter((n) => !this.tops.has(n)); }
  /** Only a square's shares: the ball told to its end while nothing else is wanted. */
  *shared(name: string): Steps<null> { yield* this.ballShares(name); return null; }
  hasTop(name: string): boolean { return this.tops.has(name); }
  giveTop(name: string): Uint8Array { return this.tops.get(name) as Uint8Array; }
  takeTop(name: string, t: Uint8Array): void { this.tops.set(name, t); }
  /** Its own face, and those its rim reaches over to. */
  private *facesRound(p: Place): Steps<void> {
    const need = new Set([p.f]), P: Three = [0, 0, 0], a = REACH / CORE; for (let k = 0; k <= 16; k += 1) for (const [u, v] of [[k / 16, -a], [k / 16, 1 + a], [-a, k / 16], [1 + a, k / 16]]) { facePoint(p.f, p.a0 + u * p.side, p.b0 + v * p.side, P); need.add(faceIn(pieceAt(0, P[0], P[1], P[2]))); }
    const lack = [...need].filter((f) => !this.faces.has(f)).map(faceName); if (lack.length > 0) yield lack;
  }
  private *ballShares(name: string): Steps<Uint8Array> {
    const had = this.tops.get(name); if (had !== undefined) return loose(had);
    const [l, f, i, j] = name.split('/').map(Number), up = l === 0 ? undefined : yield* this.ballShares(nameOf(0, f, 0, 0));
    yield* this.facesRound(placeOf(l, f, i, j)); const u = sharesAbove(this.land, f, i, j, l as 0 | 1, up); this.takeTop(name, tight(u)); yield; return u;
  }
  /** A square of level 0 or 1, to be drawn as a map: heights, inks and the great rivers. (`wet` is empty: no map asks for it.) */
  private *ball(name: string): Steps<Square> {
    const [l, f, i, j] = name.split('/').map(Number), p = placeOf(l, f, i, j), u = yield* this.ballShares(name); yield* this.facesRound(p);
    const h = new Float32Array(N), kind = new Uint8Array(N), cover = new Uint8Array(N), e = 4 ** (1 - l), half = e >> 1, P: Three = [0, 0, 0], own = faceAbove(this.land, f);
    for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
      const k = y * SIDE + x, o = k * MANY; let z = 0;
      for (let v = 0; v < e; v += 1) for (let q = 0; q < e; q += 1) {
        let X = (i * CORE + x - EDGE) * e + q - half, Y = (j * CORE + y - EDGE) * e + v - half, face: FaceAbove = own;
        if (X < 0 || Y < 0 || X >= GRID || Y >= GRID) { facePoint(f, (X / GRID) * 2 - 1, (Y / GRID) * 2 - 1, P); const g = faceIn(pieceAt(0, P[0], P[1], P[2])); onFace(g, P[0], P[1], P[2]); X = Math.min(GRID - 1, Math.max(0, Math.round(((ON[0] + 1) / 2) * GRID))); Y = Math.min(GRID - 1, Math.max(0, Math.round(((ON[1] + 1) / 2) * GRID))); face = faceAbove(this.land, g); }
        z += face.h[Y * GRID + X];
      }
      // (Land or sea is what the record says; the height goes with it.)
      z /= e * e; h[k] = u[o + K.SEA] > 0 ? Math.min(z, -2) : Math.max(z, 2); const q = leader(u, o); kind[k] = AS[q]; if (q < K.FRESH) cover[k] = Math.round((127 * (u[o + K.BROAD] + u[o + K.NEEDLE])) / WHOLE) + (u[o + K.NEEDLE] > 0 && u[o + K.NEEDLE] >= u[o + K.BROAD] ? 128 : 0);
    }
    yield; const courses = this.rolls[f]?.(l, f, i, j) ?? new Float32Array(0); yield;
    const S: Square = { l, f, i, j, h, kind, wet: new Uint8Array(N), cover, lines: new Float32Array(0), courses, paper: paperOf(u, h, courses, p.step) };
    if (COUNTRY_ON) { yield; S.calm = calmOf(S, u); }
    // A WORLD FROM AFAR: with the last of level 0 comes the world's small sheet, out of all six by their shares (`round/afar.ts`).
    if (l === 0) this.lows.set(f, { shares: u, h: h.slice() }); if (name === LAST) { yield; for (let g = 0; g < 6; g += 1) if (!this.lows.has(g)) yield* this.ball(nameOf(0, g, 0, 0)); S.small = smallSheet([0, 1, 2, 3, 4, 5].map((g) => this.lows.get(g) as Face)); this.lows.clear(); }
    return S;
  }

  /** What another helper has reckoned already, and what this one has: a square's shares and its land. */
  knows(name: string): boolean { return this.told.has(name) && this.handed.has(name); }
  give(name: string): { shares: Uint8Array; land: Handed } | null { const shares = this.told.get(name), land = this.handed.get(name); return shares === undefined || land === undefined ? null : { shares, land }; }
  take(name: string, shares: Uint8Array, land: Handed): void { this.keep(this.told, name, shares, SHARES); this.keep(this.handed, name, land, WIDES); }
  private keep<N, T>(at: Map<N, T>, name: N, v: T, most: number): T { at.delete(name); at.set(name, v); if (at.size > most) at.delete(at.keys().next().value as N); return v; }
  private lacks(names: Iterable<number>): number[] { const out: number[] = []; for (const n of names) this.holds.add(n); for (const n of names) if (aboveOf(this.land, n) === undefined) out.push(n); return out; }
  private riversIn(name: number): Float64Array { return this.rivers.get(name) ?? this.keep(this.rivers, name, riversOf(this.land, name, 30), 40); }

  /** The pieces of level `l` that have a say round a square, `reach` samples past it: asked often enough to meet every joint. */
  private *here(p: Place, l: number, reach: number): Steps<Map<number, Above>> {
    const found = new Set<number>(), P: Three = [0, 0, 0], each = Math.min(4, (CORE * 4 ** (p.l - l)) / 16), most = CORE + 2 * reach;
    for (let y = 0; y <= most; y = y === most ? most + 1 : Math.min(most, y + each)) for (let x = 0; x <= most; x = x === most ? most + 1 : Math.min(most, x + each)) {
      facePoint(p.f, p.a0 + ((x - reach) / CORE) * p.side, p.b0 + ((y - reach) / CORE) * p.side, P);
      const n = whoAt(l, P[0], P[1], P[2]); for (let k = 0; k < n; k += 1) found.add(WHO.name[k]);
    }
    const lack = this.lacks(found); if (lack.length > 0) yield lack;
    const out = new Map<number, Above>(); for (const n of found) out.set(n, aboveOf(this.land, n) as Above); return out;
  }
  private piece(all: Map<number, Above>, name: number): Above { let p = all.get(name); if (p === undefined) { p = aboveOf(this.land, name); if (p === undefined) throw new Error(`no land for ${name}`); all.set(name, p); } return p; }

  /** THE LAND: what the ladder has there, read over its joints. */
  private *wide(name: string): Steps<Wide> {
    const [l, f, i, j] = name.split('/').map(Number), p = placeOf(l, f, i, j), { side, a0, b0, step } = p, { land } = this, P: Three = [0, 0, 0], n = RAST * RAST, h = new Float32Array(n), up = new Float32Array(n), ground = new Uint8Array(n), water = new Float32Array(n);
    const round: number[] = [], t = ACROSS[l]; for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) if (i + a >= 0 && j + b >= 0 && i + a < t && j + b < t) round.push(pieceOf(l, f, i + a, j + b));
    const all = yield* this.here(p, l, HALO); { const lack = this.lacks(round); if (lack.length > 0) yield lack; }
    for (let y = 0; y < RAST; y += 1) {
      for (let x = 0; x < RAST; x += 1) {
        const k = y * RAST + x; facePoint(f, a0 + ((x - HALO) / CORE) * side, b0 + ((y - HALO) / CORE) * side, P);
        const many = whoAt(l, P[0], P[1], P[2]); let z = 0, top = 0;
        for (let c = 0; c < many; c += 1) { const q = this.piece(all, WHO.name[c]), u = WHO.x[c], v = WHO.y[c], s = WHO.k[c]; z += s * read(q.h, KEEPS, u, v); if (s > top) { top = s; const e = Math.min(159, Math.max(0, Math.round(v))) * KEEPS + Math.min(159, Math.max(0, Math.round(u))); ground[k] = q.ground !== null ? q.ground[e] : q.h[e] <= 0 ? G.SEA : G.SLOPE; up[k] = q.up[e] * q.upTo; water[k] = q.water[e]; } }
        h[k] = z;
      }
      if (y % ROWS === ROWS - 1) yield;
    }
    if (l === 2) yield* this.shore(p, h, ground);
    // COUNTRY's slopes, the warmth and the rain, coarsely.
    const cs = new Float32Array(M * M), ch = new Float32Array(M * M), cw = new Float32Array(M * M), far = Math.max(SIZE[2], side / CORE);
    const land2 = l === 2 ? all : yield* this.here(p, 2, 16 + Math.ceil((far / side) * CORE) + 1);
    const at = (u: number, v: number): number => { facePoint(f, u, v, P); const many = whoAt(2, P[0], P[1], P[2]); let z = 0; for (let c = 0; c < many; c += 1) z += WHO.k[c] * read(this.piece(land2, WHO.name[c]).h, KEEPS, WHO.x[c], WHO.y[c]); return z; };
    for (let y = 0; y < M; y += 1) { for (let x = 0; x < M; x += 1) { const k = y * M + x, a = a0 + ((x * EIGHT - 16) / CORE) * side, b = b0 + ((y * EIGHT - 16) / CORE) * side; cs[k] = Math.hypot(at(a + far, b) - at(a - far, b), at(a, b + far) - at(a, b - far)) / (2 * far * R); facePoint(f, a, b, P); skyAt(land.w, P[0], P[1], P[2]); ch[k] = SKY[0]; cw[k] = SKY[1]; } if (y % 5 === 4) yield; }
    // Its rivers, out of every piece round it, each stretch from the piece its middle lies in.
    const own: number[] = [], lines: number[] = [];
    for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) {
      if (i + a < 0 || j + b < 0 || i + a >= t || j + b >= t) continue;
      const r = this.riversIn(pieceOf(l, f, i + a, j + b)), lo = PIECE - 0.5, hi = PIECE + CORE + 0.5;
      for (let k = 0; k < r.length; k += 8) {
        const mx = (r[k] + r[k + 3]) / 2, my = (r[k + 1] + r[k + 4]) / 2; if (mx < lo || my < lo || mx >= hi || my >= hi) continue;
        const x0 = r[k] - 16 + a * CORE, y0 = r[k + 1] - 16 + b * CORE, x1 = r[k + 3] - 16 + a * CORE, y1 = r[k + 4] - 16 + b * CORE, half = 3 + (0.00105 * Math.sqrt(r[k + 6])) / step;
        if (r[k + 6] >= 4e7 && Math.max(x0, x1) >= -48 && Math.max(y0, y1) >= -48 && Math.min(x0, x1) <= CORE + 48 && Math.min(y0, y1) <= CORE + 48) lines.push(x0, y0, x1, y1, r[k + 6]);
        if (Math.max(x0, x1) < -half || Math.max(y0, y1) < -half || Math.min(x0, x1) > CORE + half || Math.min(y0, y1) > CORE + half) continue;
        facePoint(f, a0 + ((x0 + x1) / 2 / CORE) * side, b0 + ((y0 + y1) / 2 / CORE) * side, P); own.push(x0, y0, x1, y1, channelOf(land, r[k + 6], P[0], P[1], P[2]) / 2, r[k + 6]);
      }
      yield;
    }
    const made: Wide = { h, up, ground, water, cs, ch, cw, lines: Float32Array.from(lines), own: Float32Array.from(own) };
    this.keep(this.handed, name, { h, lines: made.lines }, WIDES); return made;
  }
  /** ALONG A COAST COUNTRY asks DISTRICT whether a sample is land or sea (four places in it), or low land seen from afar goes under when one comes near. */
  private *shore(p: Place, h: Float32Array, ground: Uint8Array): Steps<void> {
    const { f, side, a0, b0 } = p, was = h.slice(), P: Three = [0, 0, 0], shores: number[] = [], at = (x: number, y: number, n: number): void => { facePoint(f, a0 + ((x - HALO + (n & 1) * 0.5 - 0.25) / CORE) * side, b0 + ((y - HALO + (n >> 1) * 0.5 - 0.25) / CORE) * side, P); };
    for (let y = 0; y < RAST; y += 1) for (let x = 0; x < RAST; x += 1) {
      const k = y * RAST + x; if (was[k] < -150 || was[k] > 90) continue; const sea = was[k] <= 0; let shore = false;
      for (let b = -2; b <= 2 && !shore; b += 1) for (let a = -2; a <= 2 && !shore; a += 1) { const u = x + a, v = y + b; if (u >= 0 && v >= 0 && u < RAST && v < RAST && was[v * RAST + u] <= 0 !== sea) shore = true; }
      if (shore) shores.push(k);
    }
    const need = new Set<number>(); for (const k of shores) for (let n = 0; n < 4; n += 1) { at(k % RAST, Math.floor(k / RAST), n); whoAt(3, P[0], P[1], P[2]); need.add(WHO.name[0]); }
    const lack = this.lacks(need); if (lack.length > 0) yield lack;
    const all = new Map<number, Above>();
    for (const k of shores) {
      let land = 0; for (let n = 0; n < 4; n += 1) { at(k % RAST, Math.floor(k / RAST), n); whoAt(3, P[0], P[1], P[2]); const g = this.piece(all, WHO.name[0]).ground as Uint8Array; if (g[Math.min(159, Math.round(WHO.y[0])) * KEEPS + Math.min(159, Math.round(WHO.x[0]))] !== G.SEA) land += 1; }
      if (land >= 3 || (land === 2 && was[k] > 0)) { h[k] = Math.max(h[k], 1); ground[k] = G.SLOPE; } else { h[k] = Math.min(h[k], -1); ground[k] = G.SEA; }
    }
    yield;
  }
  /** What a forefather hands down, reckoned if nobody has yet. */
  private *landOf(name: string): Steps<Handed> { const had = this.handed.get(name); if (had !== undefined) return this.keep(this.handed, name, had, WIDES); const w = yield* this.wide(name); return { h: w.h, lines: w.lines }; }

  /** A river's cut, told once, by the level that digs it: how wide, and how much bare rock stands beside it. (x, y): a place of the square, in its samples. */
  private *cutAt(p: Place, x: number, y: number, water: number): Steps<[wide: number, bare: number]> {
    const m = Math.min(p.l, digsAt(water, sizeOf)), t = 4 ** (p.l - m), I = Math.floor(p.i / t), J = Math.floor(p.j / t), name = nameOf(m, p.f, I, J), h = (this.handed.get(name) ?? (yield* this.landOf(name))).h, within = (v: number): number => Math.min(RAST - 3, Math.max(2, v));
    const X = within(Math.round((p.i * CORE + x) / t - I * CORE) + HALO), Y = within(Math.round((p.j * CORE + y) / t - J * CORE) + HALO), k = Y * RAST + X, c = cutOf(m, Math.hypot(h[k + 1] - h[k - 1], h[k + RAST] - h[k - RAST]) / (2 * sizeOf(m))); return [c.wide, c.bare];
  }
  /** Everything a level knows of its own land, on the shares' raster. */
  private *causes(p: Place, big: Wide): Steps<Known> {
    const { l, f, i, j, side, a0, b0, step } = p, { land } = this, P: Three = [0, 0, 0], T: Three = [0, 0, 0], n2 = WIDE * WIDE;
    const soft = (A: Float32Array, x: number, y: number): number => { const u = (x + 16) / 8, v = (y + 16) / 8, c = Math.min(M - 2, Math.max(0, Math.floor(u))), r = Math.min(M - 2, Math.max(0, Math.floor(v))), s = u - c, t = v - r, k = r * M + c; return (A[k] * (1 - s) + A[k + 1] * s) * (1 - t) + (A[k + M] * (1 - s) + A[k + M + 1] * s) * t; };
    const o: Causes = { l, step, h: big.h, up: big.up, heat: new Float32Array(n2), cut: new Uint8Array(n2), gorge: new Float32Array(n2), flat: new Float32Array(n2).fill(9), soil: new Float32Array(n2), pole: [0, 1], soft: 0 }, water = new Uint8Array(n2), rain = new Float32Array(n2), sl = new Float32Array(n2), n = new Float32Array(n2);
    // The flat a river has worn beside itself, told by the lines: the great ones' from VALE, the lesser from PARISH.
    for (const [from, least, most] of [[4, 6e8, 1e13], [5, 4e7, 6e8]]) {
      const a = Math.min(l, from); if (a < 3 || (from === 5 && l < 5)) continue;
      const t = 4 ** (l - a), I = Math.floor(i / t), J = Math.floor(j / t), LL = a === l ? big.lines : (yield* this.landOf(nameOf(a, f, I, J))).lines, ox = (i - I * t) * CORE, oy = (j - J * t) * CORE;
      for (let c = 0; c < LL.length; c += 5) {
        const q = LL[c + 4]; if (q < least || q >= most) continue;
        const half = (0.0165 * Math.sqrt(q)) / step, r = half * 1.5 + 1, x0 = LL[c] * t - ox, y0 = LL[c + 1] * t - oy, dx = LL[c + 2] * t - ox - x0, dy = LL[c + 3] * t - oy - y0, m = Math.max(1e-6, dx * dx + dy * dy);
        const xa = Math.max(0, Math.ceil(Math.min(x0, x0 + dx) - r) + REACH), xb = Math.min(WIDE - 1, Math.floor(Math.max(x0, x0 + dx) + r) + REACH), ya = Math.max(0, Math.ceil(Math.min(y0, y0 + dy) - r) + REACH), yb = Math.min(WIDE - 1, Math.floor(Math.max(y0, y0 + dy) + r) + REACH);
        for (let y = ya; y <= yb; y += 1) for (let x = xa; x <= xb; x += 1) { const u = x - REACH - x0, v = y - REACH - y0, e = Math.min(1, Math.max(0, (u * dx + v * dy) / m)), d = Math.hypot(u - e * dx, v - e * dy) / half, k = y * WIDE + x; if (d < o.flat[k]) o.flat[k] = d; }
      }
      yield;
    }
    // Which samples a river cuts.
    const B = big.lines;
    for (let c = 0; c < B.length; c += 5) { const m = Math.max(1, Math.ceil(Math.hypot(B[c + 2] - B[c], B[c + 3] - B[c + 1]) * 2)), cut = B[c + 4] >= WATERS[2] ? 2 : B[c + 4] >= WATERS[1] ? 1 : 0; if (cut > 0) for (let t = 0; t <= m; t += 1) { const x = Math.round(B[c] + ((B[c + 2] - B[c]) * t) / m) + REACH, y = Math.round(B[c + 1] + ((B[c + 3] - B[c + 1]) * t) / m) + REACH; if (x >= 0 && y >= 0 && x < WIDE && y < WIDE) o.cut[y * WIDE + x] = Math.max(o.cut[y * WIDE + x], cut); } }
    // THE CUTS its rivers lie in, while a sample is wider than they are.
    if (l < 5) for (let c = 0; c < B.length; c += 5) {
      const [wide, bare] = yield* this.cutAt(p, (B[c] + B[c + 2]) / 2, (B[c + 1] + B[c + 3]) / 2, B[c + 4]); if (wide >= step) continue;
      const len = Math.hypot(B[c + 2] - B[c], B[c + 3] - B[c + 1]), m = Math.max(1, Math.ceil(len * 3));
      for (let t = 0; t < m; t += 1) { const x = Math.round(B[c] + ((B[c + 2] - B[c]) * (t + 0.5)) / m) + REACH, y = Math.round(B[c + 1] + ((B[c + 3] - B[c + 1]) * (t + 0.5)) / m) + REACH; if (x >= 0 && y >= 0 && x < WIDE && y < WIDE) o.gorge[y * WIDE + x] = Math.min(1, o.gorge[y * WIDE + x] + (len / m) * Math.min(1, (2 * BESIDE) / step) * bare); }
    }
    yield;
    // PATCHES OF SOIL and old burns, every size told once: by the first level that can hold it.
    const holds = (km: number, s: number): number => smooth(3, 7, (km * 1000) / s), WAVES = WAVES_KM.map((km, q) => ({ f: R / (km * 1000), amp: 0.3 * 0.8 ** q, there: holds(km, step), fresh: holds(km, step) - (l > 2 ? holds(km, step * 4) : 0), o: q }));
    o.soft = 0.035 + 0.55 * Math.sqrt(WAVES.reduce((a, v) => a + (v.amp * (1 - v.there)) ** 2, 0));
    for (let y = 0; y < WIDE; y += 1) {
      for (let x = 0; x < WIDE; x += 1) {
        const k = y * WIDE + x, X = x - REACH, Y = y - REACH, c = (Y + HALO) * RAST + X + HALO, h = big.h[c], g = big.ground[c]; facePoint(f, a0 + (X / CORE) * side, b0 + (Y / CORE) * side, P);
        if (g === G.LAKE) water[k] = K.FRESH; else if (h <= 0 && (l < 3 || g === G.SEA)) water[k] = K.SEA;
        o.heat[k] = soft(big.ch, X, Y) - (6.5 * Math.max(0, h)) / 1000; rain[k] = soft(big.cw, X, Y); sl[k] = soft(big.cs, X, Y);
        for (const v of WAVES) { if (v.there <= 0 || (l > 2 && v.fresh <= 0)) continue; const z = v.amp * snoise(land.w.hillNoise, P[0] * v.f + 3.7 * v.o, P[1] * v.f - 1.9 * v.o, P[2] * v.f + 0.6 * v.o); n[k] += v.there * z; o.soil[k] += v.fresh * z; }
      }
      if (y % ROWS === ROWS - 1) yield;
    }
    const high = (u: number, v: number): number => facePoint(f, a0 + (u / CORE) * side, b0 + (v / CORE) * side, T)[1], way = (x: number, y: number): [number, number] => { const u = high(x + 1, y) - high(x - 1, y), v = high(x, y + 1) - high(x, y - 1), m = Math.hypot(u, v) || 1, s = high(x, y) >= 0 ? 1 : -1; return [(s * u) / m, (s * v) / m]; }, a = way(0, 0), b = way(CORE, 0), c = way(0, CORE);
    o.pole = [a[0], a[1], (b[0] - a[0]) / CORE, (b[1] - a[1]) / CORE, (c[0] - a[0]) / CORE, (c[1] - a[1]) / CORE];
    return { o, water, rain, sl, n };
  }
  /** The first level that sees its own land says how much there is of each kind: who lives there by the climate, how much of it is wood, and what it can't see itself by the measured sums. */
  private *firstParts(p: Place, { o, rain, sl, n }: Known, LL: Float32Array): Steps<Float32Array> {
    const { l, f, a0, b0, side, step } = p, { w } = this.land, out = new Float32Array(WIDE * WIDE * Q), P: Three = [0, 0, 0], plain = new Float32Array(WIDE * WIDE), { h } = o;
    // (How much of a sample is a great river's flat: its length there, times how wide its flat is.)
    for (let c = 0; c < LL.length; c += 5) { const len = Math.hypot(LL[c + 2] - LL[c], LL[c + 3] - LL[c + 1]), much = (len * 2 * 0.0165 * Math.sqrt(LL[c + 4])) / step, x = Math.round((LL[c] + LL[c + 2]) / 2) + REACH, y = Math.round((LL[c + 1] + LL[c + 3]) / 2) + REACH; if (x >= 0 && y >= 0 && x < WIDE && y < WIDE) plain[y * WIDE + x] += much; }
    for (let y = 0; y < WIDE; y += 1) {
      for (let x = 0; x < WIDE; x += 1) {
        const k = y * WIDE + x, q = k * Q, c = (y - REACH + HALO) * RAST + x - REACH + HALO, g = Math.hypot(h[c + 1] - h[c - 1], h[c + RAST] - h[c - RAST]) / (2 * step), heat = o.heat[k]; facePoint(f, a0 + ((x - REACH) / CORE) * side, b0 + ((y - REACH) / CORE) * side, P);
        const low = { stream: 1, lake: 0, sea: 0, up: (o.up[c] / 6100) * 8, run: () => 1, fp: Math.max(side / CORE, 2.4e-4) }, lived = lives(w, P[0], P[1], P[2], heat, rain[k], ((sl[k] * 0.2454) / 0.19583) * (w.eight ? 3 : 1), low), grassy = lived === 'GRASS' || lived === 'SAVANNA', who = grassy ? 'GRASS' : (HERE[lived] ?? 'GRASS'), hollow = 1 - smooth(1, 26, o.up[c]);
        const white = whiteWithin(-9 + 5 * n[k] - heat, g, step), rock = steepWithin(l, g, o.cut[k]) * (1 - 0.7 * white), bare = soilWithin(l, g, o.cut[k]) * (1 - white); let left = 1; out[q + K.SNOW] = white * (1 - 0.3 * rock); left -= out[q + K.SNOW]; out[q + K.ROCK] = left * rock; left -= out[q + K.ROCK]; out[q + K.SOIL] = left * bare; left -= out[q + K.SOIL]; if (rubbleSum() > 0) { out[q + K.SCREE] = Math.min(left, rubbleSum() * out[q + K.ROCK]); left -= out[q + K.SCREE]; } /* (LIT ROCK) */
        if (grassy) { const straw = left * strawOf(rain[k], heat); out[q + K.STRAW] += straw; left -= straw; }
        if (who in FOR) { out[q + FOR[who]] += left; continue; }
        const river = Math.min(0.9, plain[k]), flats = Math.max(river, o.flat[k] < 1 ? 1 - smooth(0.55, 1.05, o.flat[k]) : 0), marsh = left * 0.03 * river; out[q + K.MARSH] += marsh; left -= marsh;
        const s = (who === 'GRASS' ? -0.17 : 0.11) + 0.5 * smooth(0.05, 0.4, g) + 0.12 * hollow * (1 - smooth(0.02, 0.1, g)) + n[k], hangs = hangsWithin(l, g, o.cut[k]), wood = left * Math.max(smooth(-o.soft, o.soft, s) * (1 - flats), hangs), /* (what is too steep to graze is wood in a grass climate as well) */ needle = who === 'NEEDLE' ? 1 : who === 'BROAD' ? 0 : 1 - smooth(6, 8, heat); out[q + K.NEEDLE] += wood * needle; out[q + K.BROAD] += wood * (1 - needle); out[q + K.MEADOW] += left - wood;
      }
      if (y % ROWS === ROWS - 1) yield;
    }
    return out;
  }
  /** At level 2 the parts are its own sums; where a river's cut runs, its bare walls lead. */
  private alongRivers({ o }: Known, leads: Float32Array): Float32Array { for (let k = 0; k < o.gorge.length; k += 1) if (o.gorge[k] > 0) for (const [q, b] of [[K.ROCK, 1], [K.SOIL, SOIL_BESIDE]]) leads[k * Q + q] = Math.round(512 * Math.log(Math.exp(leads[k * Q + q]) + b * o.gorge[k])) / 512; return leads; }

  /** A square's shares, its forefathers' first. */
  *shares(name: string): Steps<Uint8Array> {
    const had = this.told.get(name); if (had !== undefined) return this.keep(this.told, name, had, SHARES);
    const [l, f, i, j] = name.split('/').map(Number); if (l < 2) return this.top === null ? yield* this.ballShares(name) : this.keep(this.told, name, this.top(f, i, j), SHARES);
    const up = yield* this.shares(nameOf(l - 1, f, i >> 2, j >> 2)), p = placeOf(l, f, i, j), big = yield* this.wide(name), c = yield* this.causes(p, big); return yield* this.dealt(name, p, up, big, c);
  }
  private *dealt(name: string, p: Place, up: Uint8Array, big: Wide, c: Known): Steps<Uint8Array> {
    const x = (p.i & 3) * 32, y = (p.j & 3) * 32, told = toldNothing(); let out: Uint8Array;
    if (p.l === 2) { const parts = yield* this.firstParts(p, c, big.lines), leads = this.alongRivers(c, leadsOfParts(overlapped(parts, c.water))); yield; out = deal(up, x, y, leads, c.water, told, ALL_OUTRIGHT); }
    else { const leads = leadsOf(c.o, mixed(up, x, y)); yield; const walls = wallsOf(c.o, living(up, x, y)); yield; out = deal(up, x, y, leads, c.water, told, undefined, walls); }
    yield; return this.keep(this.told, name, out, SHARES);
  }
  /** THE SQUARE, levels 2 to 8 (and 0 and 1 where they are told from above): everything the drawer takes. */
  *square(name: string): Steps<Square> {
    const [l, f, i, j] = name.split('/').map(Number); if (l === NEAREST) return yield* this.nearest(name); if (l < 2) return yield* this.ball(name);
    const up = yield* this.shares(nameOf(l - 1, f, i >> 2, j >> 2)), p = placeOf(l, f, i, j), big = yield* this.wide(name), c = yield* this.causes(p, big), u = this.told.get(name) ?? (yield* this.dealt(name, p, up, big, c));
    const h = new Float32Array(N), kind = new Uint8Array(N), wet = new Uint8Array(N), cover = new Uint8Array(N), T: Three = [0, 0, 0], { pole } = c.o, S: Square = { l, f, i, j, h, kind, wet, cover, lines: big.own }, H = big.h, two = 2 * p.step;
    for (let y = 0; y < SIDE; y += 1) {
      for (let x = 0; x < SIDE; x += 1) {
        const k = y * SIDE + x, o = k * MANY, a = (y - EDGE + HALO) * RAST + x - EDGE + HALO, q = leader(u, o); h[k] = H[a]; kind[k] = AS[q]; if (q >= K.FRESH) continue;
        const wood = u[o + K.BROAD] + u[o + K.NEEDLE]; if ((q === K.BROAD || q === K.NEEDLE) && u[o + K.STRAW] > u[o + K.MEADOW]) kind[k] = AS[K.STRAW]; cover[k] = Math.round((127 * wood) / WHOLE) + (wood > 0 && u[o + K.NEEDLE] >= u[o + K.BROAD] ? 128 : 0);
        const X = x - EDGE, Y = y - EDGE, gx = (H[a + 1] - H[a - 1]) / two, gy = (H[a + RAST] - H[a - RAST]) / two, faces = gx * (pole[0] + pole[2] * X + pole[4] * Y) + gy * (pole[1] + pole[3] * X + pole[5] * Y), fl = big.ground[a];
        wet[k] = Math.round(255 * wetnessOf(l, big.water[a], Math.sqrt(gx * gx + gy * gy), faces, Math.min(1, Math.abs(facePoint(f, -1 + ((i + X / CORE) * 2) / 4 ** l, -1 + ((j + Y / CORE) * 2) / 4 ** l, T)[1]) * 2.2), fl === G.FLOOR || fl === G.BED, big.up[a], c.rain[(Y + REACH) * WIDE + X + REACH]));
      }
      if (y % (2 * ROWS) === 2 * ROWS - 1) yield;
    }
    const A = big.own;
    if (l < 5) { const cuts = new Float32Array(A.length / 6); for (let k = 0; k < cuts.length; k += 1) { const x = (A[k * 6] + A[k * 6 + 2]) / 2, y = (A[k * 6 + 1] + A[k * 6 + 3]) / 2; if (x < -16 || y < -16 || x > 144 || y > 144) continue; const [wide] = yield* this.cutAt(p, x, y, A[k * 6 + 5]); cuts[k] = wide < p.step ? wide / 2 : 0; } S.cuts = cuts; }
    if (l < 4 || COUNTRY_ON) { S.courses = coursesOf(A); yield; S.paper = paperOf(u, h, S.courses, p.step); if (COUNTRY_ON) { yield; S.calm = calmOf(S, u, LAW.lit ? this.hard(f, i, j, l, h, p.step) : null); } }
    return S;
  }

  /** LIT ROCK: which samples lie in a hard bed of the rock, by METRE's own pile (`round/rock-words.ts`; the bench asks the same in `Temp/lit-rock/beds.cjs`). */
  private beds: Beds | null = null;
  private hard(f: number, i: number, j: number, l: number, h: Float32Array, step: number): Uint8Array {
    const { w } = this.land, side = 2 / 4 ** l, P: Three = [0, 0, 0], way = (k: number): Three => facePoint(f, -1 + (i + ((k % SIDE) - EDGE) / CORE) * side, -1 + (j + (((k / SIDE) | 0) - EDGE) / CORE) * side, P);
    return hardIn((this.beds ??= bedsOf(hash32, snoise, w)), h, step, way, (q, high) => pileAt(w, q[0], q[1], q[2], high));
  }

  /** The square of a level a place (a unit way) lies in, and where in it: 0 to 1 each way. */
  private under(l: number, x: number, y: number, z: number): { name: string; u: number; v: number } {
    const P: Three = [x, y, z]; let f = 0, top = -1; for (let m = 0; m < 6; m += 1) { const d = dot(P, FACES[m]); if (d > top) { top = d; f = m; } }
    const F = FACES[f], t = 4 ** l, a = (((x * F[3] + y * F[4] + z * F[5]) / top + 1) / 2) * t, b = (((x * F[6] + y * F[7] + z * F[8]) / top + 1) / 2) * t, i = Math.floor(a), j = Math.floor(b); return { name: nameOf(l, f, i, j), u: a - i, v: b - j };
  }
  /** How much of a place is wood by level 7, evenly between its samples; over 1 where it is needle wood. */
  private woodAt(x: number, y: number, z: number): number {
    const { name, u: s0, v: t0 } = this.under(7, x, y, z), u = this.woods.get(name); if (u === undefined) throw new Error(`nobody told the wood of ${name}`);
    const X = s0 * CORE + EDGE, Y = t0 * CORE + EDGE, c = X | 0, r = Y | 0, s = X - c, q = Y - r, k = r * SIDE + c; let broad = 0, needle = 0;
    for (let n = 0; n < 4; n += 1) { const o = (k + (n & 1) + (n >> 1) * SIDE) * MANY, w = ((n & 1) === 1 ? s : 1 - s) * (n > 1 ? q : 1 - q); broad += u[o + K.BROAD] * w; needle += u[o + K.NEEDLE] * w; }
    const all = Math.min(1, (broad + needle) / WHOLE); return all > 0.001 && needle > broad ? 1 + all : all;
  }
  /** METRE by the record. What its own pieces say is where; how much, level 7 has said. */
  private *nearest(name: string): Steps<Square> {
    const [l, f, i, j] = name.split('/').map(Number), up = yield* this.shares(nameOf(7, f, i >> 2, j >> 2)), p = placeOf(l, f, i, j), { a0, b0, side, step } = p, P: Three = [0, 0, 0], own = pieceOf(l, f, i, j), found = new Set<number>([own]);
    for (let y = 0; y <= SIDE - 1; y += 3) for (let x = 0; x <= SIDE - 1; x += 3) { facePoint(f, a0 + ((x - EDGE) / CORE) * side, b0 + ((y - EDGE) / CORE) * side, P); const n = whoAt(l, P[0], P[1], P[2]); for (let c = 0; c < n; c += 1) found.add(WHO.name[c]); }
    // (Its trees ask how much of their ground is wood: that is told first.)
    const lack = [...found].filter((n) => !this.metres.has(n)); for (const n of found) this.holds.add(n);
    for (const n of lack) { const o = whereIs(n); for (let b = 0; b < 5; b += 1) for (let a = 0; a < 5; a += 1) { facePoint(o.f, o.a0 + (-TREES_ROUND + (a / 4) * (1 + 2 * TREES_ROUND)) * o.side, o.b0 + (-TREES_ROUND + (b / 4) * (1 + 2 * TREES_ROUND)) * o.side, P); const at = this.under(7, P[0], P[1], P[2]).name; if (!this.woods.has(at)) this.keep(this.woods, at, yield* this.shares(at), 24); } }
    if (lack.some((n) => !this.metres.has(n))) yield lack.filter((n) => !this.metres.has(n));
    const all = new Map<number, Metre>(); for (const n of found) { const m = this.metres.get(n); if (m === undefined) throw new Error(`no METRE piece ${n}`); all.set(n, m); }
    const lay = Object.fromEntries(LAYERS.map((w) => [w, new Float32Array(N)])) as Pick<Layers, (typeof LAYERS)[number]>, ground = new Uint8Array(N), moist = new Float32Array(N);
    for (let y = 0; y < SIDE; y += 1) {
      for (let x = 0; x < SIDE; x += 1) {
        const k = y * SIDE + x; facePoint(f, a0 + ((x - EDGE) / CORE) * side, b0 + ((y - EDGE) / CORE) * side, P); const many = whoAt(l, P[0], P[1], P[2]); let top = 0;
        for (let c = 0; c < many; c += 1) {
          const u = WHO.x[c], v = WHO.y[c], s = WHO.k[c], m = all.get(WHO.name[c]) as Metre, uu = Math.min(u, 158.99), vv = Math.min(v, 158.99), rd = (g: Float32Array | Uint16Array | Uint8Array): number => between(g as Float32Array, 160, uu, vv) * s;
          lay.top[k] += rd(m.h); lay.soil[k] += rd(m.soil) / 1000; lay.sand[k] += rd(m.sand) / 1000; lay.gravel[k] += rd(m.gravel) / 1000; lay.sun[k] += rd(m.sun) / 255; lay.wet[k] += rd(m.wet) / 255;
          if (s > top) { top = s; const e = Math.min(159, Math.round(v)) * 160 + Math.min(159, Math.round(u)); ground[k] = m.lies[e] & 127; moist[k] = m.wet[e] / 255; lay.worn[k] = (m.lies[e] & 128) !== 0 || m.gravel[e] > 1100 ? 1 : 0; }
        }
      }
      if (y % ROWS === ROWS - 1) yield;
    }
    // WHERE by its own piece: rock where the soil is thin, wood under the crowns; and dealt level 7's shares.
    const m = all.get(own) as Metre, T = m.trees, crowns = new Uint8Array(KEEPS * KEEPS), fray = new Float32Array(WIDE * WIDE), { hillNoise } = this.land.w;
    for (let t = 0; t < T.length; t += 10) { if (T[t + 7] > 0) continue; const r = (T[t + 4] * 0.5) / step + 0.3; for (let y = Math.max(0, Math.ceil(T[t + 1] - r)); y <= Math.min(KEEPS - 1, T[t + 1] + r); y += 1) for (let x = Math.max(0, Math.ceil(T[t] - r)); x <= Math.min(KEEPS - 1, T[t] + r); x += 1) if (Math.hypot(x - T[t], y - T[t + 1]) <= r) crowns[y * KEEPS + x] = 1; }
    for (let y = 0; y < WIDE; y += 1) for (let x = 0; x < WIDE; x += 1) { facePoint(f, a0 + ((x - REACH) / CORE) * side, b0 + ((y - REACH) / CORE) * side, P); fray[y * WIDE + x] = 0.7 * snoise(hillNoise, (P[0] * R) / 21, (P[1] * R) / 21, (P[2] * R) / 21) + 0.4 * snoise(hillNoise, (P[0] * R) / 8 + 5, (P[1] * R) / 8, (P[2] * R) / 8); }
    yield;
    const { leads, water } = leadsOfMetre(m, crowns, fray), u = deal(up, (i & 3) * 32, (j & 3) * 32, leads, water, toldNothing(), new Uint8Array(MANY)); yield;
    const kind = new Uint8Array(N), wet = new Uint8Array(N), cover = new Uint8Array(N);
    for (let k = 0; k < N; k += 1) {
      const o = k * MANY; wet[k] = Math.round(255 * Math.min(1, moist[k])); kind[k] = LAND[LIES[ground[k]] ?? 'SOIL']; if (u[o + K.FRESH] > 0 || u[o + K.SEA] > 0) continue;
      const q = leader(u, o), wood = u[o + K.BROAD] + u[o + K.NEEDLE]; cover[k] = Math.round((127 * wood) / WHOLE) + (wood > 0 && u[o + K.NEEDLE] >= u[o + K.BROAD] ? 128 : 0); if (serves(ground[k], q)) continue;
      kind[k] = AS[q]; LAYER.soil = lay.soil[k]; LAYER.sand = lay.sand[k]; LAYER.gravel = lay.gravel[k]; LAYER.wet = lay.wet[k]; layersFor(q); lay.soil[k] = LAYER.soil; lay.sand[k] = LAYER.sand; lay.gravel[k] = LAYER.gravel; lay.wet[k] = LAYER.wet; wet[k] = Math.round(255 * Math.min(1, LAYER.wet));
    }
    const lines: number[] = [], A = m.lines, mt = metric(a0 + side / 2, b0 + side / 2), layers: Layers = { ...lay, knots: Float64Array.from(A), along: mt.along, skew: mt.skew, over: mt.over, x0: PIECE, y0: PIECE, per: 1 }, h = new Float32Array(N), cut = new Float32Array(N), over = new Float32Array(N);
    for (let c = 0; c < A.length; c += 12) { const n = A[c + 8]; if (n < 0) continue; const x0 = A[c] - 16, y0 = A[c + 1] - 16, x1 = A[n * 12] - 16, y1 = A[n * 12 + 1] - 16, half = A[c + 3] / step + 3; if (Math.max(x0, x1) < -half || Math.max(y0, y1) < -half || Math.min(x0, x1) > CORE + half || Math.min(y0, y1) > CORE + half) continue; lines.push(x0, y0, x1, y1, A[c + 3], A[c + 7]); }
    dig(layers, SIDE, EDGE, h, cut, over); const { w } = this.land, is = kindOf(w);
    // (THINGS ANYWHERE: METRE's own great stones and trees go along; without them its ground stays bare.)
    const S: Square = { l, f, i, j, h, kind, wet, cover, lines: Float32Array.from(lines), layers, cut, up: over, stands: { stones: Float64Array.from(m.stones), trees: Float64Array.from(T), life: is.life, dry: is.name === 'dry' ? 1 : 0, seed: w.seed } };
    if (COUNTRY_ON) { yield; S.courses = coursesOf(S.lines); S.paper = paperOf(u, h, S.courses, step); yield; S.calm = calmOf(S, u, LAW.lit ? this.hard(f, i, j, l, h, step) : null); }
    return S;
  }
}
