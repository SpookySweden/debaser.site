import { dye, mix, pixel, type Palette } from '../engine';
import { SEEING } from '../seeing/layers';
import { ease } from './cycle';
import { CLAY, curve, layerOf, SIGNS, type LayerView } from './darkweb';
import { GH, GW, H, W, type Cycle, type HolePlaces, type RailState } from './rails';

/**
 * THE WEB AS CLAY (Luke, 2026-12-22, of how the web should be drawn where it is the story: "A: dull solid body"; of how much:
 * "sometimes like in the dark ages etc, presented as shown"; and the same evening, of finer things laid over the map: "too messy
 * visually"). The dark layer (`darkweb.ts`) as one quiet, dull, round body with a lit side and a shaded one and nothing else on it:
 * no speckle, and the dark between it left empty. Only in the dark ages (`CLAY`): it comes up at the knots as the opening's last
 * colours go and runs out along the threads; as the first suns light, it draws back along the threads into its knots and is gone, and the filaments
 * (`darkmatter.ts`), drawn after it and only beside it, are what is left. They stay to the end of the hour (his choice).
 *
 * Nothing of it is kept from one picture to the next but how far it has come up after a jump: at rest and dragged it is the same
 * picture. Its height is worked out at knots a little apart and run straight between them, and cells are looked at only where there is some.
 */

/** How much of the web is clay at a moment, 0 to 1. */
export function solidAt(f: number): number {
  if (f <= CLAY.from || f >= CLAY.gone) return 0;
  return f < CLAY.full ? ease((f - CLAY.from) / (CLAY.full - CLAY.from)) : f <= CLAY.hold ? 1 : 1 - ease((f - CLAY.hold) / (CLAY.gone - CLAY.hold));
}

/**
 * `least`: how thick the web must be to be body when all of it is (a logarithm). `round`: how round its sides are. `tones`: in how many steps it is shaded (many and undithered: smooth); `bright`: how far up them its light goes.
 * `apart`: how far apart the knots may be, in squares of the layer (over about one, its thinnest threads grow corners).
 */
export const BODY = { least: 0.27, round: 1.05, tones: 40, bright: 1.057, apart: 1.05 };
/** Under this much of it, it can wait for its shape to be made a slice a picture; and by how much a picture it comes up once there is one, after a jump. */
const WAITS = { under: 0.1, rises: 0.05 };

const BLACK = pixel(0, 0, 0);
const luma = (p: number): number => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);

let inks: { palette: Palette | null; ground: number; of: Uint32Array; coat: number } = { palette: null, ground: -1, of: new Uint32Array(0), coat: 0 };
/** Its shades, the darkest first. `coat`: gas as bright as this or less, not yet burning, lies in it and is not seen; what shines is. */
function inksOf(palette: Palette, ground: number): typeof inks {
  if (inks.palette === palette && inks.ground === ground && inks.of.length === BODY.tones) return inks;
  const ash = dye(palette, 'ash');
  const pale = dye(palette, 'sepia-paper');
  const main = [mix(ground, BLACK, 0.8), mix(ground, BLACK, 0.25), mix(ground, ash, 0.14), mix(ground, ash, 0.27), mix(ground, ash, 0.42), mix(ground, ash, 0.6), mix(ground, mix(ash, pale, 0.45), 0.72), mix(ground, pale, 0.78)];
  const of = new Uint32Array(BODY.tones);
  for (let t = 0; t < BODY.tones; t += 1) {
    const at = (t / (BODY.tones - 1)) * (main.length - 1);
    const n = Math.min(main.length - 2, Math.floor(at));
    of[t] = mix(main[n], main[n + 1], at - n);
  }
  inks = { palette, ground, of, coat: luma(mix(BLACK, dye(palette, 'light-blue'), 0.75)) };
  return inks;
}

/** How far it has come up since there was a shape for it (0 to 1), and the step (`tick`) and the layer it was last drawn in: one step drawn twice is one picture. */
type Risen = { tick: number; layer: ReturnType<typeof layerOf> | null; now: number };
const RISEN = new WeakMap<object, Risen>();

/** The layer's lattice along one row of the screen, and at that row's knots: the height, and its slopes across and down. */
let column = new Float64Array(0);
let columnFall = new Float64Array(0);
let shares = new Float64Array(0);
let places = new Int32Array(0);
type Row = { up: Float32Array; slope: Float32Array; fall: Float32Array };
const newRow = (n: number): Row => ({ up: new Float32Array(n), slope: new Float32Array(n), fall: new Float32Array(n) });
let edges: [Row, Row] = [newRow(0), newRow(0)];

/**
 * The clay, laid under the filaments. `there`: how much of it this zoom shows. `floor`: the opening's own bare floor while its colours thin: then it comes
 * in only where they have already gone, so that not one of their cells is touched (`only`). Returns the cells it is seen in.
 */
export function drawClay(pixels: Uint32Array, w: number, h: number, view: LayerView, cycle: Cycle & HolePlaces, rails: RailState, palette: Palette, ground: number, there: number, only: boolean, floor: number): number {
  // (Its light and its warmth are none: it isn't in GASES or HEAT. A little before it first shows its shape is begun, so that no picture has to wait for it.)
  if (!SIGNS.clay || SEEING.layer === 'gases' || SEEING.layer === 'heat' || rails.f < CLAY.from - 0.01 || rails.f >= CLAY.gone) return 0;
  const aim = solidAt(rails.f) * there;
  let risen = RISEN.get(cycle);
  if (risen === undefined) RISEN.set(cycle, (risen = { tick: NaN, layer: null, now: 1 }));
  if (view.tick !== risen.tick) {
    // (After a jump from where there is no clay, the layer may still be one with no shape for it.)
    const layer = layerOf(cycle, rails, aim < WAITS.under);
    const has = layer !== null && layer.now.top > 0;
    Object.assign(risen, { tick: view.tick, layer: has ? layer : null, now: has ? Math.min(1, risen.now + WAITS.rises) : 0 });
  }
  const { layer } = risen;
  const solid = aim * risen.now;
  if (layer === null || solid <= 0) return 0;

  const { now, over } = layer;
  const was = layer.was !== null && layer.was.top > 0 ? layer.was : now;
  const top = now.top * over + was.top * (1 - over);
  // Coming, it comes up at the knots first and runs out along the threads; going, it goes back the way it came.
  const least = top + (BODY.least - top) * Math.sqrt(solid);
  const { of: tones, coat } = inksOf(palette, ground);
  const most = tones.length - 1;
  const shades = most * BODY.bright;
  const [toX, toY] = [GW / W, GH / H];
  const step = toX / view.s;
  let apart = 8;
  while (apart > 1 && apart * step > BODY.apart) apart /= 2;
  const knots = Math.ceil(w / apart) + 1;
  const fromX = (view.cx + (0.5 - w / 2) / view.s) * toX - 0.5;
  const first = Math.floor(fromX) - 1;
  const across = Math.floor(fromX + step * apart * (knots - 1)) + 3 - first;
  if (column.length < across) [column, columnFall] = [new Float64Array(across), new Float64Array(across)];
  if (places.length < knots) {
    [places, shares] = [new Int32Array(knots), new Float64Array(knots * 8)];
    edges = [newRow(knots), newRow(knots)];
  }
  const c = new Float64Array(4);
  const e = new Float64Array(4);
  for (let n = 0; n < knots; n += 1) {
    const g = fromX + step * apart * n - first;
    places[n] = Math.floor(g) - 1;
    curve(g - Math.floor(g), c);
    slopes(g - Math.floor(g), e);
    for (let j = 0; j < 4; j += 1) {
      shares[n * 8 + j] = c[j];
      shares[n * 8 + 4 + j] = e[j];
    }
  }
  const [mine, theirs] = [over, 1 - over];
  const rowAt = (y: number, out: Row): void => {
    const gy = (view.cy + (y + 0.5 - h / 2) / view.s) * toY - 0.5;
    const iy = Math.floor(gy);
    curve(gy - iy, c);
    slopes(gy - iy, e);
    const [r0, r1, r2, r3] = [-1, 0, 1, 2].map((j) => ((iy + j) & (GH - 1)) * GW);
    for (let q = 0; q < across; q += 1) {
      const x = (first + q) & (GW - 1);
      const t0 = now.tall[r0 + x] * mine + was.tall[r0 + x] * theirs;
      const t1 = now.tall[r1 + x] * mine + was.tall[r1 + x] * theirs;
      const t2 = now.tall[r2 + x] * mine + was.tall[r2 + x] * theirs;
      const t3 = now.tall[r3 + x] * mine + was.tall[r3 + x] * theirs;
      column[q] = t0 * c[0] + t1 * c[1] + t2 * c[2] + t3 * c[3] - least;
      columnFall[q] = t0 * e[0] + t1 * e[1] + t2 * e[2] + t3 * e[3];
    }
    const { up, slope, fall } = out;
    for (let n = 0, k = 0; n < knots; n += 1, k += 8) {
      const q = places[n];
      up[n] = column[q] * shares[k] + column[q + 1] * shares[k + 1] + column[q + 2] * shares[k + 2] + column[q + 3] * shares[k + 3];
      slope[n] = column[q] * shares[k + 4] + column[q + 1] * shares[k + 5] + column[q + 2] * shares[k + 6] + column[q + 3] * shares[k + 7];
      fall[n] = columnFall[q] * shares[k] + columnFall[q + 1] * shares[k + 1] + columnFall[q + 2] * shares[k + 2] + columnFall[q + 3] * shares[k + 3];
    }
  };

  let lit = 0;
  let [head, foot] = edges;
  rowAt(0, head);
  for (let strip = 0; strip < h; strip += apart) {
    rowAt(strip + apart, foot);
    const { up: up0, slope: slope0, fall: fall0 } = head;
    const { up: up1, slope: slope1, fall: fall1 } = foot;
    const rows = Math.min(h - strip, apart);
    for (let n = 0; n < knots - 1; n += 1) {
      if (up0[n] <= 0 && up0[n + 1] <= 0 && up1[n] <= 0 && up1[n + 1] <= 0) continue;
      const from = n * apart;
      const many = Math.min(w - from, apart);
      for (let j = 0; j < rows; j += 1) {
        const b = j / apart;
        const a = 1 - b;
        let up = up0[n] * a + up1[n] * b;
        let slope = slope0[n] * a + slope1[n] * b;
        let fall = fall0[n] * a + fall1[n] * b;
        const goUp = (up0[n + 1] * a + up1[n + 1] * b - up) / apart;
        const goSlope = (slope0[n + 1] * a + slope1[n + 1] * b - slope) / apart;
        const goFall = (fall0[n + 1] * a + fall1[n + 1] * b - fall) / apart;
        const row = (strip + j) * w + from;
        for (let i = row; i < row + many; i += 1, up += goUp, slope += goSlope, fall += goFall) {
          if (up <= 0) continue;
          const had = pixels[i];
          if (had !== 0 && had !== ground && had !== floor && (only || luma(had) > coat)) continue;
          // Its height is the root of how far it is over the least, so that its sides stand straight up at its edge and it is round, like a drop.
          const lean = BODY.round / (Math.sqrt(up) + 0.05);
          const nx = -slope * lean;
          const ny = -fall * lean;
          const flat = 1 / Math.sqrt(nx * nx + ny * ny + 1);
          const faces = (0.55 - 0.56 * nx - 0.62 * ny) * flat;
          // The side it is lit on, a little light from all round, its heights paler and its edge a little darker.
          const light = 0.08 + (faces > 0 ? 0.84 * faces : 0) + 0.1 * (up < 1.4 ? up : 1.4) + 0.08 * flat;
          pixels[i] = tones[Math.min(most, Math.max(0, light * shades + 0.5)) | 0];
          lit += 1;
        }
      }
    }
    [head, foot] = [foot, head];
  }
  return lit;
}

/** The slope of `curve`'s four shares. */
function slopes(t: number, out: Float64Array): void {
  const u = 1 - t;
  out[0] = (-u * u) / 2;
  out[1] = (3 * t * t - 4 * t) / 2;
  out[2] = (-3 * u * u + 4 * u) / 2;
  out[3] = (t * t) / 2;
}
