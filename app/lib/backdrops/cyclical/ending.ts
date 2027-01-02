import { WIDTH, widthAt } from './cosmology';
import { STILL_FROM } from './cycle';
import { ONE_CENTRE } from './ending-switch';
import { H, LAST_SWALLOW, W } from './rails';

/**
 * THE ONE CENTRE (the why: docs/cosmology.md, "The ending"): from the turn everything on the map falls to its heaviest hole, whose dark grows by what it takes.
 * The switch: `ending-switch.ts`, off; then nothing here is asked. Who takes what, and when: `drawing-in.ts`; where everything stands: `rails.ts` (`place`).
 *
 * It is the map's own gravity (`makePush` in `rails.ts`: a sheet that closes on itself), worked out for one mass:
 * - a mass draws everything in, and since the sheet is closed and even, what is left spreads out evenly meanwhile: the centre grows and all else expands round it;
 * - at the one place farthest from it, half the map away both ways, the pull is nothing: the dark closes round that place last.
 * The way a place goes depends on where it begins against the centre and on how much pull there has been (`drawn`), and on nothing else. So one table serves every universe.
 *
 * ONE_CENTRE's numbers are chosen, none is measured: `first`, the centre's share of everything at the turn; `pull`, how strong gravity is; `wide`, how far the dark reaches
 * once it holds everything (map widths, at the universe's first width); `light`, the most its edge can run (map widths a cycle, the same way);
 * `holds`, how near to another hole (in the holes' spacing) a thing has to be for that hole to keep hold of it once space spreads out round the centre: what is farther goes to the centre;
 * `meal`, how far round it a hole eats once more, in its last minute before the dark has it, as all about it is pressed together (`LAST_MEAL`, drawing-in.ts). They are set so that the last of
 * everything is in by `LAST_SWALLOW`, as it always was.
 *
 * Pure: no clock, no random, nothing drawn. Nothing is read as the file loads (`drawing-in.ts` says why).
 */

/** The table: a quarter of the map about the centre (the other three are its mirror images), and so many steps of pull. */
const [COLS, ROWS, STEPS, MOST] = [33, 17, 64, 1.1];
const NODES = COLS * ROWS;
/** And the finer one of when the dark is at each place. */
const [DATE_COLS, DATE_ROWS] = [97, 49];
const SERIES = 900;
type Law = {
  of: string;
  /** For each step and place: how much less far off it is then than at the turn, both squared (so that nothing is moved by the table's own coarseness: at the turn it is nothing; more than all of it: fallen in so long ago), and how far it has turned aside on its way. */
  off: Float64Array;
  turn: Float64Array;
  /** By even steps from the turn to POINT B: how much pull there has been, and how far the dark reaches. */
  drawn: Float64Array;
  reach: Float64Array;
  /** And how much of everything is in it, 0 to 1. */
  taken: Float64Array;
  /** When the dark is at each place, a share of the cycle after the turn. */
  date: Float64Array;
};
let law: Law | null = null;

/** The pull at a place, of a mass of 1 at the middle of a sheet that closes on itself (rows of its images, each summed whole), less that of its own even spread. */
function pullAt(x: number, y: number, out: [number, number]): void {
  const a = (2 * Math.PI * x) / W;
  const [sin, cos] = [Math.sin(a), Math.cos(a)];
  let [px, py] = [0, -y / (W * H)];
  for (let row = -2; row <= 2; row += 1) {
    const up = Math.exp((2 * Math.PI * (y + row * H)) / W);
    const down = 1 / up;
    const d = 2 * W * ((up + down) / 2 - cos);
    if (d < 1e-12) continue;
    px += sin / d;
    py += (up - down) / 2 / d;
  }
  out[0] = px;
  out[1] = py;
}

/** A table of the quarter read at a place in it, straight between its nodes. */
function readAt(table: Float64Array, from: number, x: number, y: number, cols = COLS, rows = ROWS): number {
  const u = Math.min(cols - 1, (x / (W / 2)) * (cols - 1));
  const v = Math.min(rows - 1, (y / (H / 2)) * (rows - 1));
  const c = Math.min(cols - 2, u | 0);
  const r = Math.min(rows - 2, v | 0);
  const [a, b] = [u - c, v - r];
  const k = from + r * cols + c;
  return (table[k] * (1 - a) + table[k + 1] * a) * (1 - b) + (table[k + cols] * (1 - a) + table[k + cols + 1] * a) * b;
}

function lawNow(): Law {
  const of = [ONE_CENTRE.first, ONE_CENTRE.pull, ONE_CENTRE.wide, ONE_CENTRE.light].join();
  if (law !== null && law.of === of) return law;
  const off = new Float64Array((STEPS + 1) * NODES);
  const turn = new Float64Array((STEPS + 1) * NODES);
  const step = (MOST * W * H) / STEPS;
  const [here, half]: [number, number][] = [[0, 0], [0, 0]];
  for (let i = 0; i < NODES; i += 1) {
    const [x0, y0] = [((i % COLS) / (COLS - 1)) * (W / 2), (Math.floor(i / COLS) / (ROWS - 1)) * (H / 2)];
    const was = Math.atan2(y0, x0);
    let [x, y, far] = [x0, y0, x0 * x0 + y0 * y0];
    let aside = 0;
    for (let k = 0; k <= STEPS; k += 1) {
      off[k * NODES + i] = far - (x0 * x0 + y0 * y0);
      turn[k * NODES + i] = aside;
      for (let left = step; left > 0; ) {
        // (Near the centre a fall is the plain one: the square of how far off it is goes down evenly. So it goes on past the centre, and the table stays smooth there.)
        if (far < step) {
          far -= left / Math.PI;
          break;
        }
        const dt = Math.min(left, far * 0.6);
        pullAt(x, y, here);
        pullAt(x - (here[0] * dt) / 2, y - (here[1] * dt) / 2, half);
        x -= half[0] * dt;
        y -= half[1] * dt;
        far = x * x + y * y;
        aside = Math.atan2(y, x) - was;
        left -= dt;
      }
    }
  }
  const made: Law = { of, off, turn, drawn: new Float64Array(SERIES + 1), reach: new Float64Array(SERIES + 1), taken: new Float64Array(SERIES + 1), date: new Float64Array(DATE_COLS * DATE_ROWS) };
  // How much has gone in, by places spread evenly.
  const [wide, tall] = [48, 24];
  const start = Float64Array.from({ length: wide * tall * 2 }, (_, j) => ((j % 2 === 0 ? ((j >> 1) % wide) + 0.5 : Math.floor((j >> 1) / wide) + 0.5) / (j % 2 === 0 ? wide : tall)) * (j % 2 === 0 ? W / 2 : H / 2));
  const inside = (drawn: number, reach: number): number => {
    let n = 0;
    for (let j = 0; j < start.length; j += 2) {
      const from = offAt(made, drawn, start[j], start[j + 1]);
      // (Soft by about a place's own width, so that the sum does not go by jerks.)
      n += Math.min(1, Math.max(0, (reach * reach - from) / (0.02 * Math.max(reach, 0.02)) + 0.5));
    }
    return n / (wide * tall);
  };
  const dt = (STILL_FROM - WIDTH.turn) / SERIES;
  let [drawn, reach, taken] = [0, 0, 0];
  for (let k = 1; k <= SERIES; k += 1) {
    const width = widthAt(WIDTH.turn + (k - 0.5) * dt);
    const mass = ONE_CENTRE.first + (1 - ONE_CENTRE.first) * taken;
    // (As every distance shrinks everything falls sooner: the clock of `FALL.power`, drawing-in.ts.)
    drawn = Math.min(MOST - 1e-6, drawn + ONE_CENTRE.pull * mass * width ** -1.5 * dt);
    reach = Math.min(Math.max(reach, (ONE_CENTRE.wide * mass) / width), reach + (ONE_CENTRE.light / width) * dt);
    if (k % 3 === 0) taken = Math.max(taken, inside(drawn, reach));
    made.drawn[k] = drawn;
    made.reach[k] = reach;
    made.taken[k] = taken;
  }
  for (let i = 0; i < DATE_COLS * DATE_ROWS; i += 1) {
    const [x, y] = [((i % DATE_COLS) / (DATE_COLS - 1)) * (W / 2), (Math.floor(i / DATE_COLS) / (DATE_ROWS - 1)) * (H / 2)];
    let [lo, hi] = [0, SERIES];
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (offAt(made, made.drawn[mid], x, y) <= made.reach[mid] ** 2) hi = mid;
      else lo = mid;
    }
    made.date[i] = Math.min(hi * dt, LAST_SWALLOW - WIDTH.turn);
  }
  law = made;
  return made;
}
/** How far off (squared) a place of the quarter is once there has been so much pull. */
function offAt({ off }: Law, drawn: number, x: number, y: number): number {
  const u = (drawn / MOST) * STEPS;
  const k = Math.min(STEPS - 1, u | 0);
  const a = readAt(off, k * NODES, x, y);
  return x * x + y * y + a + (readAt(off, (k + 1) * NODES, x, y) - a) * (u - k);
}
const along = (series: Float64Array, f: number): number => {
  const u = Math.min(1, Math.max(0, (f - WIDTH.turn) / (STILL_FROM - WIDTH.turn))) * SERIES;
  const k = Math.min(SERIES - 1, u | 0);
  return series[k] + (series[k + 1] - series[k]) * (u - k);
};

/** Whether anything falls to the centre at `f`, where the switch is on. */
export const falling = (f: number): boolean => f > WIDTH.turn && f < STILL_FROM;
/** How far the dark reaches from the centre at `f`, in map widths: 0 to the turn. */
export const reachAt = (f: number): number => (f <= WIDTH.turn ? 0 : along(lawNow().reach, f));
/** How much of everything is in the dark at `f`, 0 to 1. */
export const takenAt = (f: number): number => (f <= WIDTH.turn ? 0 : along(lawNow().taken, f));
/** When the dark is at what stood (`dx`, `dy`) off the centre at the turn, the short way round: a share of the cycle. */
export const centreDate = (dx: number, dy: number): number => WIDTH.turn + readAt(lawNow().date, 0, Math.abs(dx), Math.abs(dy), DATE_COLS, DATE_ROWS);

/** Where everything falls to at one moment: the table of that moment alone, and the centre. */
export type Flow = { f: number; of: string; off: Float64Array; turn: Float64Array };
const FLOWS: Flow[] = [];
let oldest = 0;
/** The flow at `f`. (The last few are kept: the web's threads are laid for moments of their own.) */
export function flowAt(f: number): Flow {
  const made = lawNow();
  for (const flow of FLOWS) if (flow.f === f && flow.of === made.of) return flow;
  const flow: Flow = FLOWS.length < 4 ? { f, of: made.of, off: new Float64Array(NODES), turn: new Float64Array(NODES) } : FLOWS[oldest];
  if (FLOWS.length < 4) FLOWS.push(flow);
  else oldest = (oldest + 1) % FLOWS.length;
  const u = (along(made.drawn, f) / MOST) * STEPS;
  const k = Math.min(STEPS - 1, u | 0);
  for (let i = 0; i < NODES; i += 1) {
    const [a, b] = [k * NODES + i, (k + 1) * NODES + i];
    flow.off[i] = made.off[a] + (made.off[b] - made.off[a]) * (u - k);
    flow.turn[i] = made.turn[a] + (made.turn[b] - made.turn[a]) * (u - k);
  }
  flow.f = f;
  flow.of = made.of;
  return flow;
}
/** Where a place has fallen to, into `FELL`: (`x`, `y`) at the turn, the centre at (`cx`, `cy`). On the map, or up to half of it past its edge. */
export const FELL = { x: 0, y: 0 };
export function fallTo(flow: Flow, cx: number, cy: number, x: number, y: number): void {
  let dx = x - cx;
  let dy = y - cy;
  dx -= W * Math.round(dx / W);
  dy -= H * Math.round(dy / H);
  const far = dx * dx + dy * dy;
  const off = far + readAt(flow.off, 0, Math.abs(dx), Math.abs(dy));
  if (!(off > 0) || far === 0) {
    FELL.x = cx;
    FELL.y = cy;
    return;
  }
  const part = Math.sqrt(off / far);
  // (The same turn aside in each quarter, seen in its mirror. It is small: no sine is needed.)
  const aside = readAt(flow.turn, 0, Math.abs(dx), Math.abs(dy)) * (dx * dy < 0 ? -1 : 1);
  const keep = part / Math.sqrt(1 + aside * aside);
  FELL.x = cx + (dx - dy * aside) * keep;
  FELL.y = cy + (dy + dx * aside) * keep;
}
/** `fallTo` for every `parts`-th place from `part`, in place, each within the map before and after. (The same sum, its steps laid open: it is asked for 26,000 places a picture.) */
export function fallMany({ off, turn }: Flow, cx: number, cy: number, xs: Float32Array, ys: Float32Array, part: number, parts: number): void {
  const [perX, perY] = [(COLS - 1) / (W / 2), (ROWS - 1) / (H / 2)];
  for (let i = part; i < xs.length; i += parts) {
    let dx = xs[i] - cx;
    let dy = ys[i] - cy;
    dx = dx > W / 2 ? dx - W : dx < -W / 2 ? dx + W : dx;
    dy = dy > H / 2 ? dy - H : dy < -H / 2 ? dy + H : dy;
    const u = (dx < 0 ? -dx : dx) * perX;
    const v = (dy < 0 ? -dy : dy) * perY;
    let c = u | 0;
    let r = v | 0;
    if (c > COLS - 2) c = COLS - 2;
    if (r > ROWS - 2) r = ROWS - 2;
    const a = u - c;
    const b = v - r;
    const [k00, k10, k01, k11] = [(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b];
    const k = r * COLS + c;
    const far = dx * dx + dy * dy;
    const left = far + off[k] * k00 + off[k + 1] * k10 + off[k + COLS] * k01 + off[k + COLS + 1] * k11;
    let x = cx;
    let y = cy;
    if (left > 0 && far > 0) {
      const own = turn[k] * k00 + turn[k + 1] * k10 + turn[k + COLS] * k01 + turn[k + COLS + 1] * k11;
      const aside = dx * dy < 0 ? -own : own;
      const keep = Math.sqrt(left / (far * (1 + aside * aside)));
      x += (dx - dy * aside) * keep;
      y += (dy + dx * aside) * keep;
    }
    xs[i] = x < 0 ? x + W : x >= W ? x - W : x;
    ys[i] = y < 0 ? y + H : y >= H ? y - H : y;
  }
}

/**
 * THE VIEW (chosen: it is where one looks from, and no law). Who has moved nothing has the centre brought to the middle, and sees the dark grow there. Then the view goes out ahead of the dark's edge and in to
 * what is left, so that the dark stands on ONE side; last of all it is at the place farthest off, and the dark comes round from behind and closes. On a map that goes round a dark seen whole shows at either border
 * once it is wider than half of it: nearer than that one sees one edge.
 * The whole map (key W) stands still, by its own rule (`survey.ts`, IT STAYS): there the dark grows wherever its hole lies.
 */
const MIDDLE_BY = 40.5 / 60;
const AHEAD = { from: 42.4 / 60, to: 45 / 60, /** How far ahead of the edge the middle is, in half widths of the picture: less and less, so that the dark gains on whoever looks. */ by: 0.56, less: 0.34, lessFrom: 45 / 60, lessTo: 48.4 / 60 };
const NEARER = { first: 0.65, from: 42.4 / 60, to: 45.6 / 60, then: 0.3, on: 47 / 60, last: 49.6 / 60 };
const gentle = (u: number): number => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};
/** How many times nearer than the whole map the resting view is at `f`. */
export const nearerAt = (f: number): number => (falling(f) ? 1 + NEARER.first * gentle((f - NEARER.from) / (NEARER.to - NEARER.from)) + NEARER.then * gentle((f - NEARER.on) / (NEARER.last - NEARER.on)) : 1);
/** How far the view's middle has gone at `f` from the map's own, with the centre at (`cx`, `cy`). */
export function slidAt(f: number, cx: number, cy: number): { x: number; y: number } {
  if (!falling(f)) return { x: 0, y: 0 };
  const there = gentle((f - WIDTH.turn) / (MIDDLE_BY - WIDTH.turn));
  const reach = reachAt(f);
  const on = Math.min(W / 2, (reach + ((AHEAD.by - AHEAD.less * gentle((f - AHEAD.lessFrom) / (AHEAD.lessTo - AHEAD.lessFrom))) * W) / 2 / nearerAt(f)) * gentle((f - AHEAD.from) / (AHEAD.to - AHEAD.from)));
  // (Up or down to the last place only as the dark is about to close on itself.)
  const down = (H / 2) * gentle((reach - 0.24) / 0.15);
  const [x, y] = [cx - W / 2, cy - H / 2];
  return { x: x * there + on, y: y * there + (y > 0 ? -down : down) };
}
