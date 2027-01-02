import { dye, mix, type Palette } from '../engine';
import { G } from '../starfieldplus/powers';
import { seenPlace, type StarState } from '../starfieldplus/sim';
import { NEAR_PLANE, pointOnEllipse, project, type Orbit, type Projected, type Vec } from '../starfieldplus/universe';
import type { CardBox } from './edit-words';
import { HOLE_REACH, MASS_PER_RADIUS, railMotion, refit, UNITS, yearOf, type EditBody, type EditState } from './edit-model';

/**
 * BODY EDITOR B7, THE PATH AHEAD: where a body will go if the number under the hand is kept, worked out before it is (Luke's "Real, shown first").
 * On an orbit: that orbit. Off every orbit: flown by the sandbox's own pull (its sun and the worlds near its way, softened as there), each of the others going on round on its own orbit, till it
 * falls into something, leaves for good, or has been once round. Only numbers of the card's own state are read and nothing of the sky is changed. No clock, no dice: the same numbers, the same path.
 */
export type Ahead = {
  /** Its places from now on, against the system's first sun: x, y, z each. */
  path: number[];
  /** `round`: an orbit, closed. `falls`: it ends in `who`. `leaves`: gone for good. `goes`: still on its way where the path stops. */
  end: 'round' | 'falls' | 'leaves' | 'goes';
  who: string | null;
  /** Of the universe's seconds at TIME 1: once round, or till the path's end. */
  seconds: number;
  /** An orbit's nearest and farthest (the universe's units). */
  near: number;
  far: number;
};

/** The sandbox's own softening (`live-step.ts`). */
const SOFT2 = 0.05 * 0.05;
/** How much of the way a step goes (a share of the time a fall from there takes), the longest and shortest step (s), the most steps, and how many places of a path are kept. */
export const FLY = { part: 0.03, most: 0.1, least: 1 / 480, steps: 2400, places: 240 };
const DOTS = 128;

const at = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };

/** Body `id` of `state` from now on; null: it goes round nothing (a sun), or isn't there. `pull`: what a body weighs in the sky. */
export function aheadOf(state: EditState, id: string, pull: (b: EditBody) => number): Ahead | null {
  const b = state.bodies.find((one) => one.id === id);
  const round = b === undefined || b.parent === null ? undefined : state.bodies.find((one) => one.id === b.parent);
  if (b === undefined || round === undefined) return null;
  if (!b.loose && b.orbit !== null) {
    const path: number[] = [];
    for (let n = 0; n < DOTS; n += 1) {
      const p = pointOnEllipse(b.orbit, (n / DOTS) * 2 * Math.PI, { x: 0, y: 0, z: 0 });
      path.push(round.x + p.x, round.y + p.y, round.z + p.z);
    }
    return { path, end: 'round', who: null, seconds: yearOf(state, b), near: b.orbit.a * (1 - b.orbit.e), far: b.orbit.a * (1 + b.orbit.e) };
  }
  return fly(state, b, round, pull);
}

type Other = { b: EditBody; orbit: Orbit; m: number; r: number; far: number };
/** How near to `b`'s middle another is swallowed by it: a hole reaches out. */
const reachOf = (b: EditBody, r: number): number => (b.type === 'hole' ? b.r * HOLE_REACH : b.r) + r;

function fly(state: EditState, b: EditBody, round: EditBody, pull: (b: EditBody) => number): Ahead {
  // (A moon is held by its world alone, as in the sandbox: with all its moon-holding mass. `holdMoons`.)
  const moon = round.role !== 'sun';
  // (Seen from its sun, which it pulls too, with all its moons: the two fall toward each other.)
  const own = moon ? 0 : [b, ...state.bodies.filter((one) => one.parent === b.id)].reduce((sum, one) => sum + pull(one), 0);
  const mu = G * ((moon ? Math.max(round.m, MASS_PER_RADIUS * round.r) : pull(round)) + own);
  const others: Other[] = [];
  for (const one of state.bodies) {
    if (one.id === b.id || one.parent !== round.id || moon) continue;
    const orbit = !one.loose && one.orbit !== null ? one.orbit : refit(one, round, round.m, state.time);
    if (orbit !== null) others.push({ b: one, orbit, m: G * pull(one), r: reachOf(one, b.r), far: orbit.a * (1 + orbit.e) });
  }
  const widest = Math.max(4 * Math.hypot(b.x - round.x, b.y - round.y, b.z - round.z), ...others.map((o) => o.far * 1.3));
  const p = { x: b.x - round.x, y: b.y - round.y, z: b.z - round.z };
  const v = { x: b.vx - round.vx, y: b.vy - round.vy, z: b.vz - round.vz };
  const a = { x: 0, y: 0, z: 0 };
  let hit: EditBody | null = null;
  let t = 0;
  /** The pull where it is now, and whom it has run into. */
  const feel = (): number => {
    const r2 = p.x * p.x + p.y * p.y + p.z * p.z;
    const r = Math.sqrt(r2);
    const k = -mu / ((r2 + SOFT2) * Math.sqrt(r2 + SOFT2));
    [a.x, a.y, a.z] = [p.x * k, p.y * k, p.z * k];
    if (r < reachOf(round, b.r)) hit = round;
    for (const o of others) {
      railMotion(o.orbit, state.time + t, at);
      const [dx, dy, dz] = [at.x - p.x, at.y - p.y, at.z - p.z];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < o.r * o.r) hit = o.b;
      const q = o.m / ((d2 + SOFT2) * Math.sqrt(d2 + SOFT2));
      // (...less what it pulls the sun by.)
      const s2 = at.x * at.x + at.y * at.y + at.z * at.z + SOFT2;
      const s = o.m / (s2 * Math.sqrt(s2));
      a.x += dx * q - at.x * s;
      a.y += dy * q - at.y * s;
      a.z += dz * q - at.z * s;
    }
    return r;
  };
  const places: number[] = [];
  const keep = (): void => void places.push(round.x + p.x, round.y + p.y, round.z + p.z);
  keep();
  let r = feel();
  let [near, far] = [r, r];
  let end: Ahead['end'] = 'goes';
  let turned = 0;
  let last = { ...p };
  for (let n = 0; n < FLY.steps; n += 1) {
    // (Never so long a step that it passes through what it meets.)
    const speed = Math.hypot(v.x, v.y, v.z);
    const h = Math.min(FLY.most, Math.max(FLY.least, Math.min(FLY.part * Math.sqrt((r * r * r) / mu), (0.5 * reachOf(round, b.r)) / Math.max(1e-9, r < 6 * reachOf(round, b.r) ? speed : 0))));
    v.x += (a.x * h) / 2;
    v.y += (a.y * h) / 2;
    v.z += (a.z * h) / 2;
    p.x += v.x * h;
    p.y += v.y * h;
    p.z += v.z * h;
    t += h;
    r = feel();
    v.x += (a.x * h) / 2;
    v.y += (a.y * h) / 2;
    v.z += (a.z * h) / 2;
    [near, far] = [Math.min(near, r), Math.max(far, r)];
    // How far round it has come, and a place kept every fiftieth of the way round or so.
    const lastR = Math.hypot(last.x, last.y, last.z);
    const step = Math.acos(Math.min(1, Math.max(-1, (last.x * p.x + last.y * p.y + last.z * p.z) / Math.max(1e-12, lastR * r))));
    if (hit !== null || step > 0.06 || Math.abs(r - lastR) > 0.04 * r) {
      turned += step;
      keep();
      last = { ...p };
    }
    if (hit !== null) {
      end = 'falls';
      break;
    }
    const out = p.x * v.x + p.y * v.y + p.z * v.z > 0;
    if (out && r > widest && (v.x * v.x + v.y * v.y + v.z * v.z) / 2 - mu / r >= 0) {
      end = 'leaves';
      break;
    }
    if (turned >= 2 * Math.PI || places.length >= FLY.places * 3) break;
  }
  const who = hit as EditBody | null;
  return { path: places, end, who: who?.name ?? null, seconds: t, near, far };
}

/** A length of time in years, as one reads it. */
function timeIn(seconds: number): string {
  const years = seconds * UNITS.yearsPerSecond;
  if (years < 0.1) return `${Math.max(1, Math.round(years * 365.25))} DAYS`;
  return `${years < 10 ? Number(years.toPrecision(2)) : Math.round(years).toLocaleString('en-US')} YEARS`;
}
const far = (units: number): string => String(Number((units * UNITS.auPerUnit).toPrecision(2)));

/** What the card says of it, in one line. */
export function aheadWords(a: Ahead, sun: string): string {
  if (a.end === 'falls') return `FALLS INTO ${a.who === null || a.who === sun ? sun : a.who} IN ${timeIn(a.seconds)}`;
  if (a.end === 'leaves') return `LEAVES ${sun} FOR GOOD`;
  if (a.end === 'goes') return `STAYS WITH ${sun}, ON NO FIXED ORBIT`;
  const [low, high] = [far(a.near), far(a.far)];
  return `GOES ONCE ROUND ${sun} IN ${timeIn(a.seconds)}, ${low === high ? `${low} AU OUT` : `${low} TO ${high} AU OUT`}`;
}

const where: Projected = { sx: 0, sy: 0, depth: 0 };
const spot: Vec = { x: 0, y: 0, z: 0 };
/** How far out from the middle of the bare desk the pointer to a crash out of sight stands (a share of what is bare), how long its arms are (cells), and how far apart its two are. */
const POINTER = { out: 0.9, arm: 9, gap: 8 };
/** Where the page's EDIT card stands over the picture (`edit-words.ts`): a crash under it is as good as out of sight. */
export const CARD_OVER: { at: CardBox | null } = { at: null };
const underCard = (x: number, y: number, w: number, h: number, room = 0): boolean => {
  const box = CARD_OVER.at;
  return box !== null && x > box.x0 * w - room && x < box.x1 * w + room && y > box.y0 * h - room && y < box.y1 * h + room;
};
/** How far from `from` along `way` the pointer's tip stands: as far out as the bare desk goes and the card leaves it in sight; where the card covers all of that, past the card; null: nowhere. */
function standsAt(from: { x: number; y: number; r: number }, way: { x: number; y: number }, w: number, h: number): { x: number; y: number } | null {
  const spotAt = (d: number) => ({ x: from.x + way.x * d, y: from.y + way.y * d });
  const clear = (d: number): boolean => { const p = spotAt(d); return !underCard(p.x, p.y, w, h, 3) && p.x >= 3 && p.y >= 3 && p.x < w - 3 && p.y < h - 3; };
  for (let d = from.r * POINTER.out; d >= 0; d -= 1) if (clear(d)) return spotAt(d);
  for (let d = from.r * POINTER.out; d < w + h; d += 1) if (clear(d)) return spotAt(d);
  return null;
}
/**
 * Which way a crash at `there` lies that the picture does not show: a unit direction on the screen (x right, y down) from its middle; null when its cell is in the picture.
 * Behind the camera too: the way one would turn to face it.
 */
export function wayTo(galaxy: StarState, there: Vec, w: number, h: number): { x: number; y: number } | null {
  const { camera } = galaxy;
  project(camera, there.x, there.y, there.z, w, h, where);
  if (where.depth >= NEAR_PLANE && where.sx >= 0 && where.sy >= 0 && where.sx < w && where.sy < h && !underCard(where.sx, where.sy, w, h)) return null;
  const [dx, dy, dz] = [there.x - camera.x, there.y - camera.y, there.z - camera.z];
  const right = dx * camera.rx + dy * camera.ry + dz * camera.rz;
  const down = -(dx * camera.ux + dy * camera.uy + dz * camera.uz);
  const long = Math.hypot(right, down);
  // (Dead behind: either way round is as far.)
  return long > 1e-9 ? { x: right / long, y: down / long } : { x: 1, y: 0 };
}

/** The path as dots two cells apart and, where it falls into something, a cross of dots in the dye of a coming crash; where that is out of the picture or under the card, two dotted arrowheads at its edge that point there. `sun`: where the system's first sun is. */
export function drawAhead(a: Ahead, sun: Vec, galaxy: StarState, pixels: Uint32Array, palette: Palette, w: number, h: number): void {
  const [line, red] = [dye(palette, 'white'), dye(palette, 'rose')];
  const { path } = a;
  const many = path.length / 3;
  let lastX = Number.NaN;
  let lastY = Number.NaN;
  /** The cell of place `n`, or false: behind the camera. */
  const cell = (n: number): boolean => {
    [spot.x, spot.y, spot.z] = [sun.x + path[n * 3], sun.y + path[n * 3 + 1], sun.z + path[n * 3 + 2]];
    seenPlace(galaxy, spot, spot);
    project(galaxy.camera, spot.x, spot.y, spot.z, w, h, where);
    return where.depth >= NEAR_PLANE;
  };
  const put = (x: number, y: number, ink: number, light: number): void => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    if (i >= 0 && j >= 0 && i < w && j < h) pixels[j * w + i] = mix(pixels[j * w + i], ink, light);
  };
  const closed = a.end === 'round';
  for (let n = 0; n < many + (closed ? 1 : 0); n += 1) {
    if (!cell(n % many)) {
      lastX = Number.NaN;
      continue;
    }
    const [x, y] = [where.sx, where.sy];
    if (Number.isNaN(lastX)) [lastX, lastY] = [x, y];
    // (Between two places, a dot every third cell; never more than the picture is wide.)
    const long = Math.hypot(x - lastX, y - lastY);
    if (long < 3) continue;
    const dots = Math.min(Math.floor(long / 3), w);
    for (let d = 1; d <= dots; d += 1) put(lastX + ((x - lastX) * d) / dots, lastY + ((y - lastY) * d) / dots, line, closed ? 0.85 : 0.95 - (0.5 * n) / many);
    [lastX, lastY] = [x, y];
  }
  if (a.end !== 'falls' || many < 1) return;
  const seen = cell(many - 1);
  const way = wayTo(galaxy, spot, w, h);
  if (way !== null) {
    const bare = Number.isNaN(galaxy.aim.x) ? { x: w / 2, y: h / 2, r: Math.min(w, h) / 2 } : galaxy.aim;
    const tip = standsAt(bare, way, w, h);
    if (tip === null) return;
    for (const back of [0, POINTER.gap]) {
      const [x, y] = [tip.x - way.x * back, tip.y - way.y * back];
      // (Each arm goes back from the tip at half a right angle to the way it points.)
      for (const side of [1, -1]) for (let d = 0; d <= POINTER.arm; d += 1) for (const wide of [0, 1]) put(x - (way.x + side * way.y) * d * Math.SQRT1_2 + wide, y - (way.y - side * way.x) * d * Math.SQRT1_2, red, 1);
    }
    return;
  }
  if (!seen) return;
  for (let d = -4; d <= 4; d += 1) for (const s of [d, -d]) for (const wide of [0, 1]) put(where.sx + d + wide, where.sy + s, red, 1);
}
