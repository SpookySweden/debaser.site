/**
 * ALIVE: BIRDS. A roost is a wood by open ground; how many sleep there follows from the open ground about it. At first light they leave in flocks, one after another, for the water and then for the grass the herds keep short; at dusk they come back in turns, wheel over the wood and drop into it.
 * All of it by a sum of place and time, the wheeling too: a swarm is a ball of places that is stretched, turned and folded as one, so neighbours stay neighbours (starlings mind their nearest six or seven: Ballerini and others 2008) and everybody sees the same.
 */
import { hash32 } from '../noise';
import { N } from './land';
import { cellsOn, metresOn, netOf, wave, type Net } from './marks';
import type { Places } from './places';
import type { Year } from './year';

export const BIRDS = {
  /** Birds for each square kilometre of open ground within reach of the roost, and the reach (metres). (Ours, not looked up; rooks forage 6 to 10 km from their roost: a small flock's share of that.) */
  each: 14, reach: 3000,
  /** One flock; the most of a roost (what may be drawn at once). */
  flock: 110, most: 480,
  /** Metres a minute: 43 km an hour is a starling's own speed (Rome, in Nature Italy 2022). */
  fly: 717,
  /** Minutes before sunrise the first flock leaves, and between two; minutes round sunset they wheel. (General knowledge.) */
  before: 18, apart: 4, wheel: 24,
} as const;
export type Roost = { no: number; cell: number; many: number };
export type Bird = { x: number; y: number; /** Metres over the sea; how far over the ground it is meant to be. */ z: number; over: number; flies: boolean };

/** The woods they sleep in: the most wood with the most open ground about it, none within reach of another. */
export function roostsOf(L: Places): Roost[] {
  const { wood, meadow, area, far } = L.P, S = N / 8, w = new Float64Array(S * S), m = new Float64Array(S * S), out: Roost[] = []; for (let c = 0; c < N * N; c += 1) { const k = Math.floor(Math.floor(c / N) / 8) * S + Math.floor((c % N) / 8); w[k] += wood[c]; m[k] += meadow[c]; }
  const wide = Math.floor((BIRDS.reach * 10) / (far[0] * 8)), taken = new Uint8Array(S * S), open = (k: number): number => { let s = 0; const x = k % S, y = Math.floor(k / S); for (let v = Math.max(0, y - wide); v <= Math.min(S - 1, y + wide); v += 1) for (let u = Math.max(0, x - wide); u <= Math.min(S - 1, x + wide); u += 1) s += m[v * S + u]; return s; };
  const list = Array.from(w, (v, k) => k).filter((k) => w[k] > 64 * 55 && k % S > 0 && k % S < S - 1 && k >= S && k < S * (S - 1)).map((k) => [w[k] * 100 + m[k + 1] + m[k - 1] + m[k + S] + m[k - S], k]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, k] of list) { if (taken[k] === 1) continue; const x = k % S, y = Math.floor(k / S); for (let v = Math.max(0, y - wide); v <= Math.min(S - 1, y + wide); v += 1) for (let u = Math.max(0, x - wide); u <= Math.min(S - 1, x + wide); u += 1) taken[v * S + u] = 1; const many = Math.min(BIRDS.most, Math.floor((open(k) * area * BIRDS.each) / 1e8)); if (many >= 20) out.push({ no: out.length, cell: (y * 8 + 4) * N + x * 8 + 4, many }); }
  return out;
}
const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export class Flocks {
  private readonly net: Net;
  constructor(readonly L: Places, readonly R: Roost, readonly herds: readonly Year[]) { this.net = netOf(L.P); }
  private at(c: number): [number, number, number] { const [x, y] = metresOn(this.net, (c % N) + 0.5, Math.floor(c / N) + 0.5); return [x, y, this.L.P.high[c] / 10]; }
  /** Where flock `f` drinks and feeds on a day: the grass kept short by the herd that grazes nearest, another herd for each flock while there are any in reach. */
  private feeds(day: number, f: number): number { const key = day * 64 + f; let c = this.fed.get(key); if (c === undefined) { c = this.food(day, f); if (this.fed.size > 60) this.fed.clear(); this.fed.set(key, c); } return c; }
  private readonly fed = new Map<number, number>();
  private food(day: number, f: number): number { const [x, y] = this.at(this.R.cell), near = this.herds.map((Y) => { const c = Y.days[day].at, p = this.at(c); return [Math.hypot(p[0] - x, p[1] - y), c]; }).filter((o) => o[0] < 2 * BIRDS.reach).sort((a, b) => a[0] - b[0] || a[1] - b[1]); return near.length === 0 ? this.R.cell : near[f % near.length][1]; }
  /** Bird `n` at a minute of a day. */
  bird(day: number, minute: number, n: number): Bird {
    const S = this.herds[0].S, f = Math.floor(n / BIRDS.flock), home = this.at(this.R.cell), eats = this.feeds(day, f), food = this.at(eats), water = this.L.water.to[eats], drink = water < 0 ? food : this.at(this.L.drinks[water]);
    const own = (k: number): number => hash32(n, this.R.no, k) / 2147483648 - 1, perch = (p: readonly number[], wide: number, over: number, s: number): Bird => { const a = own(s) * Math.PI, r = Math.sqrt((own(s + 1) + 1) / 2) * wide; return { x: p[0] + Math.cos(a) * r, y: p[1] + Math.sin(a) * r, z: p[2] + over, over, flies: false }; };
    const nest = perch(home, 45, 7 + 4 * (own(5) + 1), 1), graze = (): Bird => { const p = perch(food, 32, 0.2, 11), h = minute * 0.7 + n; return { ...p, x: p.x + 2.5 * wave(h / 6, n + 0.5, 21), y: p.y + 2.5 * wave(h / 6, n + 0.5, 22) }; }, sip = perch(drink, 9, 0.2, 31);
    const leaves = S.up[day] - BIRDS.before + f * BIRDS.apart + (own(41) + 1) * 0.12, trip = (a: Bird, b: Bird): number => Math.hypot(a.x - b.x, a.y - b.y) / BIRDS.fly + 0.12, one = trip(nest, sip), off = leaves + one + 6, two = trip(sip, food_()), back = S.down[day] - BIRDS.wheel / 2 + f * 3 + (own(42) + 1) * 0.12;
    function food_(): Bird { return { x: food[0], y: food[1], z: food[2], over: 0, flies: false }; }
    const flight = (a: Bird, b: Bird, t: number): Bird => { const g = smooth(t), high = Math.min(45, 12 + Math.hypot(a.x - b.x, a.y - b.y) / 25) * Math.min(1, 5 * t, 5 * (1 - t)); return { x: a.x + (b.x - a.x) * g + 6 * own(51) * Math.sin(Math.PI * t), y: a.y + (b.y - a.y) * g + 6 * own(52) * Math.sin(Math.PI * t), z: a.z + (b.z - a.z) * g + high + 3 * own(53) * Math.sin(Math.PI * t), over: high, flies: true }; };
    // (A smooth start and end go at one and a half times the middle speed: so much longer is the way.)
    const long = 1.5; if (minute < leaves) return nest; if (minute < leaves + one * long) return flight(nest, sip, (minute - leaves) / (one * long)); if (minute < off + one * long) return sip; const from = off + one * long; if (minute < from + two * long) return flight(sip, graze(), (minute - from) / (two * long));
    const wheel = (t: number): Bird => { const x = home[0] + 95 * wave(t / 0.42, f * 0.13 + 0.5, 61 + day), y = home[1] + 95 * wave(t / 0.42, f * 0.13 + 0.5, 62 + day), up = 48 + 16 * wave(t / 0.5, 0.5, 63 + day), turn = 2.6 * wave(t / 0.9, 0.5, 64), a = 1 + 0.75 * wave(t / 0.33, 0.5, 65), r = Math.cbrt((own(71) + 1) / 2) * 26, u = own(72) * Math.PI, v = own(73), q = Math.sqrt(1 - v * v), px = r * q * Math.cos(u) * a, py = (r * q * Math.sin(u)) / a, fold = 7 * Math.sin(px / 9 + t * 5); return { x: x + px * Math.cos(turn) - py * Math.sin(turn), y: y + px * Math.sin(turn) + py * Math.cos(turn), z: home[2] + up + r * v * 0.45 + fold, over: up, flies: true }; };
    const g0 = graze(), three = (Math.hypot(g0.x - home[0], g0.y - home[1]) / BIRDS.fly + 0.12) * long; if (minute < back - three) return g0; if (minute < back) return flight(g0, wheel(minute), (minute - back + three) / three); const down = S.down[day] + BIRDS.wheel / 2 + f * 2 + (own(43) + 1) * 0.5; if (minute < down) return wheel(minute); if (minute < down + 0.35) { const b = wheel(minute), t = smooth((minute - down) / 0.35); return { x: b.x + (nest.x - b.x) * t, y: b.y + (nest.y - b.y) * t, z: b.z + (nest.z - b.z) * t, over: b.over * (1 - t) + 8 * t, flies: true }; } return nest;
  }
  cell(b: Bird): readonly [number, number] { return cellsOn(this.net, b.x, b.y); }
}
