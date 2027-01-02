import { LIGHT_YEARS_A_UNIT, PACE, ROOM, WAKE } from './laws';
import { greenAt, habitability, lifeAt, type WorldFacts } from '../where';

/**
 * THE REALM a history plays in: a galaxy's suns, what their worlds can bear, and the ways between them. Pure; it knows nothing of how
 * a galaxy is made or drawn (`worlds.ts` reads one off the sky). Every number that comes in is rounded first: the sky's own waves may
 * differ in their last digit between browsers, and a choice made on such a digit would give two people two histories.
 */
export type SunFacts = {
  name: string;
  x: number;
  y: number;
  z: number;
  /** Its warmth as a colour: 0 cool red, 1 hot blue. */
  heat: number;
  twin: boolean;
  /** Its own worlds with ground: their life facts (`where.ts`), their sunlight (about 1: a middling one), their moons. */
  worlds: { facts: WorldFacts; light: number; moons: number }[];
  /** Giants: no ground, but room in their skies. Moons: all of the system's. */
  giants: number;
  moons: number;
  /** How fast time goes there against the universe's own (1: as fast). Near a great weight it goes slower: whoever knows that law says so here; unset, 1. */
  time?: number;
};
export type GalaxyFacts = {
  seed: number;
  suns: SunFacts[];
  /** The chart's lines (`chart.ts`): 0 trunk, 1 lane, 2 trace. */
  lanes: { a: number; b: number; kind: number }[];
};

/** A way between two suns. `kind`: the chart's, or 3, the dark: no lane at all. `length` in light years. */
export type WayOf = { a: number; b: number; kind: number; length: number };
export const DARK = 3;

export type Place = {
  name: string;
  x: number;
  y: number;
  z: number;
  /** The green world with most room: its room (0: none), its sunlight, whether it has a moon, its sea. */
  green: number;
  light: number;
  mooned: boolean;
  sea: number;
  twin: boolean;
  dim: boolean;
  /** How many ways of living the green world offers, 0 to 1 (its coasts), and how ready it is for minds (`WAKE`). */
  variety: number;
  /** The green years behind it, each counted by how far life had come by then. */
  greenFor: number;
  /** 0 to 1: how long it has been green, against what minds need. */
  long: number;
  ready: number;
  /** How fast time goes there (1: the universe's own pace). */
  time: number;
  /** Room under domes and in giants' skies, for a people that knows all. */
  bare: number;
  seed: number;
};
export type Realm = { seed: number; places: Place[]; ways: WayOf[]; /** The ways at each sun. */ near: number[][]; /** `green` and `bare` of each place, side by side. */ green: Float64Array; bare: Float64Array };

const round = (n: number, to: number): number => Math.round(n * to) / to;
/** Green years added up, the first `WAKE.settled` of them growing from nothing to whole. */
const lived = (years: number): number => (years < WAKE.settled ? (years * years) / (2 * WAKE.settled) : years - WAKE.settled / 2);

/** The realm at an age of the universe (years): which worlds are green is `where.ts`'s alone to say. */
export function realmOf(galaxy: GalaxyFacts, years: number): Realm {
  const places = galaxy.suns.map((sun, k): Place => {
    let [green, light, sea, bare, mooned, seed] = [0, round(sun.heat, 100), 0, sun.giants * ROOM.giant + sun.moons * ROOM.moon, false, k + 1];
    let best: SunFacts['worlds'][number] | null = null;
    for (const w of sun.worlds) {
      const room = lifeAt(w.facts, years).stage === 'GREEN' ? round(habitability(w.facts, years), 100) : 0;
      if (room > green) [green, best] = [room, w];
    }
    for (const w of sun.worlds) if (w !== best) bare += ROOM.rocky;
    if (best !== null) [light, sea, mooned, seed] = [round(best.light, 100), round(best.facts.water, 100), best.moons > 0, best.facts.seed];
    const green_ = best === null ? null : greenAt(best.facts);
    const variety = best === null ? 0 : round(Math.max(0, 1 - Math.abs(sea - 0.6) / 0.4), 100);
    const long = green_ === null ? 0 : Math.min(1, Math.max(0, (years - green_) / WAKE.settled));
    const ready = round(green * (1 - WAKE.coasts + WAKE.coasts * variety) * (mooned ? WAKE.moon : 1) * long, 1000);
    return { variety, greenFor: green_ === null ? 0 : lived(Math.max(0, Math.round((years - green_) / 1000) * 1000)), long: round(long, 1000), ready, time: round(sun.time ?? 1, 1000), name: sun.name, x: Math.round(sun.x), y: Math.round(sun.y), z: Math.round(sun.z), green, light, sea, mooned, twin: sun.twin, dim: sun.heat < 0.3, bare: round(bare, 100), seed };
  });
  const gap = (a: number, b: number): number => {
    const [p, q] = [places[a], places[b]];
    return Math.round(Math.sqrt((p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2) * LIGHT_YEARS_A_UNIT);
  };
  const near: number[][] = places.map(() => []);
  const ways: WayOf[] = [];
  const joined = new Set<number>();
  const add = (p: number, q: number, kind: number): void => {
    const [a, b] = p < q ? [p, q] : [q, p];
    if (a === b || joined.has(a * 4096 + b)) return;
    joined.add(a * 4096 + b);
    near[a].push(ways.length);
    near[b].push(ways.length);
    ways.push({ a, b, kind, length: Math.max(1, gap(a, b)) });
  };
  for (const l of galaxy.lanes) if (l.a < places.length && l.b < places.length) add(l.a, l.b, l.kind);
  // The dark beside the lanes: a sun with no lane, or only a faint lead, has nothing but its nearest few.
  const reach = PACE.darkReach * LIGHT_YEARS_A_UNIT;
  const laned = places.map((_, k) => near[k].some((w) => ways[w].kind < 2));
  for (let k = 0; k < places.length; k += 1) {
    if (laned[k]) continue;
    const close: { c: number; d: number }[] = [];
    for (let c = 0; c < places.length; c += 1) {
      const d = c === k ? Infinity : gap(k, c);
      if (d <= reach) close.push({ c, d });
    }
    close.sort((p, q) => p.d - q.d || p.c - q.c);
    for (const { c } of close.slice(0, PACE.darkWays)) add(k, c, DARK);
  }
  return { seed: galaxy.seed, places, ways, near, green: Float64Array.from(places, (p) => p.green), bare: Float64Array.from(places, (p) => p.bare) };
}

/** Years from one end of a way to the other, for a people that knows this much. */
export function yearsAlong(way: WayOf, know: number): number {
  const pace = PACE.least + PACE.more * know;
  const by = way.kind === 0 ? PACE.trunk : way.kind === 1 ? 1 : way.kind === 2 ? PACE.trace : PACE.dark;
  return way.length / (pace * by);
}

/** The other end of a way. */
export const across = (way: WayOf, from: number): number => (way.a === from ? way.b : way.a);

/** A walk over the ways from a sun: `years` to each sun (Infinity: no way) and `via`, the way one arrives by (-1). `pass`: may one go through this sun; `take`: use this way. */
export type Walk = { years: Float64Array; via: Int32Array };
export function walk(realm: Realm, from: number, know: number, pass: (sun: number) => boolean, take: (way: WayOf) => boolean, to = -1): Walk {
  const n = realm.places.length;
  const years = new Float64Array(n).fill(Infinity);
  const via = new Int32Array(n).fill(-1);
  const done = new Uint8Array(n);
  years[from] = 0;
  const open = [from];
  while (open.length > 0) {
    let at = 0;
    for (let i = 1; i < open.length; i += 1) if (years[open[i]] < years[open[at]] || (years[open[i]] === years[open[at]] && open[i] < open[at])) at = i;
    const s = open[at];
    open[at] = open[open.length - 1];
    open.pop();
    if (done[s] === 1) continue;
    done[s] = 1;
    if (s === to) break;
    if (s !== from && !pass(s)) continue;
    for (const w of realm.near[s]) {
      const way = realm.ways[w];
      const c = across(way, s);
      if (done[c] === 1 || !take(way)) continue;
      const t = years[s] + yearsAlong(way, know);
      if (t < years[c]) {
        if (years[c] === Infinity) open.push(c);
        years[c] = t;
        via[c] = w;
      }
    }
  }
  return { years, via };
}

/** The suns from a walk's start to `to`, both ends in; empty: no way there. */
export function trail(realm: Realm, w: Walk, to: number): number[] {
  if (!Number.isFinite(w.years[to])) return [];
  const out = [to];
  for (let k = to; w.via[k] >= 0; ) {
    k = across(realm.ways[w.via[k]], k);
    out.push(k);
  }
  return out.reverse();
}
