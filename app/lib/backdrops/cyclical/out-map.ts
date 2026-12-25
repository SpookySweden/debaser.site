import type { EngineEnv } from '../engine';
import { DWARFS, dwarfsOf } from './dwarfs';
import { standOf } from './block-life';
import type { OmegaState } from './dive';
import { evenly, planeIn, seatsAt, sitsAt, upToAt, SEATS, type Seated } from './out-seats';
import { againAt, dotAt, dustAt, inkAt, OUT, type Chart } from './out-view';
import { H, W } from './rails';
import { holesWhole, inkOf } from './sim';
import { fitBox } from './survey';
import { JOINS, type Dots, type Stars } from './web-cast';
import { eyeOf, type Stand, type V3 } from './web-eye';
import { nearest } from './web-cloth';
import { fallingAt } from './web-paint';
import { ease } from './web-ripples';

/**
 * ONE MORE ROLL OUT, the map's own part of the picture: its galaxies, each by itself, in the place, colour and light the map gives it; and what else the chart shows (its dust, its holes, what lies about them),
 * as the chart itself last drew it, lying in the map's plane. Laid over one another at the chart's own place they ARE the chart, cell for cell.
 */
/** Where the chart stands (`survey.ts` has it so): from its camera and the box it is fitted into. */
export function chartOf(state: OmegaState, env: EngineEnv): Chart {
  const { x0, y0, bw, bh } = fitBox(env.w, env.h, env.solids);
  const { cam } = state.cosmos.root;
  const per = Math.max(bw / W, bh / H);
  return { x: cam.x + (env.w / 2 - x0 - bw / 2) / per, y: cam.y + (env.h / 2 - y0 - bh / 2) / per, per };
}

export type Sheet = {
  w: number;
  h: number;
  /** The chart as it was last drawn, and the same without its galaxies. */
  chart: Uint32Array;
  bare: Uint32Array;
  /** Where a hole's own ring, its bending and its bubbles are drawn: that is the map's hand, not matter, and never goes over into the web. */
  ringed: Uint8Array;
  /** The cells its dust is in, and how many. */
  cells: Int32Array;
  grains: number;
  /** The chart is drawn and not yet taken apart; and where each galaxy stood then (NaN: gone). */
  drawn: boolean;
  /** It has never been taken apart since one left the map. */
  never: boolean;
  stood: Float32Array;
  /** Each galaxy's ink, and whether the chart shows it (something of a hole's may lie over it: then it comes as that goes). */
  ink: Uint32Array;
  shows: Uint8Array;
  /** How much of a crowd each stands in (0 to 1), and near the map's own edge less: by it goes how much of its light it keeps from far (`crowdAt`). */
  crowd: Float32Array;
  /** How much of the shape there is where each stands (`fallingAt`), about which middle: they end where the web ends. */
  fall: Float32Array;
  about: string;
  /** How far before or behind the map's plane each stands (`standOf` in `block-life.ts`), and of which cycle. */
  deep: Float32Array;
  of: string;
  /** Pictures since it was drawn, and which of the inks are next. */
  age: number;
  part: number;
  dots: Dots;
  dust: Dots;
};
const noDots = (): Dots => ({ at: new Float32Array(0), ink: new Uint32Array(0), who: new Int32Array(0), own: new Float32Array(0), count: 0, worth: 1 });
/** Room for so many. */
function roomIn(dots: Dots, most: number): void {
  if (dots.ink.length < most) Object.assign(dots, { at: new Float32Array(most * 4), ink: new Uint32Array(most), who: new Int32Array(most), own: new Float32Array(most) });
}
/** For `n` galaxies, each once in its place and as often again beside it as may be seen. */
export const roomFor = ({ dots }: Sheet, n: number): void => roomIn(dots, n * 3);
export const newSheet = (): Sheet => ({ w: 0, h: 0, chart: new Uint32Array(0), bare: new Uint32Array(0), ringed: new Uint8Array(0), cells: new Int32Array(0), grains: 0, drawn: false, never: true, stood: new Float32Array(0), ink: new Uint32Array(0), shows: new Uint8Array(0), crowd: new Float32Array(0), fall: new Float32Array(0), about: '', deep: new Float32Array(0), of: '', age: Infinity, part: 0, dots: noDots(), dust: noDots() });

/** Every place of the window where the map's galaxy at (x, y) stands on the chart. */
function onChart(chart: Chart, x: number, y: number, w: number, h: number, each: (cell: number) => void): void {
  const px = w / 2 + (x - chart.x) * chart.per;
  const py = h / 2 + (y - chart.y) * chart.per;
  const [wide, high] = [W * chart.per, H * chart.per];
  for (let v = py - high * Math.floor(py / high); v < h; v += high) for (let u = px - wide * Math.floor(px / wide); u < w; u += wide) each(Math.floor(v) * w + Math.floor(u));
}

/** Every cell that anything drawn about a hole of the map reaches. */
function ringsOf({ ringed, w, h }: Sheet, state: OmegaState, chart: Chart, env: EngineEnv): void {
  ringed.fill(0);
  const [wide, high] = [W * chart.per, H * chart.per];
  for (const { x, y, reach } of holesWhole(state.cosmos, env)) {
    for (let cy = y - high * Math.ceil((y + reach) / high); cy < h + reach; cy += high) for (let cx = x - wide * Math.ceil((x + reach) / wide); cx < w + reach; cx += wide) {
      for (let v = Math.max(0, Math.ceil(cy - reach)); v < h && v <= cy + reach; v += 1) {
        const half = Math.sqrt(Math.max(0, reach * reach - (v - cy) * (v - cy)));
        const from = Math.max(0, Math.ceil(cx - half));
        const to = Math.min(w, Math.floor(cx + half) + 1);
        if (to > from) ringed.fill(1, v * w + from, v * w + to);
      }
    }
  }
}
/** The chart drawn afresh (`draw`), and taken apart: its galaxies, and all the rest. In two halves, for two pictures (`drawnFor`, `cutApart`): together they cost twice what any other does. */
export function takeApart(sheet: Sheet, state: OmegaState, chart: Chart, w: number, h: number, env: EngineEnv, draw: (into: Uint32Array) => void): void {
  drawnFor(sheet, state, chart, w, h, draw);
  cutApart(sheet, state, chart, env);
}
/** Which galaxy is seen in each cell of the chart that was drawn: the last one drawn into it, or none (-1). */
let last = new Int32Array(0);
/** The first half: the chart, and, of the same moment, which galaxy is where in it and in what ink. */
export function drawnFor(sheet: Sheet, state: OmegaState, chart: Chart, w: number, h: number, draw: (into: Uint32Array) => void): void {
  if (sheet.chart.length !== w * h) Object.assign(sheet, { chart: new Uint32Array(w * h), bare: new Uint32Array(w * h), ringed: new Uint8Array(w * h), cells: new Int32Array(w * h), grains: 0 });
  Object.assign(sheet, { w, h, drawn: true });
  draw(sheet.chart);
  const { cycle, rails } = state.cosmos;
  const n = cycle.matter.n;
  if (sheet.ink.length !== n) Object.assign(sheet, { ink: new Uint32Array(n), shows: new Uint8Array(n), crowd: new Float32Array(0), stood: new Float32Array(n * 2) });
  const dwarfs = DWARFS.on ? dwarfsOf(cycle) : null;
  if (last.length !== w * h) last = new Int32Array(w * h);
  last.fill(-1);
  const { ink, stood } = sheet;
  for (let i = 0; i < n; i += 1) {
    if (rails.matterIn[i] === 1) {
      stood[i * 2] = NaN;
      continue;
    }
    stood[i * 2] = rails.matterX[i];
    stood[i * 2 + 1] = rails.matterY[i];
    ink[i] = inkOf(state.cosmos, i, null, 0, dwarfs);
    onChart(chart, stood[i * 2], stood[i * 2 + 1], w, h, (cell) => {
      last[cell] = i;
    });
  }
}
/** The second: what is a galaxy's and what isn't. */
export function cutApart(sheet: Sheet, state: OmegaState, chart: Chart, env: EngineEnv): void {
  const { w, h, chart: from, bare, ink, stood, shows, ringed, cells } = sheet;
  Object.assign(sheet, { age: 0, drawn: false });
  crowdAt(sheet, state);
  ringsOf(sheet, state, chart, env);
  bare.set(from);
  for (let i = 0; i < shows.length; i += 1) {
    shows[i] = 0;
    if (stood[i * 2] !== stood[i * 2]) continue;
    onChart(chart, stood[i * 2], stood[i * 2 + 1], w, h, (cell) => {
      if (from[cell] === ink[last[cell]]) shows[i] = 1;
    });
  }
  // Under a galaxy lies what lies beside it. And of what is left the dust is listed: whatever isn't hollow, nor a ring's.
  let grains = 0;
  for (let i = 0; i < bare.length; i += 1) {
    if (last[i] >= 0 && from[i] === ink[last[i]]) {
      let under = 0;
      for (let q = 0; q < 4; q += 1) {
        const c = q === 0 ? i + 1 : q === 1 ? i + w : q === 2 ? i - 1 : i - w;
        if (c < 0 || c >= bare.length || last[c] >= 0) continue;
        under = from[c];
        break;
      }
      bare[i] = under;
    }
    if (bare[i] === 0 || ringed[i] === 1) continue;
    cells[grains] = i;
    grains += 1;
  }
  sheet.grains = grains;
}
/**
 * FROM FAR THE MAP IS NO CARD: its plane ends at the block's faces, and what stands alone in its hollows would tell so by a sharp edge. So from far a galaxy keeps the more of its light the more stand about it,
 * and less near the block's faces. None goes out. It changes by little a time, as they move.
 */
export const CROWD = { squares: 100, few: 14, many: 80, lone: 0.16, edge: 0.17, rim: 0.04, least: 0.03 };
function crowdAt(sheet: Sheet, { cosmos: { cycle, rails } }: OmegaState): void {
  const n = cycle.matter.n;
  const { squares: a } = CROWD;
  const b = Math.round((a * H) / W);
  const { matterX, matterY, matterIn } = rails;
  const many = new Uint16Array(a * b);
  const cell = (i: number): number => Math.min(b - 1, (matterY[i] * a) | 0) * a + Math.min(a - 1, (matterX[i] * a) | 0);
  for (let i = 0; i < n; i += 1) if (matterIn[i] !== 1) many[cell(i)] += 1;
  // (How crowded each square is with those about it, once a square.)
  const full = new Float32Array(a * b);
  for (let y = 0, o = 0; y < b; y += 1) for (let x = 0; x < a; x += 1, o += 1) {
    let sum = 0;
    for (let v = b - 1; v <= b + 1; v += 1) for (let u = a - 1; u <= a + 1; u += 1) sum += many[((y + v) % b) * a + ((x + u) % a)];
    full[o] = CROWD.lone + (1 - CROWD.lone) * ease((sum - CROWD.few) / (CROWD.many - CROWD.few));
  }
  const first = sheet.crowd.length !== n;
  if (first) sheet.crowd = new Float32Array(n);
  const { crowd } = sheet;
  const of = `${cycle.u} ${cycle.n} ${n}`;
  if (sheet.of !== of) Object.assign(sheet, { of, deep: Float32Array.from({ length: n }, (_, i) => standOf(cycle.u, cycle.n, i)[0]) });
  for (let i = 0; i < n; i += 1) {
    const x = matterX[i];
    const y = matterY[i];
    const off = Math.min(x, W - x, y, H - y) / CROWD.edge;
    const rim = off >= 1 ? 1 : CROWD.rim + (1 - CROWD.rim) * off * off * (3 - 2 * off);
    const to = full[cell(i)] * rim;
    crowd[i] = first ? to : crowd[i] + (to - crowd[i]) * 0.1;
  }
}
/** Where the shape is about to end, so do they: gone through once for a middle, and after that a few a picture, for they hardly move. */
export function fallSome(sheet: Sheet, { cosmos: { cycle, rails } }: OmegaState, middle: V3): void {
  const n = cycle.matter.n;
  if (sheet.deep.length !== n) return;
  const about = `${sheet.of} ${middle.join()}`;
  const all = sheet.about !== about;
  if (sheet.fall.length !== n) sheet.fall = new Float32Array(n);
  sheet.about = about;
  const { fall, deep, part } = sheet;
  const u = (cycle.n * 2.39996) % 6.28318;
  for (let i = all ? 0 : part; i < n; i += all ? 1 : 12) fall[i] = fallingAt(nearest(rails.matterX[i] - middle[0]), nearest(rails.matterY[i] - middle[1]), nearest(deep[i] - middle[2]), u);
}
/** What the first notch out needs of the whole map, one thing a picture, while nobody rolls yet: how crowded each stands, and how much of the shape there is there. True: there was something to do. */
export function readied(sheet: Sheet, state: OmegaState, middle: V3): boolean {
  const { cycle } = state.cosmos;
  if (sheet.of !== `${cycle.u} ${cycle.n} ${cycle.matter.n}`) crowdAt(sheet, state);
  else if (sheet.about !== `${sheet.of} ${middle.join()}`) fallSome(sheet, state, middle);
  else return false;
  return true;
}
/** Far out the chart is not drawn: a twelfth of the galaxies a picture have their ink afresh. */
export function inkSome(sheet: Sheet, state: OmegaState): void {
  const { cycle, rails } = state.cosmos;
  const n = cycle.matter.n;
  if (sheet.ink.length !== n) return;
  const dwarfs = DWARFS.on ? dwarfsOf(cycle) : null;
  for (let i = sheet.part; i < n; i += 12) if (rails.matterIn[i] !== 1) sheet.ink[i] = inkOf(state.cosmos, i, null, 0, dwarfs);
  sheet.part = (sheet.part + 1) % 12;
  if (sheet.part === 0) crowdAt(sheet, state);
}

/** The rest of the chart laid into the picture, lying in the map's plane, as much of it as is there still. (The map goes round: past the window's edge it is itself again, less and less of it.) `ground`: what the chart's own hollows are; `hollow`: the web's. */
export function layDust(sheet: Sheet, pixels: Uint32Array, chart: Chart, stand: Stand, k: number, w: number, h: number, ground: number, hollow: number, joins = inkAt(k), /** Over the woven cloth: where the chart is hollow nothing is laid. */ over = false): void {
  // (What goes over into the web's ink is `dustOf`'s.)
  const much = dustAt(k) * (1 - joins);
  if (much <= 0 || sheet.w !== w || sheet.h !== h) return;
  const { right, down, ahead, lens } = eyeOf(stand, w, h);
  const step = lens / (w / 2);
  // (As whole numbers with a sign: a colour is one of 32 bits, and those a browser reckons with quickly have 31 and a sign.)
  const bare = new Int32Array(sheet.bare.buffer);
  const on = new Int32Array(pixels.buffer, pixels.byteOffset, pixels.length);
  const floor = ground | 0;
  const wide = W * chart.per;
  const high = H * chart.per;
  // (So softly it ends past the window it was seen in: not at all at first.)
  const soft = 0.08 * chart.per;
  const full = Math.round(much * 256);
  const put = (i: number, its: number, s: number): void => {
    const was = on[i];
    const g = 256 - s;
    on[i] = 0xff000000 | ((((its & 0xff00ff) * s + (was & 0xff00ff) * g) >>> 8) & 0xff00ff) | ((((its & 0xff00) * s + (was & 0xff00) * g) >>> 8) & 0xff00);
  };
  // (Most of it is hollow on hollow: that is the same every time.)
  const empty = hollow | 0;
  const first = on[0];
  on[0] = empty;
  put(0, floor, full);
  const both = on[0];
  on[0] = first;
  /** Where a place past the window's edge is in it again, or -1; and how far past it lies. */
  const again = (a: number, size: number, span: number): number => {
    const v = Math.floor(a < 0 ? a + span : a >= size ? a - span : a);
    return v < 0 || v >= size ? -1 : v;
  };
  const [x0, y0] = [-w / 2, -h / 2].map((v) => (v + 0.5) * step);
  if (ahead[2] === 1) {
    // Square on, as it is all the way unless a hand has turned it: a row is a row and a column a column.
    const far = -stand.at[2];
    const cols = new Int32Array(w);
    const pasts = new Int32Array(w);
    for (let x = 0; x < w; x += 1) {
      const a = Math.floor((stand.at[0] + (x0 + x * step) * far - chart.x) * chart.per + w / 2);
      pasts[x] = Math.max(-a, a - w + 1, 0);
      cols[x] = again(a, w, wide);
    }
    for (let y = 0, i = 0; y < h; y += 1) {
      const b0 = Math.floor((stand.at[1] + (y0 + y * step) * far - chart.y) * chart.per + h / 2);
      const down1 = Math.max(-b0, b0 - h + 1, 0);
      const b = again(b0, h, high);
      if (b < 0 || down1 >= soft) {
        i += w;
        continue;
      }
      const row = b * w;
      for (let x = 0; x < w; x += 1, i += 1) {
        if (cols[x] < 0) continue;
        const past = pasts[x] > down1 ? pasts[x] : down1;
        if (past >= soft) continue;
        const its = bare[row + cols[x]] || floor;
        if (over && its === floor) continue;
        if (past === 0 && its === floor && on[i] === empty) on[i] = both;
        else put(i, its, past === 0 ? full : (full * (1 - past / soft)) | 0);
      }
    }
    return;
  }
  for (let y = 0, i = 0; y < h; y += 1) {
    const v = y0 + y * step;
    for (let x = 0; x < w; x += 1, i += 1) {
      const u = x0 + x * step;
      const dz = ahead[2] + right[2] * u + down[2] * v;
      if (dz < 0.05) continue;
      const t = -stand.at[2] / dz;
      const a = Math.floor((stand.at[0] + (ahead[0] + right[0] * u + down[0] * v) * t - chart.x) * chart.per + w / 2);
      const b = Math.floor((stand.at[1] + (ahead[1] + right[1] * u + down[1] * v) * t - chart.y) * chart.per + h / 2);
      const past = Math.max(-a, a - w + 1, -b, b - h + 1, 0);
      if (past >= soft) continue;
      const [p, q] = [again(a, w, wide), again(b, h, high)];
      if (p >= 0 && q >= 0 && !(over && (bare[q * w + p] || floor) === floor)) put(i, bare[q * w + p] || floor, (full * (1 - past / soft)) | 0);
    }
  }
}

/** The part of the map's dust that has the web's ink by now: its cells one by one where the camera sees them, as light for the web's own sum. */
export function dustOf(sheet: Sheet, chart: Chart, stand: Stand, k: number, w: number, h: number, ground: number, joins = inkAt(k)): Dots {
  const { dust, bare, cells, grains } = sheet;
  dust.count = 0;
  const much = dustAt(k) * joins * Math.exp(-2 * k);
  if (much <= 0 || sheet.w !== w || sheet.h !== h) return dust;
  roomIn(dust, grains);
  const { right, down, ahead, lens } = eyeOf(stand, w, h);
  const focal = w / 2 / lens;
  const { at, ink } = dust;
  let count = 0;
  for (let j = 0; j < grains; j += 1) {
    const i = cells[j];
    const its = bare[i];
    if (its === ground) continue;
    const y = (i / w) | 0;
    const x = i - y * w;
    // (Each somewhere in its cell, the same every time: else two grids laid over one another show lines.)
    const luck = Math.imul(i ^ (i >>> 7), 0x9e3779b1) >>> 0;
    const dx = chart.x + (x + (luck & 1023) / 1024 - w / 2) / chart.per - stand.at[0];
    const dy = chart.y + (y + ((luck >>> 10) & 1023) / 1024 - h / 2) / chart.per - stand.at[1];
    const dz = -stand.at[2];
    const d = dx * ahead[0] + dy * ahead[1] + dz * ahead[2];
    if (d <= 0.05) continue;
    const u = ((dx * right[0] + dy * right[1] + dz * right[2]) / d) * focal + w / 2;
    const v = ((dx * down[0] + dy * down[1] + dz * down[2]) / d) * focal + h / 2;
    if (!(u >= 0 && v >= 0 && u < w && v < h)) continue;
    at[count * 4] = u;
    at[count * 4 + 1] = v;
    at[count * 4 + 2] = much;
    ink[count] = its;
    count += 1;
  }
  dust.count = count;
  return dust;
}
/** The map's galaxies as that camera sees them: where (cells), how much of their light, how far off; five each as the web's own are. The map shown again beside itself thins away. */
export function dotsOf(sheet: Sheet, state: OmegaState, chart: Chart, stand: Stand, k: number, w: number, h: number, open = 1, joins = inkAt(k), /** On the woven cloth each sits on its own strand (`out-seats.ts`). */ seated: Seated | null = null): Dots {
  if (seated !== null && seated.there && seatsAt(k)) return seatedDots(sheet, state, chart, stand, k, w, h, open, joins, seated);
  const { cycle, rails } = state.cosmos;
  const n = cycle.matter.n;
  const { dots, ink, shows } = sheet;
  const most = n * 3;
  roomFor(sheet, n);
  dots.lifts = false;
  const { right, down, ahead, lens } = eyeOf(stand, w, h);
  const focal = w / 2 / lens;
  const [X, Y, Z] = stand.at;
  // (Turned, their plane is seen from the side and they crowd together: each has as much less light, so the plane is no brighter for it.)
  const light = dotAt(k) * Math.max(0.3, Math.abs(ahead[2]));
  const far = ease((k - 0.05) / 0.4);
  const { crowd, fall } = sheet;
  // (What there is of the shape's own end by now, as the web has it.)
  const come = fall.length === n ? open * open : 1;
  // (One that something of the chart lies over comes as that goes.)
  const hidden = joins;
  let count = 0;
  const { at, ink: inks, who, own } = dots;
  // (At the map itself, whose picture this still is, all its own colour; past it the web's.)
  const its1 = 1 - joins;
  const { deep } = sheet;
  const comes = ease(k / Math.log(OUT.deep));
  const [r0, r1, d0, d1, a0, a1] = [right[0], right[1], down[0], down[1], ahead[0], ahead[1]];
  const [r2, d2, a2] = [right[2], down[2], ahead[2]];
  const put = (x: number, y: number, much: number, i: number, its: number): void => {
    const dx = x - X;
    const dy = y - Y;
    const dz = deep[i] * comes - Z;
    const d = dx * a0 + dy * a1 + dz * a2;
    if (d <= 0.05) return;
    const u = ((dx * r0 + dy * r1 + dz * r2) / d) * focal + w / 2;
    const v = ((dx * d0 + dy * d1 + dz * d2) / d) * focal + h / 2;
    if (!(u >= 0 && v >= 0 && u < w && v < h) || count >= most) return;
    const o = count * 4;
    at[o] = u;
    at[o + 1] = v;
    at[o + 2] = much;
    at[o + 3] = d;
    inks[count] = ink[i];
    who[count] = its;
    own[count] = its1;
    count += 1;
  };
  // (The part of the map's plane that is in the window: of the map shown again only what lies in that is gone through.)
  const again = k < Math.log(OUT.again);
  const beside = againAt(k);
  let [x0, x1, y0, y1] = [0, 0, 0, 0];
  if (again) {
    const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([u, v]) => {
      const way = [0, 1, 2].map((q) => ahead[q] + right[q] * u * lens + (down[q] * v * lens * h) / w);
      const t = way[2] > 0.05 ? -Z / way[2] : 40;
      return [X + way[0] * t, Y + way[1] * t];
    });
    [x0, x1] = [Math.min(...corners.map((c) => c[0])), Math.max(...corners.map((c) => c[0]))];
    [y0, y1] = [Math.min(...corners.map((c) => c[1])), Math.max(...corners.map((c) => c[1]))];
  }
  const { matterX, matterY, matterIn } = rails;
  for (let i = 0; i < n; i += 1) {
    if (matterIn[i] === 1) continue;
    // (Never less than can be seen of one: none goes out.)
    const much = Math.max(shows[i] === 1 ? CROWD.least : CROWD.least * hidden, (shows[i] === 1 ? light : light * hidden) * (1 - far + far * crowd[i]) * (come >= 1 ? 1 : come + (1 - come) * fall[i]));
    if (much <= 0) continue;
    const x = matterX[i];
    const y = matterY[i];
    // (Most of them stand in no other place of the window.)
    if (again && (x - W >= x0 || x + W <= x1 || y - H >= y0 || y + H <= y1)) for (let b = -1; b <= 1; b += 1) {
      const py = y + b * H;
      if (py < y0 || py > y1) continue;
      for (let a = -1; a <= 1; a += 1) {
        const px = x + a * W;
        if (px < x0 || px > x1 || (a === 0 && b === 0)) continue;
        const part = beside(Math.max(-px, px - W, -py, py - H));
        if (part > 0) put(px, py, much * part, i, -1 - i);
      }
    }
    put(x, y, much, i, i);
  }
  dots.count = count;
  dots.worth = (chart.per / JOINS.wide) * (chart.per / JOINS.wide);
  return dots;
}

/** Where its galaxies have seats, between these (times the map's width) the map beside itself goes, and each in the map comes to the light its own crowd leaves it, less near the faces: until then all have one law, or the faces would show as a frame. */
const ALONE = [1.8, 2.35] as const;
/** Out to here the map is seen again beside itself. */
export const BESIDES = Math.log(ALONE[1]);
/** All of them in one of the nine places, listed from `count` on; how many there are then. Lists of numbers alone go in, always of the same kinds: so the browser's quick way through it, once found, is never thrown away. */
function placed(numbers: Float64Array, q: number, n: number, end: number, count: number, seats: Float32Array, greats: Float32Array, matterX: ArrayLike<number>, matterY: ArrayLike<number>, matterIn: ArrayLike<number>, shows: Uint8Array, crowd: Float32Array, fall: Float32Array, deep: Float32Array, ink: Uint32Array, at: Float32Array, inks: Uint32Array, who: Int32Array, own: Float32Array): number {
  const [r0, r1, r2, d0, d1, d2, a0, a1, a2, X, Y, Z, focal, light, alone, comes, sits, upTo, back, joined, come, w, h, x0, x1, y0, y1] = numbers;
  const most = inks.length;
  const lost = back > 0 ? 1e9 : upTo + SEATS.dice / 2;
  const by = 1 / SEATS.soft;
  const wide = w / 2;
  const high = h / 2;
  const mine = q === 4;
  const share = mine ? 1 : 1 - alone;
  // (Of those beside it only what stands in the window.)
  const [left, top] = [x0 - ((q % 3) - 1) * W, y0 - (Math.floor(q / 3) - 1) * H];
  const [far, low] = [left + x1 - x0, top + y1 - y0];
  if (!mine && (left > W || far < 0 || top > H || low < 0)) return count;
  const ax = ((q % 3) - 1) * W - X;
  const ay = (Math.floor(q / 3) - 1) * H - Y;
  for (let i = 0, g = q * n; i < end; i += 1, g += 1) {
    const great = greats[g];
    if (matterIn[i] === 1 || (!mine && (great >= lost || matterX[i] < left || matterX[i] > far || matterY[i] < top || matterY[i] > low))) continue;
    const all = shows[i] === 1 ? 1 : joined;
    // (Never less than can be seen of one: none of the map's own goes out.)
    const least = CROWD.least * all;
    let much = light * all * (1 - alone + alone * crowd[i]) * (come >= 1 ? 1 : come + (1 - come) * fall[i]);
    if (much < least) much = least;
    let seen = 0;
    if (great < lost) {
      seen = (upTo - great - ((Math.imul(i + 1, 0x9e3779b1) >>> 0) / 4294967296 - 0.5) * SEATS.dice) * by;
      seen = seen < 0 ? 0 : seen > 1 ? 1 : seen;
      seen += (1 - seen) * back;
    }
    much *= seen * share;
    if (mine ? much < least : much <= 0.004) {
      if (!mine) continue;
      much = least;
    }
    if (much <= 0) continue;
    const o = g * 3;
    const dx = matterX[i] + ax + seats[o] * sits;
    const dy = matterY[i] + ay + seats[o + 1] * sits;
    const dz = deep[i] * comes - Z + seats[o + 2] * sits;
    const d = dx * a0 + dy * a1 + dz * a2;
    if (d <= 0.05) continue;
    const to = focal / d;
    const u = (dx * r0 + dy * r1 + dz * r2) * to + wide;
    if (!(u >= 0 && u < w)) continue;
    const v = (dx * d0 + dy * d1 + dz * d2) * to + high;
    if (!(v >= 0 && v < h) || count >= most) continue;
    const c = count * 4;
    at[c] = u;
    at[c + 1] = v;
    at[c + 2] = much;
    at[c + 3] = d;
    inks[count] = ink[i];
    who[count] = mine ? i : -1 - i;
    own[count] = 1 - joined;
    count += 1;
  }
  return count;
}
/**
 * The same with each on its own strand, and those beside the map on strands of their own, wherever in the picture: no farther off, no fewer. (One plain loop with nothing called in it, the nine places one after the other, for this is done for every picture of the way out:
 * most of those beside the map sit on strands too thin to be seen by now, and that is all that is asked of them.)
 */
function seatedDots(sheet: Sheet, state: OmegaState, chart: Chart, stand: Stand, k: number, w: number, h: number, open: number, joins: number, { at: seats, great: greats }: Seated, /** Only so many of them. */ some = Infinity): Dots {
  const { cycle, rails: { matterX, matterY, matterIn } } = state.cosmos;
  const n = cycle.matter.n;
  const { dots, ink, shows, crowd, fall, deep } = sheet;
  roomFor(sheet, n);
  const { at, ink: inks, who, own } = dots;
  const { right, down, ahead, lens } = eyeOf(stand, w, h);
  const come = fall.length === n ? open * open : 1;
  // (Which are seen, by how great their strand is and by their dice: `SEATS`.)
  const upto = upToAt(k);
  const numbers = evenly(...right, ...down, ...ahead, ...stand.at, w / 2 / lens, dotAt(k) * Math.max(0.3, Math.abs(ahead[2])), ease((k - Math.log(ALONE[0])) / Math.log(ALONE[1] / ALONE[0])), ease(k / Math.log(OUT.deep)), sitsAt(k), upto.to, upto.back, joins);
  numbers.set([come, w, h, ...planeIn(eyeOf(stand, w, h), stand, w, h)], 20);
  let count = 0;
  for (let turn = 0; turn < 9; turn += 1) {
    // (Those beside it first, the map's own over them.)
    const q = turn === 8 ? 4 : turn < 4 ? turn : turn + 1;
    if (q === 4 || k < BESIDES) count = placed(numbers, q, n, Math.min(n, some), count, seats, greats, matterX, matterY, matterIn, shows, crowd, fall, deep, ink, at, inks, who, own);
  }
  dots.count = count;
  dots.lifts = true;
  dots.worth = (chart.per / JOINS.wide) * (chart.per / JOINS.wide);
  return dots;
}

/**
 * GONE THROUGH A LITTLE BEFOREHAND, while one stands at the map: the browser reckons a loop quickly only once it has met it some thousands of times, and at the first notch that cost ten pictures twice their time. A few hundred galaxies a picture, of a sheet that is nobody's.
 */
const PRACTISE = { pictures: 60, some: 1500, /** All widths by turns, or what is 1 at the first ones is reckoned as a whole number, and all of it done again at the first that isn't. */ turns: 7, far: 0.95 };
let nobodys: Sheet | null = null;
export function practiseDots(state: OmegaState, chart: Chart, stand: Stand, w: number, h: number, seated: Seated, picture: number): boolean {
  if (picture >= PRACTISE.pictures || !seated.there) {
    nobodys = null;
    return false;
  }
  const n = state.cosmos.cycle.matter.n;
  if (nobodys?.shows.length !== n) nobodys = { ...newSheet(), shows: new Uint8Array(n).fill(1), ink: new Uint32Array(n).fill(0xffffffff), crowd: new Float32Array(n).fill(0.5), fall: new Float32Array(n).fill(0.5), deep: new Float32Array(n).fill(0.01) };
  const turn = (picture % PRACTISE.turns) / PRACTISE.turns;
  seatedDots(nobodys, state, chart, stand, 0.02 + PRACTISE.far * turn, w, h, 1 - 0.3 * turn, 0.1 + 0.7 * turn, seated, PRACTISE.some);
  return true;
}

/** ONE LIST FOR ALL: the web's own galaxies behind the map's, by the same law and in the same ink. (Those of the block that would stand where one of the map's does are left out before: `clearSeats`.) */
export const NOBODY = -0x40000000;
export function listed(dots: Dots, { at: from, count: more }: Stars): Dots {
  const { at, ink, who, own } = dots;
  const all = Math.min(ink.length, dots.count + more);
  const by = STAR / Math.max(1e-6, dots.worth);
  for (let i = dots.count, o = 0; i < all; i += 1, o += 5) {
    at[i * 4] = from[o];
    at[i * 4 + 1] = from[o + 1];
    at[i * 4 + 2] = from[o + 2] * by;
    at[i * 4 + 3] = from[o + 4];
    ink[i] = 0xffffffff;
    who[i] = NOBODY;
    own[i] = 0;
  }
  dots.count = all;
  return dots;
}
/** The light of one of them against one of the map's. */
const STAR = 0.6;
