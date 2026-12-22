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
  // As the holes take it.
  { id: 'taken', from: 0.6, full: 0.68, hold: 0.86, gone: 0.861 },
];
/** How much of the web is solid at a moment, 0 to 1. */
export function solidAt(f: number): number {
  for (const m of SPANS) if (f > m.from && f < m.gone) return f < m.full ? ease((f - m.from) / (m.full - m.from)) : f <= m.hold ? 1 : 1 - ease((f - m.hold) / (m.gone - m.hold));
  return 0;
}

/** How it is drawn while things shine: the map, or the strands of the second round. */
export const WEB: { look: 'map' | 'strands' } = { look: 'map' };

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
/** How deep the body is at each cell this frame (0: none). */
let deep = new Float32Array(0);

function bodyInks(palette: Palette, ground: number): Uint32Array {
  const ash = dye(palette, 'ash');
  const pale = dye(palette, 'sepia-paper');
  return Uint32Array.of(mix(ground, BLACK, 0.8), mix(ground, BLACK, 0.25), mix(ground, ash, 0.14), mix(ground, ash, 0.27), mix(ground, ash, 0.42), mix(ground, ash, 0.6), mix(ground, mix(ash, pale, 0.45), 0.72), mix(ground, pale, 0.78));
}

function drawBody(pixels: Uint32Array, w: number, h: number, view: LayerView, layer: { now: Layer; was: Layer | null; over: number }, palette: Palette, ground: number, solid: number, only: boolean): void {
  const { now, was, over } = layer;
  const least = now.top + 0.02 + (BODY.least - now.top - 0.02) * Math.sqrt(solid);
  const tones = bodyInks(palette, ground);
  const [dx0, dy0] = pinned(view);
  if (deep.length !== w * h) deep = new Float32Array(w * h);
  else deep.fill(0);
  const fromX = (view.cx + (0.5 - w / 2) / view.s) * TOX - 0.5;
  const stepX = TOX / view.s;
  const first = Math.floor(fromX) - 1;
  const last = Math.floor(fromX + stepX * w) + 2;
  const rows = new Float32Array(last - first + 1);
  const falls = new Float32Array(last - first + 1);
  const c = new Float64Array(8);
  // Gas lying on it, not yet burning, takes its light and shade as a coat would; anything that shines is left alone.
  const coat = luma(mix(BLACK, dye(palette, 'light-blue'), 0.75));
  const crumbles = BODY.crumble * Math.min(1, 4 * solid * (1 - solid)) + 0.02;
  // Its shadow falls this many cells down and to the right.
  const cast = Math.max(2, Math.round(0.9 / stepX));
  for (let y = 0; y < h; y += 1) {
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
      const bare = pixels[i] === 0 || pixels[i] === ground;
      if (up <= 0 || up < crumbles * dither) {
        if (bare && x >= cast && y >= cast && deep[i - cast * w - cast] > 0.12 + 0.3 * dither) pixels[i] = tones[deep[i - cast * w - cast] > 0.5 ? 0 : 1];
        continue;
      }
      deep[i] = up;
      if (!bare && (only || luma(pixels[i]) > coat)) continue;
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
      const clay = tones[Math.max(0, Math.min(7, Math.floor(light * 7.4 + dither)))];
      pixels[i] = bare ? clay : mix(clay, pixels[i], 0.4);
    }
  }
}

/* ---------------------------------------------------------------- woven */

/** One strand in every so many of the web's dots; how many points each has, a step apart (squares); how fast its gaps travel (ms a point); how pale the palest is. */
export const STRANDS = { every: 13, points: 25, step: 0.85, flow: 900, pale: 0.58 };
/** Strands for one layer: the points of each, in the universe's squares, how thick the web is there and how lit that side is. */
type Strands = { notch: number; n: number; x: Float32Array; y: Float32Array; thick: Float32Array; lit: Float32Array };
/** How thick the web must be to have strands: less than for clay, so that the thinnest threads are strands alone. */
const WOVEN_LEAST = 0;
const WOVEN = new WeakMap<Layer, Strands>();

function strandsOf(layer: Layer, cycle: Cycle, rails: RailState): Strands {
  let kept = WOVEN.get(layer);
  if (kept !== undefined && kept.notch === layer.notch) return kept;
  const n = Math.floor(cycle.goo.n / STRANDS.every);
  const P = STRANDS.points;
  if (kept === undefined) WOVEN.set(layer, (kept = { notch: -1, n, x: new Float32Array(n * P), y: new Float32Array(n * P), thick: new Float32Array(n * P), lit: new Float32Array(n * P) }));
  kept.notch = layer.notch;
  const middle = (P - 1) >> 1;
  for (let s = 0; s < n; s += 1) {
    // Each lies on a dot of the web and rides it, so it moves as the web does.
    const dot = s * STRANDS.every + (dealt(s, 1, 77) % STRANDS.every);
    const gx = rails.gooX[dot] * TOX - 0.5;
    const gy = rails.gooY[dot] * TOY - 0.5;
    const gone = rails.gooIn[dot] === 1;
    const at = s * P;
    for (let side = -1; side <= 1; side += 2) {
      let [x, y, ux, uy] = [gx, gy, 0, 0];
      for (let q = side < 0 ? 1 : 0; q <= middle; q += 1) {
        const i = at + middle + side * q;
        kept.x[i] = x;
        kept.y[i] = y;
        kept.thick[i] = gone ? -9 : readAt(layer.tall, x, y);
        const e = 0.8;
        // Which side of the thread it lies on: paler where the web climbs away from the upper left.
        kept.lit[i] = readAt(layer.tall, x + e, y + e) - readAt(layer.tall, x - e, y - e);
        wayAt(layer, x, y);
        const turn = ux === 0 && uy === 0 ? side : way.x * ux + way.y * uy < 0 ? -1 : 1;
        const [vx, vy] = [way.x * turn, way.y * turn];
        ux = ux === 0 && uy === 0 ? vx : ux * 0.4 + vx * 0.6;
        uy = uy === 0 && vx === ux ? vy : uy * 0.4 + vy * 0.6;
        const len = Math.sqrt(ux * ux + uy * uy) || 1;
        x += (ux / len) * STRANDS.step;
        y += (uy / len) * STRANDS.step;
      }
    }
  }
  return kept;
}

function drawWoven(pixels: Uint32Array, w: number, h: number, view: LayerView, layer: { now: Layer; was: Layer | null; over: number }, cycle: Cycle, rails: RailState, palette: Palette, ground: number, share: number, clock: number): void {
  const { now, was, over } = layer;
  const to = strandsOf(now, cycle, rails);
  const from = was === null ? null : WOVEN.get(was);
  const ease2 = from === undefined || from === null || from.notch !== was?.notch ? 1 : over;
  const P = STRANDS.points;
  const TONES = 5;
  const ash = mix(dye(palette, 'ash'), dye(palette, 'sepia-paper'), 0.45);
  const dusk = dye(palette, 'orchid');
  // Dull: the shaded side a dusk of the web's old violet, the lit side grey. None of them close a galaxy's light.
  const inks = Uint32Array.from({ length: TONES }, (_, t) => mix(ground, mix(dusk, ash, 0.55 + 0.45 * Math.min(1, t / 2)), 0.17 + (STRANDS.pale - 0.17) * (t / (TONES - 1)) ** 1.15));
  const { s } = view;
  const [ws, hs] = [W * s, H * s];
  const left = view.cx * s - w / 2;
  const top = view.cy * s - h / 2;
  const [perX, perY] = [s / TOX, s / TOY];
  const flow = clock / STRANDS.flow;
  // As many strands as there is room for: from far off they would run together into a patch.
  const close = ease((perX - 2) / 5);
  const room = share * (0.42 + 0.58 * close);
  for (let k = 0; k < to.n; k += 1) {
    const luck = dealt(k, 3, 91);
    const rank = (luck & 1023) / 1024;
    if (rank >= room) continue;
    const at = k * P;
    const middle = at + ((P - 1) >> 1);
    const heart = to.thick[middle] * ease2 + (ease2 < 1 && from ? from.thick[middle] * (1 - ease2) : 0);
    if (heart < WOVEN_LEAST) continue;
    // Where the web is thickest its dots are thickest too: fewer of them have a strand there, or it would be a solid patch.
    const spared = 1.15 / (1 + Math.exp(Math.min(3, heart) * 1.35) * 0.24);
    const own = ((luck >>> 10) & 1023) / 1024;
    // From far off only those along each thread's spine, where it is level from side to side: a few long lines a thread.
    const spine = Math.exp(-((to.lit[middle] * 4.5) ** 2));
    if (own > spared * (close + (1 - close) * spine)) continue;
    const reach = Math.min(1, 0.35 + 0.5 * heart + 0.4 * (1 - close)) * ((P - 1) / 2);
    const gap = 5 + ((luck >>> 20) & 7);
    const drawn = gap - 1.5 - ((luck >>> 23) & 1);
    const phase = ((luck >>> 24) & 255) / 10 + ((luck >>> 20) & 1 ? flow : -flow);
    let [px, py] = [NaN, NaN];
    for (let q = 0; q < P; q += 1) {
      const i = at + q;
      const off = Math.abs(q - (P - 1) / 2);
      if (off > reach) {
        px = NaN;
        continue;
      }
      let [x, y, thick, lit] = [to.x[i], to.y[i], to.thick[i], to.lit[i]];
      if (ease2 < 1 && from) {
        x = from.x[i] + (x - from.x[i] - GW * Math.round((x - from.x[i]) / GW)) * ease2;
        y = from.y[i] + (y - from.y[i] - GH * Math.round((y - from.y[i]) / GH)) * ease2;
        thick = from.thick[i] + (thick - from.thick[i]) * ease2;
        lit = from.lit[i] + (lit - from.lit[i]) * ease2;
      }
      const sx = fold((x + 0.5) * perX - left + ws / 2 - w / 2, ws) - ws / 2 + w / 2;
      const sy = fold((y + 0.5) * perY - top + hs / 2 - h / 2, hs) - hs / 2 + h / 2;
      const [ax, ay] = [px, py];
      [px, py] = [sx, sy];
      if (Number.isNaN(ax) || thick < WOVEN_LEAST || fold(q + phase, gap) > drawn) continue;
      if ((sx < 0 && ax < 0) || (sy < 0 && ay < 0) || (sx >= w && ax >= w) || (sy >= h && ay >= h) || Math.abs(sx - ax) > w / 2 || Math.abs(sy - ay) > h / 2) continue;
      // Paler on the lit side, and thinner-looking to its ends.
      const tone = (0.44 + 0.55 * close * Math.tanh(lit * 2.6) + 0.1 * Math.min(2, thick) + 0.2 * (1 - close)) * (1 - 0.6 * (off / reach) ** 2);
      const ink = inks[Math.max(0, Math.min(TONES - 1, Math.floor(tone * TONES)))];
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(sx - ax), Math.abs(sy - ay))));
      for (let j = 1; j <= steps; j += 1) {
        const X = Math.floor(ax + ((sx - ax) * j) / steps);
        const Y = Math.floor(ay + ((sy - ay) * j) / steps);
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const cell = Y * w + X;
        if (pixels[cell] === 0 || pixels[cell] === ground) pixels[cell] = ink;
      }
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
const MAP_TONES = 24;
let sheet = new Float32Array(0);
let about = new Float32Array(0);
let work = new Float32Array(0);
/** `a` run together over a square of `of` cells each way, into `out`. */
function boxed(a: Float32Array, out: Float32Array, tmp: Float32Array, w: number, h: number, of: number): void {
  const n = of * 2 + 1;
  for (let y = 0; y < h; y += 1) {
    const r = y * w;
    let sum = a[r] * (of + 1);
    for (let x = 1; x <= of; x += 1) sum += a[r + x];
    for (let x = 0; x < w; x += 1) {
      tmp[r + x] = sum / n;
      sum += a[r + Math.min(w - 1, x + of + 1)] - a[r + Math.max(0, x - of)];
    }
  }
  for (let x = 0; x < w; x += 1) {
    let sum = tmp[x] * (of + 1);
    for (let y = 1; y <= of; y += 1) sum += tmp[y * w + x];
    for (let y = 0; y < h; y += 1) {
      out[y * w + x] = sum / n;
      sum += tmp[Math.min(h - 1, y + of + 1) * w + x] - tmp[Math.max(0, y - of) * w + x];
    }
  }
}
let mapInks: { palette: Palette | null; ground: number; strength: number; inks: Uint32Array } = { palette: null, ground: -1, strength: -1, inks: new Uint32Array(0) };
function mapInksOf(palette: Palette, ground: number, strength: number): Uint32Array {
  if (mapInks.palette === palette && mapInks.ground === ground && mapInks.strength === strength) return mapInks.inks;
  const violet = mix(dye(palette, 'royal-blue'), dye(palette, 'orchid'), 0.55);
  const stops: [number, number, number][] = [[0, violet, 0], [0.3, violet, 0.3], [0.52, dye(palette, 'orchid'), 0.5], [0.72, dye(palette, 'salmon'), 0.66], [0.88, dye(palette, 'tangerine'), 0.8], [1, mix(dye(palette, 'tangerine'), dye(palette, 'daffodil'), 0.55), 0.95]];
  const inks = Uint32Array.from({ length: MAP_TONES }, (_, t) => {
    const u = t / (MAP_TONES - 1);
    let k = 0;
    while (k < stops.length - 2 && u > stops[k + 1][0]) k += 1;
    const [a, b] = [stops[k], stops[k + 1]];
    const v = (u - a[0]) / (b[0] - a[0]);
    return mix(ground, mix(a[1], b[1], v), (a[2] + (b[2] - a[2]) * v) * strength);
  });
  mapInks = { palette, ground, strength, inks };
  return inks;
}
/**
 * How thick the web is at every cell of a view, 0 to 1 along the map's scale (under 0: too thin to show): the thing itself, with no
 * colour. Whatever shows the web in its own way (another view of the same sky) starts from this. The buffer is lent until the next call.
 */
export function thicknessOf(w: number, h: number, view: LayerView, cycle: Cycle, rails: RailState): Float32Array {
  const { cols, rows } = cycle.goo;
  const { gooX, gooY, gooIn } = rails;
  if (sheet.length !== w * h) sheet = new Float32Array(w * h);
  else sheet.fill(0);
  const { s } = view;
  const [ws, hs] = [W * s, H * s];
  const [left, top] = [view.cx * s - w / 2, view.cy * s - h / 2];
  const { qx, qy } = cycle.goo;
  const [halfW, halfH] = [ws / 2 - w / 2, hs / 2 - h / 2];
  for (let r = 0; r < rows; r += 1) {
    const under = ((r + 1) % rows) * cols;
    for (let c = 0; c < cols; c += 1) {
      const a = r * cols + c;
      const b = c + 1 < cols ? a + 1 : a + 1 - cols;
      const d = under + c;
      const e = c + 1 < cols ? d + 1 : d + 1 - cols;
      if (gooIn[a] + gooIn[b] + gooIn[d] + gooIn[e] > 0) continue;
      const bx = near(gooX[b] - gooX[a], W) * s;
      const by = near(gooY[b] - gooY[a], H) * s;
      const dx = near(gooX[d] - gooX[a], W) * s;
      const dy = near(gooY[d] - gooY[a], H) * s;
      const ex = near(gooX[e] - gooX[a], W) * s;
      const ey = near(gooY[e] - gooY[a], H) * s;
      const ax = fold(gooX[a] * s - left + halfW, ws) - halfW;
      const ay = fold(gooY[a] * s - top + halfH, hs) - halfH;
      if (ax + Math.max(0, bx, dx, ex) < 0 || ax + Math.min(0, bx, dx, ex) >= w || ay + Math.max(0, by, dy, ey) < 0 || ay + Math.min(0, by, dy, ey) >= h) continue;
      // Its weight: what it covered when the sheet was flat, so that an even sheet is 1 a cell.
      const weight = 0.5 * Math.abs(near(qx[e] - qx[a], W) * near(qy[d] - qy[b], H) - near(qx[d] - qx[b], W) * near(qy[e] - qy[a], H)) * s * s;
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
          const x = fromX + stepX * (i + 0.5);
          const y = fromY + stepY * (i + 0.5);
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
  if (about.length !== w * h) [about, work] = [new Float32Array(w * h), new Float32Array(w * h)];
  for (let i = 0; i < sheet.length; i += 1) sheet[i] = sheet[i] <= 0.02 ? -5.6 : Math.log2(sheet[i]);
  boxed(sheet, about, work, w, h, 4);
  const span = MAP.full - MAP.thin;
  for (let i = 0; i < sheet.length; i += 1) sheet[i] = (sheet[i] + MAP.crisp * (sheet[i] - about[i]) - MAP.thin) / span;
  return sheet;
}

/** The map, coloured: `share` of its thickness shown (as it thins with the zoom, or lies under the clay), at `strength`. */
function drawMap(pixels: Uint32Array, w: number, h: number, view: LayerView, cycle: Cycle, rails: RailState, palette: Palette, ground: number, share: number, strength: number): void {
  const thick = thicknessOf(w, h, view, cycle, rails);
  const inks = mapInksOf(palette, ground, strength);
  const [dx0, dy0] = pinned(view);
  for (let y = 0, i = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1, i += 1) {
      if (pixels[i] !== 0 && pixels[i] !== ground) continue;
      const n = Math.floor(thick[i] * share * MAP_TONES + (BAYER4[(((y + dy0) & 3) << 2) | ((x + dx0) & 3)] + 0.5) / 16 - 0.5);
      if (n > 0) pixels[i] = inks[n >= MAP_TONES ? MAP_TONES - 1 : n];
    }
  }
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
export const fallsAt = (f: number): number => ease((f - 0.07) / 0.02) * (1 - ease((f - 0.25) / 0.05));

/** The web, behind all that is lit. `there`: how much of it this zoom shows (0 to 1). `clock`: ms, for the strands' gaps and the gas (it stands while SANDBOX is paused). `still`: reduced motion. `bare`: only where nothing at all is lit (the opening's own picture is never touched). `strength`: the map's one number. */
export function drawWeb(pixels: Uint32Array, w: number, h: number, view: LayerView, cycle: Cycle, rails: RailState, palette: Palette, ground: number, there: number, clock: number, still: boolean, bare = false, strength = MAP.natural): void {
  if (there <= 0) return;
  const layer = layerOf(cycle, rails);
  const solid = solidAt(rails.f) * there;
  if (solid > 0) drawBody(pixels, w, h, view, layer, palette, ground, solid, bare);
  if (WEB.look === 'map') drawMap(pixels, w, h, view, cycle, rails, palette, ground, there * (1 - 0.45 * solid), strength);
  // The strands never go: among the clay a few are left, the thin links between its pieces.
  else drawWoven(pixels, w, h, view, layer, cycle, rails, palette, ground, there * (1 - 0.6 * solid), still ? 0 : clock);
  const falls = fallsAt(rails.f) * there;
  if (falls > 0 && !still && !bare) drawFalls(pixels, w, h, view, layer.now, cycle, palette, ground, clock, falls);
}
