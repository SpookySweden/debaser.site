import type { ClothWay } from './cloth-file';

/**
 * THE APPROACH, the hand: the film's road as a rail the wheel moves along, and a drag that goes AROUND the rope. Both have
 * weight; nothing stands still at the film's own rows, for the wheel moves by how far the picture moves, not by the film's clock.
 */
export type V3 = [number, number, number];
export type ClothView = {
  /** The eye, in map widths; its right, its down, its ahead. */
  eye: V3;
  r: V3;
  d: V3;
  a: V3;
  /** The picture's width at what one goes to, in map widths. */
  wide: number;
  lens: number;
  /** The depth whose inks are used. */
  ink: number;
};

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const plus = (a: V3, b: V3, x: number): V3 => [a[0] + b[0] * x, a[1] + b[1] * x, a[2] + b[2] * x];
const unit = (a: V3): V3 => { const n = Math.hypot(a[0], a[1], a[2]); return [a[0] / n, a[1] / n, a[2] / n]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The last second of the film that step 1 goes to. */
export const END = 9.5;

/** The eye at a second of the film, gone so many degrees farther round the rope. */
export function viewAt(way: ClothWay, second: number, round = 0): ClothView {
  const at = Math.max(0, Math.min(way.way.length - 1.001, second * way.rows));
  const n = Math.floor(at);
  const x = at - n;
  const row = way.way[n].map((v, c) => v + (way.way[n + 1][c] - v) * x);
  const t = unit([row[3], row[4], row[5]]);
  const turned = ((row[8] + round) * Math.PI) / 180;
  let o: V3 = [0, 1, 2].map((c) => way.et[c] * Math.cos(turned) + way.en[c] * Math.sin(turned)) as V3;
  o = unit(plus(o, t, -dot(o, t)));
  const look = (row[7] * Math.PI) / 180;
  const a = unit(plus([t[0] * Math.cos(look), t[1] * Math.cos(look), t[2] * Math.cos(look)], o, -Math.sin(look)));
  const back: V3 = [-o[0], -o[1], -o[2]];
  const r = unit(plus(back, a, -dot(back, a)));
  const d = cross(a, r);
  const lean = (way.lean * Math.PI) / 180;
  const turn = (p: V3, q: V3, s: number): V3 => plus([p[0] * Math.cos(lean), p[1] * Math.cos(lean), p[2] * Math.cos(lean)], q, s * Math.sin(lean));
  return { eye: plus([row[0], row[1], row[2]], o, row[6]), r: turn(r, d, 1), d: turn(d, r, -1), a, wide: row[9] / way.lens, lens: way.lens, ink: row[10] };
}

/** How far the picture has moved by each row of the way: what the wheel counts in. */
function travelled(way: ClothWay): Float64Array {
  const rows = Math.round(END * way.rows) + 1;
  const far = new Float64Array(rows);
  let was = viewAt(way, 0);
  for (let n = 1; n < rows; n += 1) {
    const now = viewAt(way, n / way.rows);
    const moved = Math.hypot(now.eye[0] - was.eye[0], now.eye[1] - was.eye[1], now.eye[2] - was.eye[2]) / (now.wide * now.lens);
    far[n] = far[n - 1] + Math.max(1e-6, Math.hypot(moved, Math.acos(Math.min(1, dot(now.a, was.a)))));
    was = now;
  }
  return far;
}

/** One notch of the wheel, in how far the picture moves; seconds until the eye has all but caught up with the hand. */
const NOTCH = 0.12;
const WEIGHT = 0.16;
const WEIGHT_ROUND = 0.07;
/** Degrees round the rope for a drag across the whole picture's height; how long a thrown drag runs on, in seconds. */
const TURN = 150;
const THROW = 0.35;

/** Something heavy drawn towards a goal, never past it: the same wherever it is cut into pictures. */
class Heavy {
  at = 0;
  goal = 0;
  speed = 0;
  constructor(private readonly weight: number) {}
  go(seconds: number): void {
    const w = 1 / this.weight;
    const e = Math.exp(-w * seconds);
    const off = this.at - this.goal;
    const c = (this.speed + w * off) * seconds;
    this.at = this.goal + (off + c) * e;
    this.speed = (this.speed - w * c) * e;
    if (Math.abs(this.at - this.goal) < 1e-6 && Math.abs(this.speed) < 1e-5) { this.at = this.goal; this.speed = 0; }
  }
}

export class ClothHand {
  private readonly far: Float64Array;
  private readonly along = new Heavy(WEIGHT);
  private readonly about = new Heavy(WEIGHT_ROUND);
  /** Which way a drag goes: settled by its first few dots. */
  private held: { x: number; y: number; across: boolean | null; speed: number; when: number } | null = null;

  constructor(private readonly way: ClothWay) { this.far = travelled(way); }

  /** The wheel: so many dots of it (100 is a notch), inwards when it turns away from the hand. */
  wheel(deltaY: number): void {
    const most = this.far[this.far.length - 1];
    this.along.goal = Math.max(0, Math.min(most, this.along.goal - (deltaY / 100) * NOTCH));
  }

  /** So many degrees farther round the rope (the arrow keys). */
  turn(degrees: number): void { this.about.goal += degrees; }

  press(x: number, y: number, when: number): void { this.held = { x, y, across: null, speed: 0, when }; this.about.goal = this.about.at; }

  /** The hand at `x`, `y`, both as parts of the picture's height. */
  drag(x: number, y: number, when: number): void {
    const h = this.held;
    if (h === null) return;
    const dx = x - h.x;
    const dy = y - h.y;
    if (h.across === null) { if (Math.hypot(dx, dy) < 0.006) return; h.across = Math.abs(dx) > Math.abs(dy); }
    const by = (h.across ? dx : dy) * TURN;
    const seconds = Math.max(0.001, (when - h.when) / 1000);
    h.speed += (by / seconds - h.speed) * Math.min(1, seconds / 0.05);
    this.about.goal += by;
    h.x = x; h.y = y; h.when = when;
  }

  release(when: number): void {
    const h = this.held;
    this.held = null;
    if (h !== null && when - h.when < 80) this.about.goal += Math.max(-90, Math.min(90, h.speed * THROW));
  }

  /** So many seconds later. True while anything moves. */
  go(seconds: number): boolean {
    this.along.go(seconds);
    this.about.go(seconds);
    return this.along.speed !== 0 || this.about.speed !== 0;
  }

  /** Straight to a second of the film (pictures and checks). */
  put(second: number, round = 0): void {
    const at = Math.max(0, Math.min(this.far.length - 1, second * this.way.rows));
    const n = Math.min(this.far.length - 2, Math.floor(at));
    this.along.at = this.along.goal = this.far[n] + (this.far[n + 1] - this.far[n]) * (at - n);
    this.about.at = this.about.goal = round;
    this.along.speed = this.about.speed = 0;
  }

  /** The film's second the eye is at. */
  get second(): number {
    const far = this.far;
    let low = 0;
    let high = far.length - 1;
    while (high - low > 1) { const mid = (low + high) >> 1; if (far[mid] <= this.along.at) low = mid; else high = mid; }
    return (low + Math.max(0, Math.min(1, (this.along.at - far[low]) / (far[high] - far[low])))) / this.way.rows;
  }

  get round(): number { return this.about.at; }

  get view(): ClothView { return viewAt(this.way, this.second, this.about.at); }
}
