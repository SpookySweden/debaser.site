import { dye, mix, pixel, type Palette } from '../engine';
import { ease } from './cycle';
import { curve, dealt, layerOf, readAt, way, wayAt, type Layer, type LayerView } from './darkweb';
import { GH, GW, H, W, type Cycle, type RailState } from './rails';

/**
 * THE WEB ITSELF, drawn from the dark layer (`darkweb.ts`). Luke, 2026-12-22, asked how much of each cycle it should be in sight:
 * "all the time actually but sometimes presented more artistically like before, and sometimes like in the dark ages etc,
 * presented as shown but keep working on whats shown"; and how it should be drawn: "A: dull solid body".
 *
 * One shape, two ways of drawing it, and never a light in either:
 *
 * WOVEN, while things shine: thin strands lying along the threads, broken by gaps that travel slowly towards the knots, as an
 * engraver would cut it: dull, paler on the side that faces the upper left, duller than any galaxy. Behind everything lit.
 * SOLID, where it is the story (`solidAt`): the same shape filled in as a body of clay, round, with a lit side, a shaded side and
 * a shadow under it, and grains of gas falling out of the voids onto it.
 *
 * Between the two the body comes up at the knots first and runs out along the threads over the strands, and goes back the way it
 * came, its edge crumbling, the strands always there under it: one never gives way to the other in a cut.
 */

/** The spans in which it is solid (shares of the cycle): coming up from `from` to `full`, holding to `hold`, all strands again by `gone`. */
export type Span = { id: string; from: number; full: number; hold: number; gone: number };
export const SPANS: readonly Span[] = [
  // As the old universe's light drains away, through the dark ages, until the first suns have lit along it.
  { id: 'map', from: 0.052, full: 0.085, hold: 0.25, gone: 0.32 },
];
/** As the holes take it: clay again (`TAKEN.on`), or the live filaments to the end, as in the picture Luke sent of it (2026-12-22). His to choose. */
export const TAKEN: { on: boolean; span: Span } = { on: false, span: { id: 'taken', from: 0.6, full: 0.68, hold: 0.86, gone: 0.861 } };
/** How much of the web is solid at a moment, 0 to 1. */
export function solidAt(f: number): number {
  for (const m of TAKEN.on ? [...SPANS, TAKEN.span] : SPANS) if (f > m.from && f < m.gone) return f < m.full ? ease((f - m.from) / (m.full - m.from)) : f <= m.hold ? 1 : 1 - ease((f - m.hold) / (m.gone - m.hold));
  return 0;
}

const BLACK = pixel(0, 0, 0);
const luma = (p: number): number => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Where the dots of the dither start, so that they slide with the web under a hand and do not boil on it; from the home view, so that they stand still there as space spreads. */
const pinned = (view: LayerView): [number, number] => [Math.round((view.cx - W / 2) * view.s) & 3, Math.round((view.cy - H / 2) * view.s) & 3];
const [TOX, TOY] = [GW / W, GH / H];
/** The shortest way round a thing that goes round. */
const near = (d: number, span: number): number => d - span * Math.round(d / span);
const fold = (v: number, span: number): number => v - span * Math.floor(v / span);

/* ---------------------------------------------------------------- solid */

/** `least`: how thick it must be to be body when all of it is (a logarithm). `round`: how round its sides are. `crumble`: how wide its edge breaks up while it comes or goes. */
export const BODY = { least: 0.27, round: 1.05, crumble: 0.32 };
/** How deep the body is at each cell (0: none). */
let deep = new Float32Array(0);
/** The clay kept between pictures: its ink and its shadow's in each cell (0: none), and what it was last worked out for. */
type Clay = { w: number; h: number; s: number; cx: number; cy: number; palette: Palette | null; ground: number; solid: number; band: number; body: Uint32Array; shade: Uint32Array };
const CLAY = new WeakMap<object, Clay>();
const CLAY_BANDS = 10;
/** The clay laid over the sky: worked out whole when the view moves, a band a picture at rest. `only`: where nothing at all is lit. */
function drawBody(pixels: Uint32Array, w: number, h: number, view: LayerView, cycle: Cycle, layer: { now: Layer; was: Layer | null; over: number }, palette: Palette, ground: number, solid: number, only: boolean, floor: number): void {
  let clay = CLAY.get(cycle);
  if (clay === undefined) CLAY.set(cycle, (clay = { w: 0, h: 0, s: 0, cx: 0, cy: 0, palette: null, ground: -1, solid: -1, band: 0, body: new Uint32Array(0), shade: new Uint32Array(0) }));
  const rest = clay.w === w && clay.h === h && clay.palette === palette && clay.ground === ground && Math.abs(clay.solid - solid) < 0.1 && Math.abs(clay.s / view.s - 1) < 0.004 && Math.hypot(clay.cx - view.cx, clay.cy - view.cy) * view.s < 0.5;
  if (!rest) {
    if (clay.body.length !== w * h) Object.assign(clay, { body: new Uint32Array(w * h), shade: new Uint32Array(w * h) });
    if (deep.length !== w * h) deep = new Float32Array(w * h);
    shapeBody(clay, w, h, view, layer, palette, ground, solid, 0, h);
    Object.assign(clay, { w, h, s: view.s, cx: view.cx, cy: view.cy, palette, ground, solid, band: 0 });
  } else {
    shapeBody(clay, w, h, view, layer, palette, ground, solid, Math.floor((clay.band * h) / CLAY_BANDS), Math.floor(((clay.band + 1) * h) / CLAY_BANDS));
    clay.band = (clay.band + 1) % CLAY_BANDS;
    if (clay.band === 0) Object.assign(clay, { s: view.s, cx: view.cx, cy: view.cy, solid });
  }
  // Gas lying on it, not yet burning, takes its light and shade as a coat would; anything that shines is left alone.
  const coat = luma(mix(BLACK, dye(palette, 'light-blue'), 0.75));
  const { body, shade } = clay;
  for (let i = 0; i < pixels.length; i += 1) {
    const had = pixels[i];
    const bare = had === 0 || had === ground || had === floor;
    if (body[i] !== 0) {
      if (bare) pixels[i] = body[i];
      else if (!only && luma(had) <= coat) pixels[i] = mix(body[i], had, 0.4);
    } else if (bare && shade[i] !== 0) pixels[i] = shade[i];
  }
}

function bodyInks(palette: Palette, ground: number): Uint32Array {
  const ash = dye(palette, 'ash');
  const pale = dye(palette, 'sepia-paper');
  return Uint32Array.of(mix(ground, BLACK, 0.8), mix(ground, BLACK, 0.25), mix(ground, ash, 0.14), mix(ground, ash, 0.27), mix(ground, ash, 0.42), mix(ground, ash, 0.6), mix(ground, mix(ash, pale, 0.45), 0.72), mix(ground, pale, 0.78));
}

function shapeBody(clay: Clay, w: number, h: number, view: LayerView, layer: { now: Layer; was: Layer | null; over: number }, palette: Palette, ground: number, solid: number, rowFrom: number, rowTo: number): void {
  const { body, shade } = clay;
  const { now, was, over } = layer;
  const least = now.top + 0.02 + (BODY.least - now.top - 0.02) * Math.sqrt(solid);
  const tones = bodyInks(palette, ground);
  const [dx0, dy0] = pinned(view);
  deep.fill(0, rowFrom * w, rowTo * w);
  body.fill(0, rowFrom * w, rowTo * w);
  shade.fill(0, rowFrom * w, rowTo * w);
  const fromX = (view.cx + (0.5 - w / 2) / view.s) * TOX - 0.5;
  const stepX = TOX / view.s;
  const first = Math.floor(fromX) - 1;
  const last = Math.floor(fromX + stepX * w) + 2;
  const rows = new Float32Array(last - first + 1);
  const falls = new Float32Array(last - first + 1);
  const c = new Float64Array(8);
  const crumbles = BODY.crumble * Math.min(1, 4 * solid * (1 - solid)) + 0.02;
  // Its shadow falls this many cells down and to the right.
  const cast = Math.max(2, Math.round(0.9 / stepX));
  for (let y = rowFrom; y < rowTo; y += 1) {
    const gy = (view.cy + (y + 0.5 - h / 2) / view.s) * TOY - 0.5;
    const iy = Math.floor(gy);
    curve(gy - iy, c);
    for (let q = first; q <= last; q += 1) {
      const x = q & (GW - 1);
      let v = 0;
      let d = 0;
      for (let j = 0; j < 4; j += 1) {
        const i = ((iy - 1 + j) & (GH - 1)) * GW + x;
        const t = was === null ? now.tall[i] : now.tall[i] * over + was.tall[i] * (1 - over);
        v += t * c[j];
        d += t * c[4 + j];
      }
      rows[q - first] = v;
      falls[q - first] = d;
    }
    for (let x = 0; x < w; x += 1) {
      const g = fromX + stepX * x - first;
      const ix = (g | 0) - 1;
      const i = y * w + x;
      curve(g - ix - 1, c);
      const up = rows[ix] * c[0] + rows[ix + 1] * c[1] + rows[ix + 2] * c[2] + rows[ix + 3] * c[3] - least;
      const dither = (BAYER4[(((y + dy0) & 3) << 2) | ((x + dx0) & 3)] + 0.5) / 16;
      if (up <= 0 || up < crumbles * dither) {
        if (x >= cast && y >= cast && deep[i - cast * w - cast] > 0.12 + 0.3 * dither) shade[i] = tones[deep[i - cast * w - cast] > 0.5 ? 0 : 1];
        continue;
      }
      deep[i] = up;
      const slope = rows[ix] * c[4] + rows[ix + 1] * c[5] + rows[ix + 2] * c[6] + rows[ix + 3] * c[7];
      const fall = falls[ix] * c[0] + falls[ix + 1] * c[1] + falls[ix + 2] * c[2] + falls[ix + 3] * c[3];
      // Its height is the root of how far it is over the least, so its sides stand straight up at its edge and it is round, like a drop.
      const tall = Math.sqrt(up);
      const lean = BODY.round / (tall + 0.05);
      const [nx, ny] = [-slope * lean, -fall * lean];
      const len = Math.sqrt(nx * nx + ny * ny + 1);
      const faces = (-0.56 * nx - 0.62 * ny + 0.55) / len;
      // The side it is lit on, a little light from all round, its heights paler and its edge a little darker.
      const light = 0.16 + 0.84 * Math.max(0, faces) + 0.1 * Math.min(1.4, up) - 0.08 * (1 - 1 / len);
      body[i] = tones[Math.max(0, Math.min(7, Math.floor(light * 7.4 + dither)))];
    }
  }
}

/* ---------------------------------------------------------------- the map */

/**
 * THE MAP (Luke's own reference for "more artistically", 2026-12-22): the web as the sheet it really is. Its dots set out on an even
 * lattice, so the square between four neighbours is a patch of one sheet; as the web gathers, each patch is stretched thin across
 * a void or folded down to a line. Each is laid down whole, with the same weight however it is stretched, so what is thick
 * is where the sheet has folded on itself: threads that fork and thin to hairs, and hairs across the voids, none of them drawn by hand.
 * The colour is how thick it is and nothing else. `fine`: samples a cell of a patch's side. `thin`, `full`: the thicknesses the scale runs between (doublings against even). `natural`: its strength in the natural view, the one number for how strongly it is coloured (1: all of its colour, for a view of the mass alone). `crisp`: how far a hair is picked out from what lies about it. `faint`: a patch thinner than this is left out, and one a little over it is on its way.
 */
export const MAP = { fine: 1.15, thin: -1, full: 6, natural: 0.68, crisp: 0.9, faint: 0.13 };
/** `a` run together over a square of `of` cells each way, into `out`. */
function* boxed(a: Float32Array, out: Float32Array, tmp: Float32Array, w: number, h: number, of: number): Generator<void, void> {
  const n = of * 2 + 1;
  for (let y = 0; y < h; y += 1) {
    if (y % 128 === 127) yield;
    const r = y * w;
    let sum = a[r] * (of + 1);
    for (let x = 1; x <= of; x += 1) sum += a[r + x];
    for (let x = 0; x < w; x += 1) {
      tmp[r + x] = sum / n;
      sum += a[r + Math.min(w - 1, x + of + 1)] - a[r + Math.max(0, x - of)];
    }
  }
  // Down the columns, a row at a time (across the memory it is far slower).
  const sums = new Float32Array(w);
  for (let x = 0; x < w; x += 1) {
    sums[x] = tmp[x] * (of + 1);
    for (let y = 1; y <= of; y += 1) sums[x] += tmp[y * w + x];
  }
  for (let y = 0; y < h; y += 1) {
    if (y % 128 === 127) yield;
    const [r, low, high] = [y * w, Math.min(h - 1, y + of + 1) * w, Math.max(0, y - of) * w];
    for (let x = 0; x < w; x += 1) {
      out[r + x] = sums[x] / n;
      sums[x] += tmp[low + x] - tmp[high + x];
    }
  }
}
/**
 * How thick the web is at every cell of a view, 0 to 1 along the map's scale (under 0: too thin to show): the thing itself, with no
 * colour. Whatever shows the web in its own way (another view of the same sky) starts from this. The buffer is lent until the next call.
 */
export function thicknessOf(w: number, h: number, view: LayerView, cycle: Cycle, rails: RailState): Float32Array {
  const making = layingSheet(MAIN, w, h, view.s, view.s, view.cx * view.s - w / 2, view.cy * view.s - h / 2, cycle, rails, false);
  while (making.next().done !== true);
  return MAIN.sheet;
}
/** What a sheet is laid in. */
export type Sheet = { sheet: Float32Array; about: Float32Array; work: Float32Array };
export const newSheet = (): Sheet => ({ sheet: new Float32Array(0), about: new Float32Array(0), work: new Float32Array(0) });
const MAIN = newSheet();
/** The sheet laid on a grid of `w` by `h`, `sx` and `sy` cells a unit, its corner at `left`, `top`; `whole`: the grid is the universe itself and goes round. A slice at a time. */
export function* layingSheet(into: Sheet, w: number, h: number, sx: number, sy: number, left: number, top: number, cycle: Cycle, rails: RailState, whole: boolean): Generator<void, void> {
  const { cols, rows } = cycle.goo;
  const { gooX, gooY, gooIn } = rails;
  if (into.sheet.length !== w * h) Object.assign(into, { sheet: new Float32Array(w * h), about: new Float32Array(w * h), work: new Float32Array(w * h) });
  else into.sheet.fill(0);
  const { sheet, about, work } = into;
  const [ws, hs] = [W * sx, H * sy];
  const { qx, qy } = cycle.goo;
  const [halfW, halfH] = whole ? [0, 0] : [ws / 2 - w / 2, hs / 2 - h / 2];
  for (let r = 0; r < rows; r += 1) {
    if (r % 12 === 11) yield;
    const under = ((r + 1) % rows) * cols;
    for (let c = 0; c < cols; c += 1) {
      const a = r * cols + c;
      const b = c + 1 < cols ? a + 1 : a + 1 - cols;
      const d = under + c;
      const e = c + 1 < cols ? d + 1 : d + 1 - cols;
      if (gooIn[a] + gooIn[b] + gooIn[d] + gooIn[e] > 0) continue;
      const bx = near(gooX[b] - gooX[a], W) * sx;
      const by = near(gooY[b] - gooY[a], H) * sy;
      const dx = near(gooX[d] - gooX[a], W) * sx;
      const dy = near(gooY[d] - gooY[a], H) * sy;
      const ex = near(gooX[e] - gooX[a], W) * sx;
      const ey = near(gooY[e] - gooY[a], H) * sy;
      const ax = fold(gooX[a] * sx - left + halfW, ws) - halfW;
      const ay = fold(gooY[a] * sy - top + halfH, hs) - halfH;
      if (!whole && (ax + Math.max(0, bx, dx, ex) < 0 || ax + Math.min(0, bx, dx, ex) >= w || ay + Math.max(0, by, dy, ey) < 0 || ay + Math.min(0, by, dy, ey) >= h)) continue;
      // Its weight: what it covered when the sheet was flat, so that an even sheet is 1 a cell.
      const weight = 0.5 * Math.abs(near(qx[e] - qx[a], W) * near(qy[d] - qy[b], H) - near(qx[d] - qx[b], W) * near(qy[e] - qy[a], H)) * sx * sy;
      // What it covers now. Stretched so thin that it would hardly tint the dark, it is left out: that is a void.
      const covers = 0.5 * Math.abs(ex * (dy - by) - ey * (dx - bx));
      const dense = weight / Math.max(covers, 1e-3);
      if (dense < MAP.faint) continue;
      const there = Math.min(1, (dense - MAP.faint) / 0.4);
      const fine = dense < 0.6 ? MAP.fine * 0.6 : MAP.fine;
      // Laid down as many times as it is long, by as many as it is wide: one folded to a line is a line, not a square.
      const across = Math.max(Math.abs(bx) + Math.abs(by), Math.abs(ex - dx) + Math.abs(ey - dy));
      const down = Math.max(Math.abs(dx) + Math.abs(dy), Math.abs(ex - bx) + Math.abs(ey - by));
      const long = Math.max(across, down, 0.5);
      const most = Math.min(96, Math.ceil(long * fine));
      const least = Math.min(16, Math.max(Math.min(3, Math.ceil(Math.min(across, down) * fine)), Math.ceil((covers / long) * fine)), 96);
      const nu = across >= down ? most : least;
      const nv = across >= down ? least : most;
      const each = (weight * there) / (nu * nv);
      for (let j = 0; j < nv; j += 1) {
        const v = (j + 0.5) / nv;
        const fromX = ax + dx * v - 0.5;
        const fromY = ay + dy * v - 0.5;
        const stepX = (bx * (1 - v) + (ex - dx) * v) / nu;
        const stepY = (by * (1 - v) + (ey - dy) * v) / nu;
        for (let i = 0; i < nu; i += 1) {
          let x = fromX + stepX * (i + 0.5);
          let y = fromY + stepY * (i + 0.5);
          if (whole) {
            x -= w * Math.floor(x / w);
            y -= h * Math.floor(y / h);
          }
          if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) continue;
          const ix = x | 0;
          const iy = y | 0;
          const fx = x - ix;
          const at = iy * w + ix;
          const low = each * (y - iy);
          const high = each - low;
          sheet[at] += high * (1 - fx);
          sheet[at + 1] += high * fx;
          sheet[at + w] += low * (1 - fx);
          sheet[at + w + 1] += low * fx;
        }
      }
    }
  }
  // In doublings; and the same run together over a few cells, to pick each hair out from.
  yield;
  for (let i = 0; i < sheet.length; i += 1) sheet[i] = sheet[i] <= 0.02 ? -5.6 : Math.log2(sheet[i]);
  yield;
  yield* boxed(sheet, about, work, w, h, 4);
  yield;
  const span = MAP.full - MAP.thin;
  for (let i = 0; i < sheet.length; i += 1) sheet[i] = (sheet[i] + MAP.crisp * (sheet[i] - about[i]) - MAP.thin) / span;
}

/* ---------------------------------------------------------------- gas falling onto it */

/** How many grains on a screen of 640 by 360, how long one takes (ms), how many points its road has, a step apart (squares), and how long its tail is. */
export const FALLS = { count: 900, life: 9000, points: 34, step: 0.62, tail: 8 };
type Fall = { key: number; n: number; lands: number; x: Float32Array; y: Float32Array };
const ROADS = new WeakMap<object, Fall[]>();

/** A grain's road: from out in a void, down the web's own pull until it meets it, then along the thread towards where it is thicker. */
function roadOf(key: number, layer: Layer, view: LayerView, w: number, h: number): Fall {
  const P = FALLS.points;
  const out: Fall = { key, n: 0, lands: P, x: new Float32Array(P), y: new Float32Array(P) };
  let x = (view.cx + ((dealt(key, 1, 5) & 4095) / 4096 - 0.5) * (w / view.s) * 1.1) * TOX - 0.5;
  let y = (view.cy + ((dealt(key, 2, 5) & 4095) / 4096 - 0.5) * (h / view.s) * 1.1) * TOY - 0.5;
  if (readAt(layer.tall, x, y) > BODY.least) return out;
  let [ux, uy] = [0, 0];
  for (let q = 0; q < P; q += 1) {
    out.x[q] = x;
    out.y[q] = y;
    out.n = q + 1;
    const here = readAt(layer.tall, x, y);
    if (here > BODY.least + 0.25 && out.lands === P) out.lands = q;
    if (out.lands < P) {
      wayAt(layer, x, y);
      const climbs = readAt(layer.tall, x + way.x, y + way.y) >= readAt(layer.tall, x - way.x, y - way.y) ? 1 : -1;
      ux = ux * 0.5 + way.x * climbs * 0.5;
      uy = uy * 0.5 + way.y * climbs * 0.5;
    } else {
      const [ax, ay] = [-readAt(layer.tx, x, y), -readAt(layer.ty, x, y)];
      const pull = Math.sqrt(ax * ax + ay * ay) || 1;
      ux = ux * 0.6 + (ax / pull) * 0.4;
      uy = uy * 0.6 + (ay / pull) * 0.4;
    }
    const len = Math.sqrt(ux * ux + uy * uy) || 1;
    x += (ux / len) * FALLS.step;
    y += (uy / len) * FALLS.step;
  }
  if (out.lands === P) out.n = 0;
  return out;
}

function drawFalls(pixels: Uint32Array, w: number, h: number, view: LayerView, layer: Layer, cycle: Cycle, palette: Palette, ground: number, clock: number, much: number): void {
  let roads = ROADS.get(cycle);
  if (roads === undefined) ROADS.set(cycle, (roads = []));
  const count = Math.round((FALLS.count * much * w * h) / (640 * 360));
  const gas = dye(palette, 'light-blue');
  const pale = dye(palette, 'white');
  const { s } = view;
  for (let j = 0; j < count; j += 1) {
    const t = clock / FALLS.life + j * 0.6180339;
    const key = dealt(j, Math.floor(t), cycle.n) >>> 1;
    let road = roads[j];
    if (road === undefined || road.key !== key) roads[j] = road = roadOf(key, layer, view, w, h);
    if (road.n === 0) continue;
    const u = t - Math.floor(t);
    // It falls faster and faster until it lands, then runs on slowly along the thread.
    const land = 0.62;
    const at = u < land ? road.lands * (u / land) ** 2 : road.lands + (road.n - 1 - road.lands) * (1 - (1 - (u - land) / (1 - land)) ** 2) * 0.8;
    const landed = u >= land;
    const fresh = landed ? Math.max(0, 1 - (u - land) / 0.1) : 0;
    const light = Math.min(1, u * 8) * Math.min(1, (1 - u) * 6);
    for (let tail = FALLS.tail - 1; tail >= 0; tail -= 1) {
      const q = at - tail * (landed ? 0.35 : 0.25 + 0.9 * (u / land));
      if (q < 0) continue;
      const k = Math.min(road.n - 2, Math.floor(q));
      const x = road.x[k] + (road.x[k + 1] - road.x[k]) * (q - k);
      const y = road.y[k] + (road.y[k + 1] - road.y[k]) * (q - k);
      const X = Math.floor(((x + 0.5) / TOX - view.cx) * s + w / 2);
      const Y = Math.floor(((y + 0.5) / TOY - view.cy) * s + h / 2);
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      pixels[Y * w + X] = mix(ground, fresh > 0 && tail === 0 ? mix(gas, pale, fresh) : gas, light * (0.85 + 0.15 * fresh) * (1 - tail / FALLS.tail) ** 1.2);
    }
  }
}

/* ---------------------------------------------------------------- all of it */

/** How much gas is falling onto the web: from when the old light has gone until the first suns have lit. */
export const fallsAt = (f: number): number => ease((f - 0.08) / 0.02) * (1 - ease((f - 0.25) / 0.05));

/** The clay, over nothing that shines and under the live light (`there`: how much of it this zoom shows). `only`: where nothing at all is lit (the opening's own picture is never touched), `floor` being its own bare floor. */
export function drawClay(pixels: Uint32Array, w: number, h: number, view: LayerView, cycle: Cycle, rails: RailState, palette: Palette, ground: number, there: number, only: boolean, floor = ground): void {
  const solid = solidAt(rails.f) * there;
  if (solid > 0) drawBody(pixels, w, h, view, cycle, layerOf(cycle, rails), palette, ground, solid, only, floor);
}
/** The gas falling onto it, over it (`clock`: ms; it stands while SANDBOX is paused). */
export function drawGas(pixels: Uint32Array, w: number, h: number, view: LayerView, cycle: Cycle, rails: RailState, palette: Palette, ground: number, there: number, clock: number): void {
  const falls = fallsAt(rails.f) * there;
  if (falls > 0) drawFalls(pixels, w, h, view, layerOf(cycle, rails).now, cycle, palette, ground, clock, falls);
}
