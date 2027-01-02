import { mix, pixel } from '../engine';
import { centreAt, drawnIn } from './drawing-in';
import { reachAt } from './ending';
import { BAND_OUT, c01, luck, soft } from './mass-holes';
import { H, W, type Cycle, type HolePlaces, type RailState } from './rails';

/**
 * THE ONE CENTRE, the way into its dark (docs/cosmology.md, "The ending"): a phase with a width, and no line. What the edge comes for is, from outside in: one last flare of gold where
 * much comes together (friction has its last peak there; one by itself hardly flares), drawn long along its fall, reddened, its light gone, its form gone, and one pale dot at its own place.
 * The steps and the inks are THE DRAWING OUT's (`mass-holes.ts` `BAND_OUT`, `mass-draw.ts`), laid round a disc in place of a straight edge.
 *
 * Only while every galaxy is a cell (the whole map, the resting view): nearer by it has a shape of its own, and `rim-look.ts` has it.
 * `gatherBand` before the web is drawn says which galaxies the web leaves to it (`BANDED`); `paintBand` after. Pure: no clock, no random (`luck` is seeded by the galaxy).
 */

/** How wide the way in is, in map widths: it grows with the dark, up to `most`; and it is never more than `left` of the way from the edge to the last place, so that what is left stays lit to the end. */
const WIDE = { from: 0.022, by: 0.36, most: 0.115, left: 0.42 };
/** Where together is counted: squares of the map. */
const [GW, GH] = [200, 100];
let counts = new Float32Array(GW * GH);
let blurred = new Float32Array(GW * GH);

/** The galaxies that are in the band now (1), by their number on the map. */
export let BANDED: Uint8Array | null = null;
let flags = new Uint8Array(0);
/** Those in it: which, how far through, how strong the flare may be there, which way is out. */
let [which, steps, flares, outX, outY] = [new Int32Array(0), new Float32Array(0), new Float32Array(0), new Float32Array(0), new Float32Array(0)];
/** (And how warm the last light makes each.) */
let warms = new Float32Array(0);
let many = 0;

/**
 * THE LAST LIGHT: once the dark has come round and there is only an island left, all of it is pulled from every side, and warms: the more the nearer to the edge, by how far the dark has come (map widths). So the last
 * there is to see is the brightest. `most`: how far towards gold.
 */
const ISLE = { from: 0.34, to: 0.47, most: 1 };
/** Where in the band the flare is. */
const flareAt = (s: number): number => soft((s + 0.2) / 0.2) * (1 - soft((s - 0.13) / 0.11));

/** Who is in the band at this moment; none, and nothing for the web to leave out, where the switch is off. */
export function gatherBand(cycle: Cycle & HolePlaces, rails: RailState): void {
  many = 0;
  BANDED = null;
  const centre = centreAt(cycle, rails.f);
  if (centre === null) return;
  const reach = reachAt(rails.f);
  if (!(reach > 0)) return;
  const n = cycle.matter.n;
  if (flags.length !== n) {
    flags = new Uint8Array(n);
    [which, steps, flares, outX, outY] = [new Int32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n)];
    warms = new Float32Array(n);
  } else flags.fill(0);
  counts.fill(0);
  const wide = Math.max(0.006, Math.min(WIDE.most, WIDE.from + WIDE.by * reach, WIDE.left * (Math.hypot(W / 2, H / 2) - reach)));
  const isle = ISLE.most * soft((reach - ISLE.from) / (ISLE.to - ISLE.from));
  const last = Math.hypot(W / 2, H / 2);
  const far = isle > 0 ? last + 1 : reach + wide * 1.32;
  const { matterX, matterY, matterIn } = rails;
  for (let i = 0; i < n; i += 1) {
    if (matterIn[i] === 1) continue;
    const [x, y] = [matterX[i], matterY[i]];
    counts[Math.min(GH - 1, ((y / H) * GH) | 0) * GW + Math.min(GW - 1, ((x / W) * GW) | 0)] += 1;
    let dx = x - centre.x;
    let dy = y - centre.y;
    dx = dx > W / 2 ? dx - W : dx < -W / 2 ? dx + W : dx;
    dy = dy > H / 2 ? dy - H : dy < -H / 2 ? dy + H : dy;
    const d2 = dx * dx + dy * dy;
    if (d2 > far * far) continue;
    const d = Math.sqrt(d2);
    const own = BAND_OUT.own * (luck(i, 2) - 0.5);
    const s = 1 - (d - reach) / wide;
    const flare = Math.max(flareAt(s + own), 0);
    const warm = isle > 0 ? isle * (1 - 0.4 * c01((d - reach) / Math.max(0.01, last - reach))) * (0.7 + 0.3 * luck(i, 9)) : 0;
    if (!(s + own > BAND_OUT.long) && !(flare > 0) && !(warm > 0.02)) continue;
    flags[i] = 1;
    which[many] = i;
    steps[many] = Math.max(-0.3, Math.min(1, s + own));
    warms[many] = warm;
    flares[many] = flare;
    outX[many] = d > 0 ? dx / d : 1;
    outY[many] = d > 0 ? dy / d : 0;
    many += 1;
  }
  if (many > 0) BANDED = flags;
  // (Softened twice by its neighbours, round the map's edges: a thread counts as one thing.)
  for (let pass = 0; pass < 2; pass += 1) {
    for (let y = 0; y < GH; y += 1) {
      const [up, here, down] = [((y + GH - 1) % GH) * GW, y * GW, ((y + 1) % GH) * GW];
      for (let x = 0; x < GW; x += 1) {
        const [l, r] = [x === 0 ? GW - 1 : x - 1, x === GW - 1 ? 0 : x + 1];
        blurred[here + x] = (counts[up + l] + counts[up + x] + counts[up + r] + counts[here + l] + counts[here + x] + counts[here + r] + counts[down + l] + counts[down + x] + counts[down + r]) / 9;
      }
    }
    [counts, blurred] = [blurred, counts];
  }
}

/** The run of heat: ember, rust, amber, gold, near white; then the red, the dull, and the pale of a place. */
const HEATS: readonly (readonly [number, number, number, number])[] = [[0, 92, 26, 40], [0.3, 196, 74, 34], [0.55, 246, 146, 40], [0.8, 255, 204, 84], [1, 255, 244, 206]];
const [RED, DULL, PLACE] = [pixel(176, 18, 34), pixel(122, 84, 84), pixel(190, 208, 255)];
const HEAT = Uint32Array.from({ length: 65 }, (_, n) => {
  const v = n / 64;
  let k = 0;
  while (k < HEATS.length - 2 && v > HEATS[k + 1][0]) k += 1;
  const [a, b] = [HEATS[k], HEATS[k + 1]];
  return mix(pixel(a[1], a[2], a[3]), pixel(b[1], b[2], b[3]), (v - a[0]) / (b[0] - a[0]));
});

/** Where the map lies on the grid (`View`). */
type BandView = { s: number; ox: number; oy: number; ws: number; hs: number };
const ROUNDS = 12;
/** The band laid, those farthest out first. `ink`: a galaxy's own, as the web would have drawn it. */
export function paintBand(pixels: Uint32Array, w: number, h: number, { s: per, ox, oy, ws, hs }: BandView, cycle: Cycle, rails: RailState, ground: number, ink: (i: number) => number): void {
  if (many === 0) return;
  const even = cycle.matter.n / (GW * GH);
  const { long: L, red: R, light: D, form: F, was: P } = BAND_OUT;
  const lay = (x: number, y: number, colour: number, a: number): void => {
    const [cx, cy] = [Math.floor(x), Math.floor(y)];
    if (cx >= 0 && cx < w && cy >= 0 && cy < h) pixels[cy * w + cx] = a >= 1 ? colour : mix(ground, colour, a);
  };
  for (let round = 0; round < ROUNDS; round += 1) for (let n = 0; n < many; n += 1) {
    const s = steps[n];
    if (Math.min(ROUNDS - 1, Math.max(0, ((s + 0.3) / 1.3) * ROUNDS) | 0) !== round) continue;
    const i = which[n];
    const [ux, uy] = [outX[n], outY[n]];
    let x = rails.matterX[i] * per - ox;
    let y = rails.matterY[i] * per - oy;
    x -= ws * Math.floor(x / ws);
    y -= hs * Math.floor(y / hs);
    if (x > w + 12 && x - ws > -12) x -= ws;
    if (y > h + 12 && y - hs > -12) y -= hs;
    if (x < -12 || x > w + 12 || y < -12 || y > h + 12) continue;
    if (s >= P + 0.035) {
      // What it was is gone: one pale dot, all alike, at its own place.
      lay(x, y, PLACE, 0.95);
      continue;
    }
    if (s >= F + 0.04) {
      // Its form is gone: a few dull specks round its place.
      const specks = 4 + Math.round(3 * luck(i, 5));
      const wide = 4 + 9 * c01((s - F) / (P - F));
      for (let q = 0; q < specks; q += 1) lay(x + (luck(i, q, 1) - 0.5) * wide, y + (luck(i, q, 2) - 0.5) * wide, DULL, 0.75);
      continue;
    }
    const together = counts[Math.min(GH - 1, ((rails.matterY[i] / H) * GH) | 0) * GW + Math.min(GW - 1, ((rails.matterX[i] / W) * GW) | 0)] / even;
    const long = soft((s - L) / 0.14);
    const red = soft((s - R) / 0.1);
    const dull = soft((s - D) / 0.09);
    const hot = Math.max(flares[n] * BAND_OUT.flare * soft((together - 0.5) / 2.2), warms[n] * (1 - red));
    const fresh = ink(i);
    const heated = hot > 0 ? mix(fresh, HEAT[Math.round(64 * Math.min(1, 0.4 + 0.6 * hot * (0.85 + 0.15 * luck(i, 8))))], Math.min(1, 2 * hot)) : fresh;
    const colour = mix(mix(heated, RED, 0.94 * red), DULL, dull);
    // (Its own light until it is changed; from then on as bright as what is round it makes it.)
    const light = 1 + (Math.min(1, 0.45 + 0.3 * together) * (1 - 0.12 * dull) - 1) * red;
    const length = Math.max(1, Math.round((1 + 6 * long) * (long > 0 ? 0.7 + 0.6 * luck(i, 3) : 1)));
    for (let q = 0; q < length; q += 1) lay(x + ux * q, y + uy * q, colour, light * (1 - 0.5 * (q / length)));
    if (hot > 0.35 && luck(i, 12) < hot) {
      lay(x + 1, y, colour, 1);
      lay(x, y + 1, colour, 0.8);
    }
    // (The last there are burn larger: a few cells each, whole ones.)
    if (warms[n] > 0.5 && red < 0.5) {
      lay(x + 1, y, colour, 1);
      lay(x, y + 1, colour, 1);
      lay(x + 1, y + 1, colour, 0.9);
      if (luck(i, 13) < (warms[n] - 0.5) * 2) for (const [dx, dy] of [[-1, 0], [2, 1], [0, -1], [1, 2]]) lay(x + dx, y + dy, colour, 0.6);
    }
  }
}
/**
 * What is left of a black hole once it has joined: its record, pale dust along the edge at the spot where it went in (a horizon is not torn from outside: it joins, and then its record is drawn out). It starts as
 * one thread, is drawn out both ways, frays and is gone: the earlier the hole was born the longer, the heavier the thicker. `minutes` are of an hour.
 */
export const RECORD = { stays: 1, drawn: 0.45, short: 0.03, long: 0.13, grains: 240, frays: 0.012 };
const MINUTE = 1 / 60;
export function paintRecords(pixels: Uint32Array, w: number, h: number, { s: per, ox, oy, ws, hs }: BandView, cycle: Cycle & HolePlaces, rails: RailState, ground: number): number {
  const centre = centreAt(cycle, rails.f);
  if (centre === null) return 0;
  const { coast, joins } = drawnIn(cycle);
  const reach = reachAt(rails.f);
  const born = cycle.holes.map((hole) => hole.born);
  const [first, last] = [Math.min(...born), Math.max(...born)];
  let [laid, heaviest] = [0, 1];
  for (let k = 0; k < cycle.holes.length; k += 1) if (k !== centre.hole) heaviest = Math.max(heaviest, cycle.holes[k].mass0 + cycle.feeds[k].length * cycle.unit);
  for (let k = 0; k < cycle.holes.length; k += 1) {
    const age = (rails.f - joins[k]) / MINUTE;
    if (k === centre.hole || !(age >= 0) || age > RECORD.stays) continue;
    let dx = coast.x[k] - coast.x[centre.hole];
    let dy = coast.y[k] - coast.y[centre.hole];
    dx -= W * Math.round(dx / W);
    dy -= H * Math.round(dy / H);
    const at = Math.atan2(dy, dx);
    const early = last > first ? (last - born[k]) / (last - first) : 1;
    const heavy = Math.sqrt((cycle.holes[k].mass0 + cycle.feeds[k].length * cycle.unit) / heaviest);
    const half = (RECORD.short + (RECORD.long - RECORD.short) * early) * soft(0.15 + age / RECORD.drawn);
    const gone = soft((age - RECORD.drawn) / (RECORD.stays - RECORD.drawn));
    const grains = Math.round(RECORD.grains * (0.35 + 0.65 * heavy) * (0.5 + 0.5 * early));
    const thick = 0.0016 + 0.003 * heavy;
    for (let q = 0; q < grains; q += 1) {
      if (luck(k, q, 51) < gone) continue;
      const along = 2 * luck(k, q, 52) - 1;
      // (One strand that wanders a little, and the dust about it that comes loose, most at its ends.)
      const wander = 0.5 + 0.5 * Math.sin(along * 5 + k);
      const out = thick * (0.4 + wander + 0.8 * luck(k, q, 53)) + RECORD.frays * luck(k, q, 54) ** 3 * (0.2 + gone + Math.abs(along) * soft(age / RECORD.drawn));
      const turn = at + (along * half) / Math.max(reach, 0.05);
      let x = (centre.x + Math.cos(turn) * (reach + out)) * per - ox;
      let y = (centre.y + Math.sin(turn) * (reach + out)) * per - oy;
      x -= ws * Math.floor(x / ws);
      y -= hs * Math.floor(y / hs);
      const [cx, cy] = [Math.floor(x), Math.floor(y)];
      if (cx >= w || cy >= h) continue;
      // (Where the dark has closed on itself the spot beside one edge may lie behind another: nothing is seen there.)
      let ax = Math.cos(turn) * (reach + out);
      let ay = Math.sin(turn) * (reach + out);
      ax -= W * Math.round(ax / W);
      ay -= H * Math.round(ay / H);
      if (ax * ax + ay * ay < reach * reach) continue;
      pixels[cy * w + cx] = mix(ground, PLACE, 0.95 - 0.45 * gone - 0.25 * Math.abs(along));
      laid += 1;
    }
  }
  return laid;
}

/** Who is in the band and how far through, as last gathered: for the check. */
export const bandSeen = (): { i: number; s: number; flare: number }[] => Array.from({ length: many }, (_, n) => ({ i: which[n], s: steps[n], flare: flares[n] }));
