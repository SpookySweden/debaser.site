import { dye, mix, pixel, type Palette } from '../engine';
import { SEEING } from '../seeing/layers';
import { weighLight } from '../seeing/weigh-web';
import { ease } from './cycle';
import { collapseInks, KNOT, OPENING, openingFront, openingLight, openingRamp, PH, placesOf, pourOf, PW, type Pour } from './darkmatter';
import { patchIndexOf } from './places';
import { H, lifePatchOf, patchRailsOf, W, type Cycle, type HolePlaces } from './rails';
import { SOUP, soupNeedsOpening } from './soup';
import { BAYER, clamp01, dealt, TAU, wrap, type RoundView } from './soup-grid';

/**
 * OPENING FROM INSIDE (Luke, 2026-12-23: "It rushes out past you, and you stay inside to watch the first galaxy near you light."). Who was
 * inside a galaxy at its end, and has not touched the map since, is taken at the turn into the next universe's galaxy that lights first where the
 * hole that took theirs stood (`dive.ts` does it, `dotToWatch` says which), and sees the opening from there: the crunch's last point, the rush out of it, then the
 * opening's colours all round, until the soup (or, without one, the dark). On the map the opening is as it was.
 *
 * ONE PICTURE FOR A PLACE AND A MOMENT: `openingSky` reads the very things the map's opening is drawn from (`darkmatter.ts`: its places, inks,
 * light and pour) the way the soup is read from inside (`soup-grid.ts` `aimRound`): the map lies round you twice over, your own place straight ahead and
 * over each pole. So whoever rolls in sees what whoever stayed sees, and the soup takes over from the same picture. `OPENING_INSIDE.on` is its one switch.
 */
export const OPENING_INSIDE = {
  on: false,
  /** How near where the hole stood a galaxy must be (of the map's width); doubled until there is one. */
  reach: 0.02,
  /** At most so many streaks in the rush. */
  streaks: 400,
  /** What stands in the galaxy itself (its gas) begins to show as the soup begins, dot by dot, and is all there. */
  shows: [SOUP.from, 0.056] as const,
};

/** What has been worked out since it was last set to nought: cells aimed (only when the head turns), cells inked, streaks drawn. */
export const OPENING_WORK = { aimed: 0, inked: 0, streaks: 0 };

type Vec3 = { x: number; y: number; z: number };
type Eye = RoundView['eye'];
type World = Cycle & HolePlaces;

/* ---------------------------------------------------------------- which galaxy */

/**
 * The dot whose galaxy lights FIRST within reach of the place (`x`, `y`), the nearest of two that light together; none in reach: twice as far, until there is one (-1:
 * none ever lights). By the galaxies' own rails (`patchRailsOf`), so it goes by no DETAIL; but a map drawn with fewer dots has not every galaxy on it, and
 * there it is the first of those it has: one that is not on your map could not be come out of.
 */
export function dotToWatch(cycle: World, x: number, y: number): number {
  const rails = patchRailsOf(cycle);
  const { matter } = cycle;
  for (let reach = OPENING_INSIDE.reach * W; ; reach *= 2) {
    let [best, first, near] = [-1, Infinity, Infinity];
    for (let i = 0; i < matter.n; i += 1) {
      const patch = patchIndexOf(matter.qx[i], matter.qy[i]);
      const lights = rails.ignite[lifePatchOf(patch)];
      if (!(lights < Infinity) || lights > first) continue;
      const off = Math.hypot(wrap(rails.qx[patch] - x, W), wrap(rails.qy[patch] - y, H));
      if (off > reach || (lights === first && off >= near)) continue;
      [best, first, near] = [i, lights, off];
    }
    if (best >= 0 || reach > W) return best;
  }
}

/* ---------------------------------------------------------------- where things are, from inside */

const HALF_TURN = Math.PI;
/** How high (radians) the lay round you gives way to the one over each pole (`soup-grid.ts` `CAPS`, half way). */
const CAP_FROM = 0.83;
/** The ways to look to see the place `dx`, `dy` of the map from your own (in its own units, its width `W`). */
export function waysTo(dx: number, dy: number): Vec3[] {
  const out: Vec3[] = [];
  const [u, v] = [wrap(dx, W) / W, wrap(dy, H) / W];
  for (let j = -1; j <= 1; j += 1) {
    const lift = -(v + (j * H) / W) * HALF_TURN;
    if (Math.abs(lift) > CAP_FROM) continue;
    for (const turn of [u * HALF_TURN, u * HALF_TURN + HALF_TURN]) out.push({ x: Math.sin(turn) * Math.cos(lift), y: Math.sin(lift), z: Math.cos(turn) * Math.cos(lift) });
  }
  for (const pole of [1, -1]) {
    for (let j = -1; j <= 1; j += 1) {
      const [a, b] = [wrap(u + (pole < 0 ? 0.5 : 0), 1) * HALF_TURN, (v + (j * H) / W) * HALF_TURN];
      const off = Math.hypot(a, b);
      if (off >= Math.PI / 2 - CAP_FROM) continue;
      const k = off < 1e-9 ? 1 : Math.sin(off) / off;
      out.push({ x: a * k, y: pole * Math.cos(off), z: b * k });
    }
  }
  return out;
}

/** Which square of the pour each cell of the picture looks at, worked out only when the head turns: on a net of every eighth cell, straight between. */
const EVERY = 8;
let aimed = { key: '', w: 0, h: 0, at: new Int32Array(0) };
let lucks = { w: 0, luck: new Float32Array(0), dither: new Float32Array(0) };
function aimAt(eye: Eye, w: number, h: number, x: number, y: number): Int32Array {
  const { focal, fx, fy, fz, rx, ry, rz, ux, uy, uz } = eye;
  const key = `${w} ${h} ${x} ${y} ${focal} ${fx} ${fy} ${fz} ${rx} ${ry} ${rz} ${ux} ${uy} ${uz}`;
  if (lucks.w !== w || lucks.luck.length !== w * h) {
    lucks = { w, luck: Float32Array.from({ length: w * h }, (_, i) => dealt(i % w, Math.floor(i / w), 11)), dither: new Float32Array(w * h) };
    for (let i = 0; i < w * h; i += 1) lucks.dither[i] = 0.62 * BAYER[((Math.floor(i / w) & 3) << 2) | (i % w & 3)] + 0.38 * dealt(i % w, Math.floor(i / w), 12) - 0.12;
  }
  if (aimed.key === key) return aimed.at;
  if (aimed.at.length !== w * h) aimed.at = new Int32Array(w * h);
  Object.assign(aimed, { key, w, h });
  const wide = Math.ceil(w / EVERY) + 1;
  const tall = Math.ceil(h / EVERY) + 1;
  const net = Array.from({ length: 5 }, () => new Float64Array(wide * tall));
  const [turns, lifts, capX, capY, much] = net;
  for (let j = 0, n = 0; j < tall; j += 1) for (let i = 0; i < wide; i += 1, n += 1) {
    const right = (i * EVERY + 0.5 - w / 2) / focal;
    const up = (h / 2 - j * EVERY - 0.5) / focal;
    const [dx, dy, dz] = [fx + rx * right + ux * up, fy + ry * right + uy * up, fz + rz * right + uz * up];
    const flat = Math.hypot(dx, dz);
    turns[n] = Math.atan2(dx, dz);
    lifts[n] = Math.atan2(dy, flat);
    const out = (Math.PI / 2 - Math.abs(lifts[n])) / (flat + 1e-9);
    capX[n] = dx * out;
    capY[n] = dz * out;
    much[n] = ease(clamp01((Math.abs(dy) / Math.hypot(flat, dy) - 0.62) / 0.24));
  }
  const by = PW / HALF_TURN;
  const [atX, atY] = [(x / W) * PW + PW * 64, (y / H) * PH + PH * 64];
  const line = Array.from({ length: 5 }, () => new Float64Array(wide));
  const { luck, dither } = lucks;
  for (let r = 0, c = 0; r < h; r += 1) {
    const j = Math.floor(r / EVERY);
    const t = r / EVERY - j;
    for (let i = 0; i < wide; i += 1) {
      const [a, b] = [j * wide + i, (j + 1) * wide + i];
      line[0][i] = turns[a] + wrap(turns[b] - turns[a], TAU) * t;
      for (let k = 1; k < 5; k += 1) line[k][i] = net[k][a] + (net[k][b] - net[k][a]) * t;
    }
    for (let q = 0; q < w; q += 1, c += 1) {
      const i = q >> 3;
      const s = (q & 7) / EVERY;
      const lift = line[1][i] + (line[1][i + 1] - line[1][i]) * s;
      let gx: number;
      let gy: number;
      // (Between the two lays, cell by scattered cell. Each looks half a square off by its own luck: no square shows its sides.)
      if (luck[c] < line[4][i] + (line[4][i + 1] - line[4][i]) * s) {
        gx = atX + (line[2][i] + (line[2][i + 1] - line[2][i]) * s) * by + (lift < 0 ? PW / 2 : 0);
        gy = atY + (line[3][i] + (line[3][i + 1] - line[3][i]) * s) * by;
      } else {
        gx = atX + (line[0][i] + wrap(line[0][i + 1] - line[0][i], TAU) * s) * by;
        gy = atY - lift * by;
      }
      aimed.at[c] = (Math.floor(gy + dither[c] - 0.4) % PH) * PW + (Math.floor(gx + luck[c] - 0.5) % PW);
    }
  }
  OPENING_WORK.aimed += w * h;
  return aimed.at;
}

/* ---------------------------------------------------------------- the rush */

/** `at` its share of the flight as it leaves the point, `till` as it is there; `from`, `to`: the ways to look, `turn` between them; `k`: whose. */
type Streak = { k: number; at: number; till: number; from: Vec3; to: Vec3; turn: number; luck: number };
type Near = { key: string; size: Float32Array; streaks: Streak[] };
const NEARS = new WeakMap<object, Near>();
/** The point carried away: so far round to one side (radians) at the flight's end, slowly at first. */
const CARRIED = { by: 1.6, power: 2.6, arms: 0.55, gone: 0.8 };
export function pointAt(from: Vec3, flight: number): Vec3 {
  const l = Math.hypot(from.x, from.z);
  const side = l < 1e-6 ? { x: 1, z: 0 } : { x: from.z / l, z: -from.x / l };
  const a = CARRIED.by * clamp01(flight) ** CARRIED.power;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return { x: from.x * c + side.x * s, y: from.y * c, z: from.z * c + side.z * s };
}
/** How far along its way a streak is: out of the far point slowly, past you fast, slowing into its place. */
export const wayOn = (u: number): number => 1 - (1 - clamp01(u) ** 1.15) ** 2.2;

/** What the opening is from one place: how large each area is by how near it is, and the streaks, each an area on its way. */
export function nearOf(cycle: World, x: number, y: number, from: Vec3): Near {
  const key = `${x} ${y} ${from.x} ${from.y} ${from.z}`;
  const kept = NEARS.get(cycle);
  if (kept !== undefined && kept.key === key) return kept;
  const { places } = placesOf(cycle);
  const size = Float32Array.from(places, (p) => {
    const off = Math.hypot(wrap(p.x - x, W), wrap(p.y - y, H)) / W;
    return Math.max(2.2, Math.min(9, 0.6 / (off + 0.035)));
  });
  const all = places.flatMap((p, k) => waysTo(p.x - x, p.y - y).map(() => k));
  const each = Math.max(1, Math.floor(OPENING_INSIDE.streaks / Math.max(1, all.length)));
  const streaks: Streak[] = [];
  places.forEach((p, k) => {
    for (let n = 0; n < each; n += 1) {
      const luck = (m: number): number => dealt(k * 64 + n, cycle.n, m);
      // (Over the breadth the area will have.)
      const wide = (3 * size[k] * Math.sqrt(luck(1)) * W) / PW;
      const way = luck(2) * TAU;
      waysTo(p.x - x + wide * Math.cos(way), p.y - y + wide * Math.sin(way)).forEach((to, m) => {
        const at = 0.72 * luck(3 + m * 4);
        const out = pointAt(from, at);
        const dot = Math.max(-1, Math.min(1, out.x * to.x + out.y * to.y + out.z * to.z));
        if (Math.abs(dot) > 0.9998 || streaks.length >= OPENING_INSIDE.streaks) return;
        streaks.push({ k, at, till: at + (1 - at) * (0.8 + 0.2 * luck(4 + m * 4)), from: out, to, turn: Math.acos(dot), luck: luck(5 + m * 4) });
      });
    }
  });
  const near = { key, size, streaks };
  NEARS.set(cycle, near);
  return near;
}

/** The streaks and the point, over the sky. */
function rush(cells: Uint32Array, w: number, h: number, eye: Eye, near: Near, ramp: Uint32Array, flight: number, from: Vec3): void {
  const { focal, fx, fy, fz, rx, ry, rz, ux, uy, uz } = eye;
  const seen = (d: Vec3): [number, number] | null => {
    const depth = d.x * fx + d.y * fy + d.z * fz;
    return depth < 0.08 ? null : [w / 2 + ((d.x * rx + d.y * ry + d.z * rz) / depth) * focal, h / 2 - ((d.x * ux + d.y * uy + d.z * uz) / depth) * focal];
  };
  for (const one of near.streaks) {
    const u = (flight - one.at) / (one.till - one.at);
    if (u <= 0 || u >= 1) continue;
    const on = (q: number): Vec3 => {
      const [a, b, l] = [Math.sin((1 - q) * one.turn), Math.sin(q * one.turn), Math.sin(one.turn)];
      return { x: (a * one.from.x + b * one.to.x) / l, y: (a * one.from.y + b * one.to.y) / l, z: (a * one.from.z + b * one.to.z) / l };
    };
    const q = wayOn(u);
    const [head, tail] = [seen(on(q)), seen(on(wayOn(u - 0.075)))];
    if (head === null || tail === null) continue;
    const [dx, dy] = [head[0] - tail[0], head[1] - tail[1]];
    if (Math.min(head[0], tail[0]) > w + 2 || Math.max(head[0], tail[0]) < -2 || Math.min(head[1], tail[1]) > h + 2 || Math.max(head[1], tail[1]) < -2) continue;
    OPENING_WORK.streaks += 1;
    const steps = Math.min(600, Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))));
    // (One cell far off, broader as it comes by; where it ends its area's own light has come up, and it goes into it dot by dot.)
    const broad = q * one.turn < 0.06 ? 1 : q * one.turn < 0.2 ? 2 : one.luck < 0.4 ? 4 : 3;
    const left = 1 - clamp01((u - 0.72) / 0.28);
    for (let n = 0; n <= steps; n += 1) {
      const t = n / steps;
      const wide = Math.max(1, Math.round(broad * (0.35 + 0.65 * t)));
      const ink = ramp[one.k * 5 + (t < 0.4 ? 2 : t < 0.85 ? 3 : 4)];
      const [x0, y0] = [Math.floor(tail[0] + dx * t - (wide - 1) / 2), Math.floor(tail[1] + dy * t - (wide - 1) / 2)];
      for (let y = Math.max(0, y0); y < Math.min(h, y0 + wide); y += 1) for (let x = Math.max(0, x0); x < Math.min(w, x0 + wide); x += 1) {
        if (left >= 1 || BAYER[((y & 3) << 2) | (x & 3)] < left) cells[y * w + x] = ink;
      }
    }
  }
}
/** The crunch's last point, in its own cells as the universe turns, then drifting to one side and away. */
function drawPoint(cells: Uint32Array, w: number, h: number, eye: Eye, flight: number, from: Vec3, white: number, ink: number): void {
  if (flight >= CARRIED.gone) return;
  const d = pointAt(from, flight);
  const depth = d.x * eye.fx + d.y * eye.fy + d.z * eye.fz;
  if (depth < 0.08) return;
  // (A hair to the right and down of a cell's edge: the middle of an even screen is one, and a sum's last figure must not choose.)
  const x = Math.floor(w / 2 + ((d.x * eye.rx + d.y * eye.ry + d.z * eye.rz) / depth) * eye.focal + 0.01);
  const y = Math.floor(h / 2 - ((d.x * eye.ux + d.y * eye.uy + d.z * eye.uz) / depth) * eye.focal + 0.01);
  const put = (a: number, b: number, c: number): void => { if (a >= 0 && b >= 0 && a < w && b < h) cells[b * w + a] = c; };
  put(x, y, flight < CARRIED.arms ? white : ink);
  if (flight < CARRIED.arms) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) put(x + a, y + b, ink);
}

/* ---------------------------------------------------------------- the picture */

/** The opening from inside is drawn till here: under the soup until its own light is all there, or until its colours have thinned away. */
export const opensTill = (): number => (SOUP.on && SEEING.layer !== 'weight' ? SOUP.to : OPENING.gone);
const stillOpens = (f: number): boolean => (SOUP.on && SEEING.layer !== 'weight' ? soupNeedsOpening(f) : f < OPENING.gone);

/** The picture last made, a cell each (0: nothing of the opening there), and what it was made of: asked for again, it is given again. */
let made: { key: string; of: object | null; palette: Palette | null; cells: Uint32Array } = { key: '', of: null, palette: null, cells: new Uint32Array(0) };
/** A universe whose pour was not made yet when it was first looked at: the pictures since it was (its colours come up over `OPENING.handover` of them, never at once). */
const SINCE = new WeakMap<object, number>();

/**
 * The opening as it is seen from the place (`x`, `y`) of the map at share `f`, the way `eye` looks: laid on `sky`; false: there is none (any more). `from`: the way to the
 * point it all comes out of (toward the middle of the galaxy, from its far end). `clock`: ms, the rings' beat, the map's own. `calm` (motion off): no rush.
 */
export function openingSky(sky: Uint32Array, w: number, h: number, eye: Eye, cycle: World, f: number, x: number, y: number, palette: Palette, pageGiven: number, clock: number, calm: boolean, from: Vec3): boolean {
  if (!stillOpens(f)) return false;
  const pour = pourOf(cycle, calm ? Infinity : OPENING.late);
  let since = SINCE.get(cycle) ?? (pour === null ? 0 : OPENING.handover);
  if (pour !== null && since < OPENING.handover) since += 1;
  SINCE.set(cycle, since);
  const at = aimAt(eye, w, h, x, y);
  const key = `${aimed.key} ${f} ${clock} ${pageGiven} ${calm} ${pour === null} ${since} ${SEEING.layer} ${SOUP.on} ${from.x} ${from.y} ${from.z}`;
  if (made.key !== key || made.of !== cycle || made.palette !== palette) {
    if (made.cells.length !== w * h) made.cells = new Uint32Array(w * h);
    Object.assign(made, { key, of: cycle, palette });
    paint(made.cells, w, h, eye, at, cycle, pour, since / OPENING.handover, f, x, y, palette, pageGiven === 0 ? pixel(0, 0, 0) : pageGiven, clock, calm, from);
  }
  const { cells } = made;
  for (let i = 0; i < cells.length; i += 1) if (cells[i] !== 0) sky[i] = cells[i];
  return true;
}
/** The sky's own light (`cells`) over the finished picture: nothing of the galaxy itself shows before `OPENING_INSIDE.shows`, and then dot by dot. */
export function openingOver(pixels: Uint32Array, cells: Uint32Array, f: number): void {
  const show = ease(clamp01((f - OPENING_INSIDE.shows[0]) / (OPENING_INSIDE.shows[1] - OPENING_INSIDE.shows[0])));
  const { luck } = lucks;
  if (show >= 1 || cells.length !== pixels.length || luck.length !== pixels.length) return;
  for (let i = 0; i < cells.length; i += 1) if (cells[i] !== 0 && luck[i] >= show) pixels[i] = cells[i];
}

function paint(cells: Uint32Array, w: number, h: number, eye: Eye, at: Int32Array, cycle: World, pour: Pour | null, up: number, f: number, x: number, y: number, palette: Palette, page: number, clock: number, calm: boolean, from: Vec3): void {
  OPENING_WORK.inked += cells.length;
  const { places, inks } = placesOf(cycle);
  // The map's own moments (`drawOpening`).
  const flight = calm ? 1 : clamp01(f / OPENING.flight);
  const infant = clamp01((f - OPENING.flight) / (OPENING.pour - OPENING.flight));
  const t = clamp01((f - OPENING.pour) / (OPENING.full - OPENING.pour));
  const soup = SOUP.on && SEEING.layer !== 'weight';
  const thin = soup ? 0 : clamp01((f - OPENING.full) / (OPENING.gone - OPENING.full));
  const ground = dye(palette, 'nigrosine');
  const dusk = mix(ground, dye(palette, 'royal-blue'), 0.35);
  const black = pixel(0, 0, 0);
  // (Out of the crunch's black by degrees: from inside there is no pale flash.)
  const floor = flight < 1 ? mix(black, dusk, ease(flight)) : mix(mix(dusk, ground, ease(infant)), page, ease(thin));
  const ramp = openingRamp(inks, palette, ground);
  const near = nearOf(cycle, x, y, from);
  cells.fill(floor);
  const glow = up * ease((flight - 0.5) / 0.5);
  if (pour !== null && places.length > 0 && glow > 0) {
    const flow = calm ? 0 : ((clock / OPENING.rings) * TAU) / 5;
    const reach = 512;
    const { lit: hard, lift, rims } = openingLight(infant, t, thin, flow, reach);
    // (Drawn so much larger than on the map, a heart's sharp rim would be a disc: a soft one.)
    const lit = hard.map((_, d) => { let sum = 0; for (let k = -5; k <= 5; k += 1) sum += hard[Math.min(reach - 1, Math.abs(d + k))]; return sum / 11; });
    // (And its light so much nearer is no brighter: over that breadth the palest ink would be a flat white disc.)
    const near1 = 1 - ease(t);
    for (let d = 0; d < reach; d += 1) lit[d] += (1 - Math.exp(-0.85 * lit[d]) - lit[d]) * near1;
    const front = openingFront(t);
    const { luck, dither } = lucks;
    const { owner, other, blend, far: fars, level: levels } = pour;
    // (As the colours pour, each area comes to the size the map has it: what the soup begins from.)
    const less = near.size.map((s) => 1 / (1 + (s - 1) * near1));
    const goes = ease(thin);
    // (And the nearer the brighter, while it is larger than the map has it.)
    const most = near.size.reduce((a, s) => Math.max(a, s), 1);
    const gain = near.size.map((s) => 1 + (0.72 + 0.6 * (s / most) - 1) * near1);
    for (let c = 0; c < cells.length; c += 1) {
      const own = luck[c];
      if (own >= glow) continue;
      const g = at[c];
      // (Two lucks out of one: its last figures are as good as its first.)
      const again = own * 256 - Math.floor(own * 256);
      const whose = again * 255 < blend[g] ? other[g] : owner[g];
      const level = levels[g];
      if (thin > 0 && 0.5 * again + 0.5 * level < thin * 1.02) {
        if (own < goes) cells[c] = 0;
        continue;
      }
      const far = fars[g];
      const d = far * less[whose];
      let v = lit[d < reach ? d | 0 : reach - 1];
      const age = t <= 0 ? -1 : front - far;
      if (age >= 0) v += (age < 16 ? age / 16 : 1) * (level * lift[far < reach ? far | 0 : reach - 1] + (age < reach ? rims[age | 0] : 0) * (0.16 + 0.5 * level));
      const n = v * gain[whose] * 4 + dither[c];
      if (n >= 1) cells[c] = ramp[whose * 5 + (n > 4 ? 4 : n | 0)];
      else if (own < goes) cells[c] = 0;
    }
  }
  if (flight < 1) {
    rush(cells, w, h, eye, near, ramp, flight, from);
    const { full } = collapseInks(cycle, palette);
    const white = dye(palette, 'white');
    drawPoint(cells, w, h, eye, flight, from, white, full.length === 0 ? white : full[Math.floor(clock / KNOT.step) % full.length]);
  }
  // FOUR WAYS OF SEEING, WEIGHT: on the map's own scale, as the map's opening is, and thinning as the chart comes.
  if (SEEING.layer === 'weight') {
    const keeps = 1 - ease((f - OPENING.full) / (OPENING.gone - OPENING.full));
    weighLight(cells, w, palette, page, keeps);
    if (keeps >= 1) for (let i = 0; i < cells.length; i += 1) if (cells[i] === 0) cells[i] = page;
  }
}
