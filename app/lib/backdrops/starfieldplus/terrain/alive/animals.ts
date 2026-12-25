/**
 * ALIVE: EACH ANIMAL HAS ITS PLACE BY A SUM, out of its number and the time: nothing is kept, so everybody sees the same one step aside. All live the herd's day (`planOf`), each a little after the one before it: so they go in a line and none jumps.
 * No figures: what is told of an animal is where it is, which way its body lies, and whether it looks up.
 */
import { hash32 } from '../noise';
import { LAWS } from './laws';
import { N } from './land';
import { cellsOn, metresOn, wave, type Here, type Marks, type Spot } from './marks';
import { DOES, planOf, type Step, type Year } from './year';

/** Metres (the piece's own net, `metresOn`), the way its body lies (a unit way there), what it does, whether its head is up. */
export type Animal = { x: number; y: number; wx: number; wy: number; does: number; up: boolean };
/** Behind the one before it on the way (metres); between two at the water; between two that graze or rest (their places lie in a net so wide, so none stands in another). */
const BEHIND = 3, BESIDE = 1.5, ROOM = 5, LYING = 3.2, TRUNK = 0.75;
/** So many drink at once. */
const FRONT = 24;
type Way = { p: Float64Array; long: number };
const part = (a: number, b: number, c: number): number => hash32(a, b, c) / 4294967296;

export class Herding {
  private readonly plans = new Map<number, Step[]>();
  private readonly ways = new Map<readonly number[], Way>();
  /** `here`: the ground as it is drawn, so that none stands in a trunk or in deep water; not told: nobody looks so closely. */
  constructor(readonly M: Marks, readonly Y: Year, readonly here: Here | null = null) {}
  private plan(day: number): Step[] { let p = this.plans.get(day); if (p === undefined) { if (this.plans.size > 4) { this.plans.clear(); this.ways.clear(); } p = planOf(this.M.L, this.Y, day); this.plans.set(day, p); } return p; }
  private way(cells: readonly number[]): Way { let w = this.ways.get(cells); if (w === undefined) { const p: number[] = []; let long = 0; for (let k = 1; k < cells.length; k += 1) for (let s = k === 1 ? 0 : 1; s <= 8; s += 1) { const [x, y] = this.M.curve(cells[k - 1], cells[k], s / 8), n = p.length; if (n > 0) long += Math.hypot(x - p[n - 3], y - p[n - 2]); p.push(x, y, long); } w = { p: Float64Array.from(p), long }; this.ways.set(cells, w); } return w; }
  private onWay(w: Way, far: number): [number, number, number, number] { const { p } = w; let a = 0, b = p.length / 3 - 1; while (b - a > 1) { const m = (a + b) >> 1; if (p[m * 3 + 2] <= far) a = m; else b = m; } const l = p[b * 3 + 2] - p[a * 3 + 2] || 1, t = Math.max(0, Math.min(1, (far - p[a * 3 + 2]) / l)), dx = p[b * 3] - p[a * 3], dy = p[b * 3 + 1] - p[a * 3 + 1], d = Math.hypot(dx, dy) || 1; return [p[a * 3] + dx * t, p[a * 3 + 1] + dy * t, dx / d, dy / d]; }
  /** Where a step begins and ends for all of them: the last place of the way that leads there. */
  private door(cell: number): [number, number] { const s = this.M.spots.get(cell); return s === undefined ? this.M.curve(cell, cell, 0) : metresOn(this.M.net, s.u, s.v); }
  /** Out of a trunk's way: whoever comes nearer than its own half breadth is that much aside of it. */
  private clear(x: number, y: number): [number, number] { const o = this.here === null ? null : (this.here(...cellsOn(this.M.net, x, y)).trunk?.(x, y) ?? null); if (o === null) return [x, y]; const dx = x - o[0], dy = y - o[1], d = Math.hypot(dx, dy); return d >= TRUNK ? [x, y] : d < 1e-3 ? [o[0] + TRUNK, o[1]] : [o[0] + (dx / d) * TRUNK, o[1] + (dy / d) * TRUNK]; }
  /** ITS OWN PLACE IN THE HERD, metres from the herd's middle: a net of places so far apart, each day dealt anew, the nearest to the middle first. The herd goes on as one, so nobody ever comes into another's. */
  private place(n: number, deal: number, room: number): [number, number] {
    const many = this.Y.herd.many; let step = 1 + (hash32(deal, this.Y.herd.no, 3) % many); for (;;) { let a = step, b = many; while (b > 0) [a, b] = [b, a % b]; if (a === 1) break; step += 1; }
    let k = (n * step + (hash32(deal, this.Y.herd.no, 4) % many)) % many, ring = 1; if (k === 0) return [0, 0]; while (k > 6 * ring) { k -= 6 * ring; ring += 1; }
    // (Six ways round the middle, ring after ring.)
    const q = (k - 1) % (6 * ring), side = Math.floor(q / ring), t = (q % ring) / ring, w = (side * Math.PI) / 3, v = ((side + 1) * Math.PI) / 3; return [ring * room * (Math.cos(w) * (1 - t) + Math.cos(v) * t), ring * room * (Math.sin(w) * (1 - t) + Math.sin(v) * t)];
  }
  /** The middle of the grazing herd: over the day's grass from its first half to its second. */
  private middle(day: number, minute: number): [number, number] {
    const { cells, at } = this.Y.days[day], half = Math.max(1, cells.length >> 1), of = (list: readonly number[]): [number, number] => { if (list.length === 0) return this.door(at); let x = 0, y = 0; for (const c of list) { const p = metresOn(this.M.net, (c % N) + 0.5, Math.floor(c / N) + 0.5); x += p[0]; y += p[1]; } return [x / list.length, y / list.length]; };
    const a = of(cells.slice(0, half)), b = cells.length > 1 ? of(cells.slice(half)) : a, t = Math.max(0, Math.min(1, (minute - 360) / 720)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  /** Animal `n` at a minute of a day. */
  at(day: number, minute: number, n: number): Animal {
    // Its own day runs a little behind the herd's: at the head of the line none, at its end some minutes. (Which is where in the line changes from day to day in no way: the old ones lead.)
    let t = minute - (n * BEHIND) / LAWS.walk, d = day; if (t < 0) { if (d === 0) t = 0; else { d -= 1; t += 1440; } }
    const plan = this.plan(d); let k = 0; while (k + 1 < plan.length && plan[k + 1].from <= t) k += 1; const s = plan[k], own = hash32(n, this.Y.herd.no, 77), cells = this.Y.days[d].cells;
    if (s.does === DOES.WAY) { const w = this.way(s.way), p = this.onWay(w, Math.min(1, (t - s.from) / s.lasts) * w.long), end = Math.min(1, (t - s.from) / s.lasts * 12, (1 - (t - s.from) / s.lasts) * 12), side = (((own % 3) - 1) * 0.95 + 0.25 * Math.sin(t * 2 + n)) * Math.max(0, end); return { x: p[0] - p[3] * side, y: p[1] + p[2] * side, wx: p[2], wy: p[3], does: s.does, up: true }; }
    // STAYING: it comes in by the way's end, goes from place to place, and is back at the way's beginning when the herd leaves. (Night is one stay over two days.)
    const [ax, ay] = this.door(s.way[0]), into = t - s.from, left = s.from + s.lasts - t, first = k === 0, last = k === plan.length - 1;
    let x = ax, y = ay, wx = Math.cos(own), wy = Math.sin(own), up = false, walks = false; const face = (dx: number, dy: number): void => { const l = Math.hypot(dx, dy); if (l > 0.02) { wx = dx / l; wy = dy / l; } };
    if (s.does === DOES.GRAZE) {
      // Heads down each for itself: some mouthfuls, a step, some mouthfuls; now and again one looks up. It goes round in its own place, some two metres to a side.
      const [mx, my] = this.middle(d, t), o = this.place(n, d, ROOM), len = 0.6, q = Math.floor(t / len), e = t / len - q, bite = (z: number): [number, number] => [1.35 * wave(z / 7, n * 9.7 + 0.5, d * 2 + 1), 1.35 * wave(z / 7, n * 9.7 + 0.5, d * 2 + 2)], a = bite(q), b = bite(q + 1), g = Math.max(0, (e - 0.65) / 0.35), h = g * g * (3 - 2 * g);
      x = mx + o[0] + a[0] + (b[0] - a[0]) * h; y = my + o[1] + a[1] + (b[1] - a[1]) * h; const to = bite(q + 5), was = bite(q - 5); face(to[0] - was[0], to[1] - was[1]); up = hash32(n, Math.floor(t * 4), d + 5) % 14 === 0;
    } else if (s.does === DOES.DRINK) {
      const len = s.lasts / this.groups(), q = Math.min(this.groups() - 1, Math.floor(into / len)), e = into - q * len, a = this.atWater(n, q, s); [x, y] = a; const w = this.M.spots.get(s.way[0]); const front = this.front(n, q); if (w !== undefined) { wx = w.x; wy = w.y; } if (q > 0) { const b = this.atWater(n, q - 1, s), l = Math.hypot(a[0] - b[0], a[1] - b[1]), g = Math.min(1, (e * LAWS.walk) / Math.max(0.1, l)); if (g < 1) { x = b[0] + (a[0] - b[0]) * g; y = b[1] + (a[1] - b[1]) * g; } } up = front !== 0 || hash32(n, Math.floor(t * 6), 6) % 9 === 0;
    } else { const o = this.place(n, (first ? d - 1 : d) * 2 + (first || last ? 1 : 0), LYING); x += o[0]; y += o[1]; }
    if (s.does !== DOES.DRINK) [x, y] = this.clear(x, y);
    // In and out at a walk.
    const inFar = Math.hypot(x - ax, y - ay), inTime = inFar / LAWS.walk; if (!first && into < inTime) { const [hx, hy] = [x, y], g = into / inTime; x = ax + (hx - ax) * g; y = ay + (hy - ay) * g; face(hx - ax, hy - ay); walks = true; } else if (!last && left < inTime) { const g = left / inTime; face(ax - x, ay - y); x = ax + (x - ax) * g; y = ay + (y - ay) * g; walks = true; }
    return { x, y, wx, wy, does: walks ? DOES.WAY : s.does, up: up || walks };
  }
  private groups = (): number => Math.ceil(this.Y.herd.many / FRONT);
  /** In which row it stands at the water: 0 it drinks, more it waits, under 0 it has drunk. */
  private front = (n: number, q: number): number => Math.floor(n / FRONT) - Math.min(q, this.groups() - 1);
  /** (The bank isn't a ruler's line: each goes on to where the water begins for it.) */
  private edge(X: number, Y: number, w: Spot): [number, number] { if (this.here !== null) for (let m = -4; m < 6; m += 0.25) { const g = this.here(...cellsOn(this.M.net, X + w.x * m, Y + w.y * m)); if (g.deep > 0.02) return [X + w.x * (m - 1.1), Y + w.y * (m - 1.1)]; } return [X, Y]; }
  private readonly slots = new Map<Spot, number[]>();
  /** The so-manieth place at the water that no trunk stands in, counted from the middle outward. */
  private free(k: number, w: Spot): number {
    let out = this.slots.get(w); if (out === undefined) { out = []; const [x, y] = metresOn(this.M.net, w.u, w.v); for (let q = 0; q < 60 && out.length < FRONT; q += 1) { const side = (q % 2 === 0 ? 1 : -1) * Math.ceil(q / 2) * BESIDE; const [X, Y] = this.edge(x - w.y * side, y + w.x * side, w), t = this.here?.(...cellsOn(this.M.net, X, Y)).trunk?.(X, Y); if (!t || Math.hypot(t[0] - X, t[1] - Y) > TRUNK + 0.4) out.push(q); } this.slots.set(w, out); } return out[k] ?? k;
  }
  private atWater(n: number, q: number, s: Step): [number, number] {
    const w: Spot | undefined = this.M.spots.get(s.way[0]), [x, y] = this.door(s.way[0]), row = this.front(n, q); if (w === undefined) { const o = this.place(n, 1, LYING); return [x + o[0], y + o[1]]; }
    const many = Math.min(FRONT, this.Y.herd.many - Math.floor(n / FRONT) * FRONT), k = this.free(n % FRONT, w), side = (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * BESIDE + (many % 2 === 0 ? BESIDE / 2 : 0) + (part(n, 3, 8) - 0.5) * 0.4, back = row === 0 ? 0.9 + 0.5 * part(n, 4, 8) : row > 0 ? 1 + row * 4 : 14 - row * 4, X = x - w.x * back - w.y * side, Y = y - w.y * back + w.x * side;
    if (row !== 0) return this.clear(X, Y);
    return this.edge(X, Y, w);
  }
}
