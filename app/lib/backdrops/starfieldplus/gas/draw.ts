/**
 * INTO A GAS WORLD: the one drawer, from the ball seen whole to the dark. Every cell looks along its own line into one air (`skin.ts`): far off the line meets the tops of the clouds and
 * takes their colour; near, the same tops have height, and the line goes on between them through three decks, each with clear air under it, dimmer and warmer the deeper. What
 * reaches the eye is worked out at a net of points; the clouds' own fine marks are put in at every cell where they can still be told.
 */
import { pixel } from '../../engine';
import type { GasLook } from './looks';
import { FAR, GOES, NONE, type Ring, SURE, TONES, followAll, less, lookAll, ringRound, rowOf, toldTo } from './near';
import { BENT_BY, RING, bentBy, ringShown, tallest, tendRing } from './rings';
import { tendRows } from './rows';
import { LEVELS, WINDOW, type Skin, calm, ready } from './skin';
import { type Room, levelsTo, roomFor, roomPiece } from './tops';
import { DEEP } from './way';

export type GasView = {
  /** The disc's middle and radius on the screen, as the page has them; the camera's height over the clouds in radii, and its focal length in cells. */
  cx: number; cy: number; r: number; height: number; focal: number;
  /** The height the wheel is taking it to (absent: it hangs still). */
  goes?: number;
  /** How far the near clouds have come (0: there are none yet, 1 or absent: wholly): as they come they rise out of their decks, the nearest first (`near.ts` `toldTo`), and `comesIn`: how much of that a step is. */
  comes?: number; comesIn?: number;
  /** The clock, in steps of a sixtieth, and how high the camera will be so many steps on (absent: nothing is foretold, what is near is worked out at once). */
  now?: number; later?: (steps: number) => number;
  /** Toward its sun, and the world's own frame, both in the frame facing it: x right, y down, z away. */
  lx: number; ly: number; lz: number; frame: ArrayLike<number>;
  /** The sun's own colour (0 to 1 each), the page's black, the sky's clock. */
  sun: readonly [number, number, number]; black: number; clock: number;
  /** What the page paints its empty cells (the picture's 0) after; absent: the black. */
  ground?: number;
  /** A second sun, as strong as `lit` of the first. */
  two?: { x: number; y: number; z: number; lit: number; sun: readonly [number, number, number] };
  /** Where it has a ring: its inner and outer edge in radii (its shadow falls on the clouds). */
  ring?: readonly [number, number];
  /** Which ring it is (its ringlets are drawn by lot from it), and half how wide its sun stands in its sky (radians): how soft a shadow's edge is. */
  ringOf?: number; sunWide?: number;
  /** Its moons, in its own frame, in its radii, and how big. */
  moons?: readonly { x: number; y: number; z: number; r: number }[];
  /** Everything through a dye (the ways of seeing): dark to pale; absent: its own colours. */
  dye?: readonly (readonly [number, number, number])[];
  still?: boolean;
};

/** A view with every field there, in one order, whatever it has none of said so: the browser makes the drawer's quick code for one shape of it, and threw that away each time a ring, a moon or the wheel's way came or went. */
export const viewed = (v: GasView): GasView => ({
  cx: v.cx, cy: v.cy, r: v.r, height: v.height, focal: v.focal, goes: v.goes, comes: v.comes ?? 1, comesIn: v.comesIn ?? 0, now: v.now, later: v.later, lx: v.lx, ly: v.ly, lz: v.lz, frame: v.frame, sun: v.sun, black: v.black, clock: v.clock, ground: v.ground,
  two: v.two, ring: v.ring, ringOf: v.ringOf, sunWide: v.sunWide, moons: v.moons, dye: v.dye, still: v.still,
});

const TAU = Math.PI * 2;
const BAYER = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16));
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (v: number): number => { const c = clamp01(v); return c * c * (3 - 2 * c); };
/** How many cells apart the net's points are. */
export const NET = 4;
/** What the last picture did, for the checks. (Fractions to begin with: `RING` in `rings.ts` says why.) */
export const DONE = { nodes: 0.5, looks: 0.5, rows: 0.5, fine: 0.5 };

/** Under this height over the middle top one is among the first clouds, at the middle top wholly (in radii). */
const AMONG = 0.32 * DEEP;

/** Colour by height and dust, 64 x 16, worked out once a look. */
const inks = new WeakMap<GasLook, Float32Array>();
function inksOf(look: GasLook): Float32Array {
  const has = inks.get(look);
  if (has !== undefined) return has;
  const at = new Float32Array(64 * 16 * 3);
  for (let d = 0; d < 16; d += 1) {
    const dust = d / 15;
    for (let n = 0; n < 64; n += 1) {
      const v = 0.5 + (n / 63 - 0.5) * look.contrast;
      for (let c = 0; c < 3; c += 1) {
        const brown = look.belt[c] + (look.dust[c] - look.belt[c]) * dust;
        const low = look.deep[c] + (brown - look.deep[c]) * clamp01((dust - 0.12) * 1.8);
        const ice = look.ice[c] + (look.dust[c] - look.ice[c]) * 0.55 * Math.max(0, dust - 0.62) * 2;
        const a = ease((v - 0.16) / 0.26), b = ease((v - 0.38) / 0.3), e = ease((v - 0.72) / 0.24) * (1 - 0.8 * ease((dust - 0.6) / 0.3));
        let s = low + (brown - low) * a;
        s += (ice - s) * b;
        s += (look.fresh[c] - s) * e;
        at[(d * 64 + n) * 3 + c] = s * (0.8 + 0.2 * ease(v * 1.5)) * (1 - look.veil) + look.haze[c] * look.veil;
      }
    }
  }
  inks.set(look, at);
  return at;
}

const eye = new Float64Array(3), at0 = new Float64Array(3), across = new Float64Array(3), down = new Float64Array(3), sun = new Float64Array(3), sun2 = new Float64Array(3);
/**
 * Where the camera is and the way each cell looks, in the world's frame. The horizon stands where the page has the disc's top, and the lines go out from the middle of the screen as
 * from any camera's: seen whole, the disc is the page's disc.
 */
function seat(w: number, h: number, v: GasView): void {
  const m = v.frame;
  const away = 1 + v.height;
  let [ex, ey] = [w / 2 - v.cx, h / 2 - v.cy];
  const el = Math.hypot(ex, ey);
  [ex, ey] = el < 1e-6 ? [0, -1] : [ex / el, ey / el];
  // (A small ball off to the side is drawn round, as if looked at straight on.)
  const aside = Math.min(el * ease((v.r / v.focal - 0.3) / 0.6), v.r);
  const [px, py] = [v.cx + ex * aside, v.cy + ey * aside];
  const tilt = Math.asin(Math.min(1, 1 / away)) - Math.atan((v.r - aside) / v.focal);
  const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)];
  for (let n = 0; n < 3; n += 1) {
    const [x, y, z] = [m[n * 3], m[n * 3 + 1], m[n * 3 + 2]];
    const ahead = (x * ex + y * ey) * sin + z * cos;
    const up = (x * ex + y * ey) * cos - z * sin;
    const right = y * ex - x * ey;
    eye[n] = -z * away;
    across[n] = (up * ex - right * ey) / v.focal;
    down[n] = (up * ey + right * ex) / v.focal;
    at0[n] = ahead - across[n] * px - down[n] * py;
    sun[n] = x * v.lx + y * v.ly + z * v.lz;
    if (v.two !== undefined) sun2[n] = x * v.two.x + y * v.two.y + z * v.two.z;
  }
}
/** The same lines, for whatever else is seen from here (the ring, the lightning). Read it before the next world is drawn. */
export function gasRays(w: number, h: number, v: GasView): { eye: Float64Array; at: Float64Array; across: Float64Array; down: Float64Array; sun: Float64Array } {
  seat(w, h, v);
  return { eye, at: at0, across, down, sun };
}

function atan2Fast(y: number, x: number): number {
  const ax = Math.abs(x), ay = Math.abs(y);
  if (ax + ay === 0) return 0;
  const a = Math.min(ax, ay) / Math.max(ax, ay), s = a * a;
  let r = ((((((0.0028662257 * s - 0.0161657367) * s + 0.0429096138) * s - 0.0752896400) * s + 0.1065626393) * s - 0.1420889944) * s + 0.1999355085) * s - 0.3333314528;
  r = r * s * a + a;
  if (ay > ax) r = Math.PI / 2 - r;
  if (x < 0) r = Math.PI - r;
  return y < 0 ? -r : r;
}

/** The net: at each point the light that comes along the line (red, green, blue), how much of what is behind is hidden, and where the clouds' own marks are read: the map's square, how fine, how strongly. */
/** The sun's line over the map under the camera (its shadows drawn some twice as long as they are, or one wouldn't see them): one of the map's squares toward the sun, how fast it rises over that (both in the decks' measure), and how far a shadow can reach. */
const LINE = { x: 0, y: 0, falls: 1, far: 1, deep: 0, x0: 0, y0: 0, narrow: 1, key: 0 };
/** (Said here again as plain numbers: they are asked for at every cell.) */
const SIDE: number = WINDOW, EDGE = SIDE - 1;
/** How far a line has come over the map, toward the eye, for each step it is over the sheet; and how far apart it is asked what stands there (in three hops while the view moves, four at rest); and how much of a block is read from the finer of its two levels. */
const V = Float64Array.from([0, 0, 60, 0]);
/**
 * What a line meets on its way down to the sheet at (`x`, `y`): the first thing that stands as high as the line is there, asked at a few heights; else the sheet itself. Its square's number in
 * the level. (`s`: the level's squares in one of the map's; `up`: this cell's own part of a step.)
 */
function topsAt(high: Uint8Array, stands: Uint8Array, tile: number, x: number, y: number, s: number, up: number): number {
  const many = SIDE >> tile, last = many - 1;
  const vx = (V[0] * s) / 255, vy = (V[1] * s) / 255;
  const hop = V[2];
  for (let z = 240 - (0.75 - 0.75 * up) * hop; z > 0; z -= hop) {
    // (First by the tiles, a small map always at hand: most have nothing so high.)
    const cy = ((y + vy * z) | 0) & EDGE, cx = ((x + vx * z) | 0) & EDGE;
    if (stands[((cy >> tile) & last) * many + (cx >> tile)] < z) continue;
    const q = cy * SIDE + cx;
    if (high[q] >= z) return q;
  }
  return ((y | 0) & EDGE) * SIDE + ((x | 0) & EDGE);
}
/** The net: at each point the light that comes along the line (red, green, blue), how much of what is behind is hidden, and where the clouds' own marks are read: the map's square, how fine, how strongly. */
let R = new Float32Array(0), G = new Float32Array(0), B = new Float32Array(0), A = new Float32Array(0), X = new Float32Array(0), Y = new Float32Array(0), L = new Float32Array(0), M = new Float32Array(0), T = new Float32Array(0), E = new Float32Array(0), Q = new Float32Array(0);

/** The net's lists, for so many points. (For the most there can be, once: made anew at every size a growing ball came to, they were some twenty lists a picture to make and to clear away.) */
function netOf(many: number): void {
  const list = () => new Float32Array(many), marks = () => new Uint8Array(many);
  R = list(); G = list(); B = list(); A = list(); X = list(); Y = list(); L = list(); M = list(); T = list(); E = list(); Q = list();
  CO = list(); UP = list(); HS = list(); FA = list(); EA = list(); NO = list(); NC = list(); NR = list(); CO0 = list(); UP0 = list(); FR = list(); FG = list(); FB = list();
  HID = marks(); OPEN = marks(); ROWS = marks();
}
/** Draws the world over what is there. */
export function drawGas(pixels: Uint32Array, w: number, h: number, v: GasView, look: GasLook, skin: Skin, rows = 400): void {
  const { air } = skin;
  const ink = inksOf(look);
  seat(w, h, v);
  const { height, focal } = v;
  const away = 1 + height;
  const hazeHigh = 0.004 + 0.012 * clamp01(height * 6);
  // Which part of the screen: the disc and its air; from low down, all of it.
  const all = height < 0.12;
  const reach = v.r * (1 + hazeHigh * 7) + 4;
  const x0 = all ? 0 : Math.max(0, Math.floor(v.cx - reach)), x1 = all ? w - 1 : Math.min(w - 1, Math.ceil(v.cx + reach));
  const y0 = all ? 0 : Math.max(0, Math.floor(v.cy - reach)), y1 = all ? h - 1 : Math.min(h - 1, Math.ceil(v.cy + reach));
  if (x0 > x1 || y0 > y1) return;
  // (A small ball's haze is a cell or two high: a wide net made beads of it all round.)
  // (While one rolls in or out near by, a wider one does: nothing hangs still long enough for it to show.)
  const moves = v.still !== true && v.goes !== undefined && Math.abs(v.goes - height) > 0.03 * (Math.abs(height) + DEEP);
  const step = Math.max(1, Math.min(v.r < 130 ? NET / 2 : moves ? NET + 2 : NET, Math.floor(v.r / 10)));
  const cols = Math.floor((x1 - x0) / step) + 2, lines = Math.floor((y1 - y0) / step) + 2;
  if (R.length < cols * lines) netOf(Math.max(cols * lines, netMost(w, h)));
  // Under the camera.
  const perRad = air.w / TAU;
  const lat0 = Math.asin(eye[1] / away), lon0 = Math.atan2(eye[0], eye[2]);
  const camX = lon0 * perRad, camY = (Math.PI / 2 - lat0) * perRad;
  const texel = TAU / air.w;
  // The camera's own east, north and up, for the short sums near by.
  const cosLat = Math.max(0.05, Math.cos(lat0));
  const ux = eye[0] / away, uy = eye[1] / away, uz = eye[2] / away;
  const el = Math.hypot(ux, uz) || 1;
  const eX = uz / el, eZ = -ux / el;
  const nX = uy * eZ, nY = uz * eX - ux * eZ, nZ = -uy * eX;
  const sunUp = ux * sun[0] + uy * sun[1] + uz * sun[2], sunE = eX * sun[0] + eZ * sun[2], sunN = nX * sun[0] + nY * sun[1] + nZ * sun[2];
  // (In steps, so that what is worked out by it holds for a while: a forty-eighth of a turn, a tenth of its height.)
  const turnS = Math.round((Math.atan2(sunN, sunE) / TAU) * 48), lowS = Math.round(Math.log(Math.max(0.3, (Math.max(0, sunUp) / Math.max(0.05, Math.hypot(sunE, sunN))) * 0.45)) / Math.log(1.1)), fallsS = 1.1 ** Math.min(10, lowS);
  Object.assign(LINE, { x: Math.cos((turnS / 48) * TAU) / cosLat, y: -Math.sin((turnS / 48) * TAU), falls: fallsS, far: 1 / fallsS, key: (turnS + 48) * 100 + Math.min(10, lowS) + 50, x0: camX, y0: camY, narrow: cosLat, deep: ease((0.6 - height) / 0.45) });
  const clear = Math.max(height + 0.04 * DEEP, DEEP * 0.1);
  const want = Math.min(LEVELS, Math.max(0, Math.log2((texel * focal) / Math.max(1e-9, clear * 1.5))));
  // (While a ring of near clouds is being made the map's rows give way to it: an old ring shows, a map a little coarse hardly does.)
  const ringing = RING.made > 0;
  RING.made = 0;
  DONE.rows = tendRows(skin, camX, camY, want, ringing && v.still !== true ? rows / 2 : rows, LINE, v.still === true, height < DEEP * 4);
  const have = ready(skin, want);
  // (A level that has just come is gone over to in a few pictures.)
  skin.fine = v.still === true || skin.fine > have ? have : Math.min(have, skin.fine + 0.12);
  const finest = Math.min(skin.fine, want);
  DONE.fine = finest;
  // How much the clouds' height is to be seen: nothing while they are thinner than a fraction of a cell.
  // (Told line by line, below: a cloud `FAR_OFF` away is a few cells high.)
  const { comes = 1, comesIn = 0 } = v, FAR_OFF = toldTo(height, focal) * comes;
  const relief = FAR_OFF > 0.002 ? 1 : 0;
  const inAir = depthNow(height);
  const [sr, sg, sb] = v.sun;
  const two = v.two;
  if (v.ring !== undefined) ringletsFor(v.ringOf ?? 0);
  const fogFar = 0.09 + height * 2.2;
  // The ring's columns are counted from north, eastward; those the middle of the screen looks along are the middle ones.
  const round = ringRound(focal);
  let from = Infinity, to = -Infinity, highest = -Infinity, lowest = Infinity;
  const mdx = at0[0] + across[0] * w * 0.5 + down[0] * h * 0.4, mdy = at0[1] + across[1] * w * 0.5 + down[1] * h * 0.4, mdz = at0[2] + across[2] * w * 0.5 + down[2] * h * 0.4;
  const middle = atan2Fast(mdx * eX + mdz * eZ, mdx * nX + mdy * nY + mdz * nZ) / TAU;
  flashes(v.clock, camX, camY, height, air.w, air.h);
  let struck = false;
  if (relief > 0) {
    const stands = tallest(height);
    for (let j = 0; j < lines; j += 1) for (let i = 0; i < cols; i += 1) {
      // Which column of the ring this line looks along, and how high (`near.ts`).
      const g = j * cols + i, sx = x0 + i * step + 0.5, sy = y0 + j * step + 0.5;
      const dx = at0[0] + across[0] * sx + down[0] * sy, dy = at0[1] + across[1] * sx + down[1] * sy, dz = at0[2] + across[2] * sx + down[2] * sy;
      const de = dx * eX + dz * eZ, dn = dx * nX + dy * nY + dz * nZ, ground = Math.sqrt(de * de + dn * dn) + 1e-9;
      let turn = atan2Fast(de, dn) / TAU;
      if (turn - middle > 0.5) turn -= 1; else if (turn - middle < -0.5) turn += 1;
      CO[g] = turn * round; EA[g] = de / ground; NO[g] = dn / ground; UP[g] = (dx * ux + dy * uy + dz * uz) / ground;
      if (CO[g] < from) from = CO[g];
      if (CO[g] > to) to = CO[g];
      if (UP[g] > highest) highest = UP[g];
      if (UP[g] < lowest) lowest = UP[g];
    }
    tendRing({ skin, look, ink, focal, height, x: camX, y: camY, perEast: perRad / cosLat, perNorth: perRad, sunUp, sunE, sunN, comes, comesIn, sun: v.sun, day: 1.04 * clamp01(sunUp + 0.1) ** 0.62, black: [v.black & 255, (v.black >>> 8) & 255, (v.black >>> 16) & 255], finest }, { from, to, highest, lowest, now: v.now, later: v.later, still: v.still === true });
    struck = SPARKS.some((p) => p.light > 0);
    const it = ringShown();
    findAll(it, cols * lines, round, camX, camY, perRad / cosLat, perRad, height, ((camX - it.x) / perRad) * cosLat, (it.y - camY) / perRad, stands === Infinity ? Infinity : stands + 0.03, struck);
    // Where the clouds round one cover all, what is behind them isn't asked for.
    const sure = FAR_OFF * SURE;
    const many = cols * lines;
    for (let g = 0; g < many; g += 1) OPEN[g] = FA[g] <= 0 || FA[g] >= sure ? 1 : 0;
    // (A point and all its neighbours: along the rows first, then down.)
    for (let j = 0; j < lines; j += 1) for (let i = 0, g = j * cols; i < cols; i += 1, g += 1) ROWS[g] = OPEN[g] | (i > 0 ? OPEN[g - 1] : 0) | (i < cols - 1 ? OPEN[g + 1] : 0);
    for (let g = 0; g < many; g += 1) HID[g] = (ROWS[g] | (g >= cols ? ROWS[g - cols] : 0) | (g < many - cols ? ROWS[g + cols] : 0)) === 0 ? 1 : 0;
  }
  // (What stands behind the near clouds isn't worked out; should a cell see past them, it is this haze.)
  let [br, bg, bb] = [0, 0, 0];
  if (relief > 0) { SKY[0] = Math.min(0, height); SKY[1] = -0.4; SKY[2] = height; SKY[3] = hazeHigh; SKY[4] = sunUp; SKY[5] = 0; SKY[6] = 1; skyOf(look, v.sun); [br, bg, bb] = [skyC[0] * 0.7, skyC[1] * 0.7, skyC[2] * 0.7];
    // (And from the horizon up the sky's own, by how high one looks: a veil before the sky is seen through, and that haze from under one's feet stood in its gaps as a black scatter.)
    for (let n = 0; n < BEHIND; n += 1) {
      const t = n * BEHIND_STEP;
      SKY[0] = height; SKY[1] = t / Math.sqrt(1 + t * t); SKY[2] = height; SKY[3] = hazeHigh; SKY[4] = sunUp; SKY[5] = 0; SKY[6] = inAir;
      const a = skyOf(look, v.sun); behind[n * 4] = skyC[0] * a; behind[n * 4 + 1] = skyC[1] * a; behind[n * 4 + 2] = skyC[2] * a; behind[n * 4 + 3] = a;
    }
  }
  let nodes = 0;
  for (let j = 0; j < lines; j += 1) {
    for (let i = 0; i < cols; i += 1) {
      const g = j * cols + i;
      if (relief > 0 && HID[g] === 1) {
        M[g] = 0;
        // (How high this line looks, anew: `UP` is a row of the ring by now.)
        const sx = x0 + i * step + 0.5, sy = y0 + j * step + 0.5, dx = at0[0] + across[0] * sx + down[0] * sy, dy = at0[1] + across[1] * sx + down[1] * sy, dz = at0[2] + across[2] * sx + down[2] * sy, rise = dx * ux + dy * uy + dz * uz;
        const up = rise / Math.sqrt(Math.max(1e-9, dx * dx + dy * dy + dz * dz - rise * rise)), t = up <= 0 ? 0 : Math.min(BEHIND - 1.001, up / BEHIND_STEP), n = t | 0, f = t - n, o = n * 4, dim = up >= 0 ? 0 : Math.min(1, up * -8) * inAir; // (Over the tops there is haze under one too, no dark.)
        R[g] = (behind[o] + (behind[o + 4] - behind[o]) * f) * (1 - dim) + br * dim; G[g] = (behind[o + 1] + (behind[o + 5] - behind[o + 1]) * f) * (1 - dim) + bg * dim; B[g] = (behind[o + 2] + (behind[o + 6] - behind[o + 2]) * f) * (1 - dim) + bb * dim; A[g] = (behind[o + 3] + (behind[o + 7] - behind[o + 3]) * f) * (1 - dim) + dim;
        continue;
      }
      const sx = x0 + i * step + 0.5, sy = y0 + j * step + 0.5;
      let dx = at0[0] + across[0] * sx + down[0] * sy, dy = at0[1] + across[1] * sx + down[1] * sy, dz = at0[2] + across[2] * sx + down[2] * sy;
      const dl = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      dx *= dl; dy *= dl; dz *= dl;
      const b = eye[0] * dx + eye[1] * dy + eye[2] * dz;
      const near2 = away * away - b * b; // (The line's nearest to the middle, squared.)
      const ball = b < 0 ? 1 - near2 : -1;
      E[g] = ball;
      let red = 0, green = 0, blue = 0, hidden = 0;
      nodes += 1;
      // How far off the tops are along this line, and so how much of it is theirs alone.
      const farTop = ball > 0 ? -b - Math.sqrt(ball) : -1;
      // (Behind near clouds too: far enough off they go over into them.)
      const flatly = farTop > 0 ? 1 - inAir : 0;
      M[g] = 0; L[g] = 0; T[g] = 0;
      if (flatly > 0) {
        // Far off: the tops alone, at every cell its own (below): here its light, and where on the map it lies.
        let fr = 0, fg = 0, fb = 0;
        const px = eye[0] + dx * farTop, py = eye[1] + dy * farTop, pz = eye[2] + dz * farTop;
        // (Counted from the camera's own longitude, so the net never breaks where the map meets itself.)
        const c = (px * ux + pz * uz) / el, q = px * eX + pz * eZ;
        X[g] = camX + atan2Fast(q, c) * perRad;
        Y[g] = (Math.PI / 2 - Math.asin(py < -1 ? -1 : py > 1 ? 1 : py)) * perRad;
        const slant = Math.max(0.03, -(px * dx + py * dy + pz * dz));
        const wide = ((farTop / focal) * 1.35) / Math.sqrt(slant);
        L[g] = Math.log2(texel / Math.max(1e-9, wide));
        let li = clamp01(px * sun[0] + py * sun[1] + pz * sun[2] + 0.1);
        li = 1.08 * dusk(li);
        // (Seen aslant, through more of the haze: the edge is softer and dimmer.)
        const rim = (1 - slant) * (1 - slant) * (1 - slant);
        li *= 1 - 0.35 * rim * clamp01(height * 6);
        // (Where the sun's line through here meets the ring: its shadow is laid at every cell, below.)
        if (v.ring !== undefined) Q[g] = ringMet(px, py, pz);
        if (v.moons !== undefined) for (const moon of v.moons) li *= moonShade(px, py, pz, moon);
        fr = li * sr; fg = li * sg; fb = li * sb;
        if (li < 0.25) for (let n = 0; n < SPARKS.length; n += 1) { const p = SPARKS[n]; if (p.light > 0) { let ex = X[g] - p.far; ex -= Math.round(ex / air.w) * air.w; const ey = Y[g] - p.farY, s = p.light * less((ex * ex + ey * ey) / 26) * (1 - li * 4) * 1.6; fr += s * 0.8; fg += s * 0.86; fb += s; } }
        if (two !== undefined) { const l2 = dusk(clamp01(px * sun2[0] + py * sun2[1] + pz * sun2[2] + 0.1)) * two.lit; fr += l2 * two.sun[0]; fg += l2 * two.sun[1]; fb += l2 * two.sun[2]; }
        T[g] = Math.max(rim * 0.5, (1 - less((farTop * farTop) / (fogFar * fogFar))) * 0.45);
        // (At the very horizon the line runs on through so much haze that the tops are the haze itself, in its own light: else its level top was a pale bar with a hard edge.)
        const ends = slant < 0.17 && height < 0.5 ? ease((0.17 - slant) / 0.12) * clamp01((0.5 - height) / 0.3) : 0;
        if (ends > 0) {
          SKY[0] = 0; SKY[1] = b; SKY[2] = height; SKY[3] = hazeHigh; SKY[4] = px * sun[0] + py * sun[1] + pz * sun[2]; SKY[5] = 0; SKY[6] = inAir;
          skyOf(look, v.sun);
          T[g] += (1 - T[g]) * ends; fr += (skyC[0] / Math.max(1, look.haze[0]) - fr) * ends; fg += (skyC[1] / Math.max(1, look.haze[1]) - fg) * ends; fb += (skyC[2] / Math.max(1, look.haze[2]) - fb) * ends;
        }
        M[g] = flatly;
        hidden = flatly;
        // (Kept apart from what is already light: the cell multiplies its own mark by it.)
        X2(g, fr, fg, fb);
      }
      // The haze over the horizon, thinner the higher the line goes by.
      const low1 = b < 0 ? Math.sqrt(Math.max(0, near2)) - 1 : away - 1;
      if (ball <= 0 || inAir > 0) {
        // (Lit where it is: at the ball's edge, where the line goes by it; from under the sky, over one's head.)
        const there = b < 0 ? ((eye[0] - b * dx) * sun[0] + (eye[1] - b * dy) * sun[1] + (eye[2] - b * dz) * sun[2]) / Math.max(0.5, Math.sqrt(Math.max(0, near2))) : sunUp;
        SKY[0] = low1; SKY[1] = b; SKY[2] = height; SKY[3] = hazeHigh; SKY[4] = there; SKY[5] = dx * sun[0] + dy * sun[1] + dz * sun[2]; SKY[6] = inAir;
        const sky = skyOf(look, v.sun);
        const f = 1 - hidden;
        red += skyC[0] * f * sky; green += skyC[1] * f * sky; blue += skyC[2] * f * sky;
        hidden = hidden + (1 - hidden) * sky;
      }
      R[g] = red; G[g] = green; B[g] = blue; A[g] = hidden;
    }
  }
  DONE.nodes = nodes; DONE.looks = relief > 0 ? RING.made : 0;
  paint(pixels, w, v, look, skin, ink, x0, x1, y0, y1, cols, step, finest, relief > 0 ? FAR_OFF : 0, struck);
}
/** The sky as it stands behind near clouds: its light and how much it hides, at so many heights over the horizon (tangents, a step apart). */
const BEHIND = 11, BEHIND_STEP = 0.1, behind = new Float32Array(BEHIND * 4);
let CO = new Float32Array(0), UP = new Float32Array(0), HS = new Float32Array(0), FA = new Float32Array(0), HID = new Uint8Array(0), OPEN = new Uint8Array(0), ROWS = new Uint8Array(0), EA = new Float32Array(0), NO = new Float32Array(0), NC = new Float32Array(0), NR = new Float32Array(0);
/** Whether the ring shown is bent by more than a cell or two in this picture; then each line's own column and tangent are kept in `CO0`, `UP0` (as column and row of the ring). */
let BENT = false, CO0 = new Float32Array(0), UP0 = new Float32Array(0);
/**
 * For each line of the net, where in ring `it` to look (`near.ts` lookAll), the camera having gone `east` and `north` since it was seen, and how much lightning there is on its cloud. The
 * lines' own columns and tangents are in `CO` and `UP`; the answers take their place.
 */
function findAll(it: ReturnType<typeof ringShown>, many: number, round: number, x: number, y: number, perEast: number, perNorth: number, height: number, east: number, north: number, clears: number, struck: boolean): void {
  bentBy(height, x, y, perEast, perNorth);
  const f = FA, bent = BENT_BY[0], least = BENT_BY[1];
  if (bent > 2) followAll(it, many, CO, it.round / round, UP, EA, NO, east, north, height - it.height, clears, NC, NR, f, bent, least);
  else lookAll(it, many, CO, it.round / round, UP, EA, NO, east, north, height - it.height, clears, NC, NR, f);
  // (The lightning wants to know where each line went, before the answers take its place.)
  if (struck) for (let g = 0; g < many; g += 1) {
    let sum = 0;
    if (f[g] > 0) {
      const mx = x + EA[g] * f[g] * perEast, my = y - NO[g] * f[g] * perNorth, z = height + UP[g] * f[g];
      for (let k = 0; k < SPARKS.length; k += 1) { const p = SPARKS[k]; if (p.light > 0) { const ex = mx - p.x, ey = my - p.y; sum += p.light * less((ex * ex + ey * ey) / p.wide + ((z - p.z) / DEEP) ** 2 * 5); } }
    }
    HS[g] = sum;
  }
  BENT = bent > 2;
  if (BENT) {
    for (let g = 0; g < many; g += 1) { CO0[g] = CO[g] * (it.round / round); UP0[g] = rowOf(it.focal, UP[g]); }
  }
  CO.set(NC.subarray(0, many)); UP.set(NR.subarray(0, many));
}
let FR = new Float32Array(0), FG = new Float32Array(0), FB = new Float32Array(0);
function X2(g: number, r: number, gg: number, b: number): void {
  FR[g] = r; FG[g] = gg; FB[g] = b;
}
/** The lightning there is now: each place strikes for a moment, then another. `far`: seen from above, by night. */
const SPARKS = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, far: 0, farY: 0, wide: 1, light: 0 }));
/** Whether any strikes in the picture just drawn (the checks: a flash is meant to be sudden). */
export const struckNow = (): boolean => SPARKS.some((p) => p.light > 0);
const SLOT = 1.9, LASTS = 0.45;
function flashes(clock: number, x: number, y: number, height: number, w: number, h: number): void {
  const draw = (n: number, k: number): number => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  for (const [k, p] of SPARKS.entries()) {
    const time = clock / SLOT + k * 0.37, slot = Math.floor(time), age = (time - slot) * SLOT - 0.5 * draw(slot, k + 20);
    // (It flickers: down, back, down.)
    p.light = age < 0 || age > LASTS || draw(slot, k) > 0.7 ? 0 : (1 - age / LASTS) * (age < 0.06 || (age > 0.12 && age < 0.2) ? 1 : 0.35);
    if (p.light === 0) continue;
    // (Storms keep to their places: by night the same few flash on.)
    p.far = draw(k + Math.floor(slot / 9) * 7, 3) * w; p.farY = (0.25 + 0.5 * draw(k + Math.floor(slot / 9) * 7, 4)) * h;
    const off = 0.25 + 1.1 * draw(slot, k + 5), way = TAU * draw(slot, k + 6);
    p.x = x + Math.cos(way) * off; p.y = y + Math.sin(way) * off; p.z = Math.min(height - DEEP * 0.12, DEEP * -(0.45 + 0.35 * draw(slot, k + 7))); p.wide = 0.05 + 0.1 * draw(slot, k + 8);
  }
}
/** A light's fall toward the night, evener to the eye: its power of 0.62, from a table (asked for at every point of the net). */
const DUSK = Float32Array.from({ length: 1202 }, (_, n) => (n / 1024) ** 0.62);
const dusk = (v: number): number => DUSK[v >= 1.17 ? 1200 : (v * 1024 + 0.5) | 0];
const depthNow = (height: number): number => clamp01((AMONG - height) / AMONG);

const skyC = new Float32Array(3);
/** What it is asked with (laid here, not handed over: a number handed to a function ten thousand times a picture is ten thousand things to clear away): how low the line goes by, how steeply up it goes, the camera's height, how high the haze stands, how high the sun and how near the line to it, how much one is in the air. */
const SKY = new Float64Array(7);
/** The sky's own light along a line that goes by `low` over the tops; how much of it hides what is behind. */
function skyOf(look: GasLook, s: readonly [number, number, number]): number {
  const low = SKY[0], b = SKY[1], height = SKY[2], high = SKY[3], sunUp = SKY[4], toSun = SKY[5], inAir = SKY[6];
  const day = clamp01((sunUp + 0.1) / 0.4);
  const dim = Math.max(0, -height / DEEP);
  // (How much air the line goes through: past the ball, as low as it comes; up from the eye, the less the steeper.)
  const thin = b < 0 ? Math.exp(-Math.max(0, low) / high) * 6 : (Math.exp(-Math.max(0, height) / high) * 0.42) / (b + 0.07);
  const cover = 1 - (1 - inAir * 0.96) * Math.exp(-thin * (1 - 0.5 * clamp01(height * 5)));
  // The sun, a dull spot through the cloud over one: wider and dimmer the deeper.
  const spot = inAir <= 0 || toSun <= 0 ? 0 : inAir * (0.55 * toSun ** 40 + 0.35 * toSun ** 7);
  const up = clamp01(b * 1.6);
  const light = day * (1 - 0.25 * inAir) * (0.42 + (0.4 - 0.3 * inAir) * Math.min(1, thin / 3) + 0.3 * inAir * up + spot);
  for (let c = 0; c < 3; c += 1) skyC[c] = ((look.deep[c] * 0.8 + (look.haze[c] - look.deep[c] * 0.8) * clamp01(thin * 0.24)) * (1 - inAir) + (look.haze[c] * 0.65 + look.second[c] * 0.35) * inAir) * light * s[c] * less((dim / look.reach[c]) * (dim / look.reach[c])) + look.glow[c] * look.ember * dim * dim * 0.5;
  return cover;
}
/** How far from the world's middle the sun's line through a place on its tops goes through the ring's plane: under the ring's inner edge there is none (it never does so on the lit side). */
function ringMet(x: number, y: number, z: number): number {
  if (sun[1] * y >= 0 || Math.abs(sun[1]) < 1e-4) return 1;
  const t = -y / sun[1], qx = x + sun[0] * t, qz = z + sun[2] * t;
  return Math.min(9, Math.sqrt(qx * qx + qz * qz));
}
/** Half how wide the sun stands where nothing says so. */
const SUN_WIDE = 0.05;
/** How much light the ring lets through at `d` from the middle: its own ringlets, evened over as much as the sun is wide from there. */
function ringLets(d: number, ring: readonly [number, number], blur: number): number {
  const per = RINGLETS / (ring[1] - ring[0]), n = (d - ring[0]) * per, half = Math.max(0.5, blur * per);
  if (n + half <= 0 || n - half >= RINGLETS) return 1;
  // (The sums between two ringlets, so that no edge jumps.)
  const sum = (at: number): number => { if (at <= 0) return 0; if (at >= RINGLETS) return ringSum[RINGLETS]; const i = at | 0; return ringSum[i] + ringlet[i] * (at - i); };
  return 1 - Math.min(0.85, (0.9 * (sum(n + half) - sum(n - half))) / (2 * half));
}
function moonShade(x: number, y: number, z: number, moon: { x: number; y: number; z: number; r: number }): number {
  const ax = moon.x - x, ay = moon.y - y, az = moon.z - z, t = ax * sun[0] + ay * sun[1] + az * sun[2];
  if (t <= 0) return 1;
  const d = Math.sqrt(Math.max(0, ax * ax + ay * ay + az * az - t * t));
  return 1 - 0.85 * clamp01((moon.r * 1.15 - d) / (moon.r * 0.3));
}

const BAYER255 = BAYER.map((v) => v * 255);
/**
 * Thin air: which cells of it are haze, by the same pattern in 64 steps for 16, so that no step of it is seen as an edge or a row across the sky. And where it is nearly whole the cells left
 * over aren't holes to the black (rows of single dots over the ball they were): they too go over into haze, evenly (`filled`: how far).
 */
const AIRY = Float32Array.from({ length: 64 }, (_, n) => BAYER[(n & 3) + ((n >> 3) & 3) * 4] - 0.03125 + ([0, 2, 3, 1][((n >> 2) & 1) + ((n >> 5) & 1) * 2] + 0.5) / 64);
const FILLS = 0.35, filled = (hides: number): number => { const f = (hides - FILLS) * 1.6; return f > 1 ? 1 : f * f; };
/** For each of the ring's steps of distance, how much of a cell is the tops as from afar by then (0: none, the near cloud alone; the last step, nothing there, all). */
const MIX = new Float32Array(256).fill(1);
/** The three other turnings of the pattern: which level, and how far aside a cell looks. */
const BAYER1 = BAYER.map((_, n) => BAYER[((n + 1) & 3) + (((n >> 2) + 2) & 3) * 4]), BAYER2 = BAYER.map((_, n) => BAYER[((n >> 2) & 3) + (((n & 3) + 1) & 3) * 4]), BAYER3 = BAYER.map((_, n) => BAYER[((n + 2) & 3) + (((n >> 2) + 1) & 3) * 4]);
/** (And how far aside in a ring that is coarser than the picture: between two of its cells the pattern decides, so no cell of it stands there as a block.) */
const SIDE1 = BAYER1.map((v) => v - 0.5), SIDE2 = BAYER2.map((v) => v - 0.5);
/** The light in steps, evener to the eye by its root: which step a light is on. */
const ROOT = new Float32Array(1026);
for (let n = 0; n < 1026; n += 1) ROOT[n] = Math.sqrt(n / 1024) * TONES;
/** How light each step is, 0 to 255. */
const TONE = Float64Array.from({ length: TONES + 3 }, (_, n) => Math.min(1, n / TONES) ** 2 * 255);
const SKY_TABLES = { root: ROOT, tone: TONE, bayer: BAYER, airy: AIRY };
/** The stretch of the map a block shows: least and most square across, least and most down. */
const SPAN = new Float64Array(4);
/** Whether a level's window has room for it. */
function fits(skin: Skin, l: number): boolean {
  const level = skin.levels[l], s = 1 << l;
  return level !== undefined && (SPAN[0] - 1) * s >= level.x && (SPAN[1] + 2) * s < level.x + SIDE && (SPAN[2] - 1) * s >= level.y && (SPAN[3] + 2) * s < level.y + SIDE;
}
/**
 * What all blocks of one picture share, and (`LEVEL`) which two levels the block at hand is read from. The painter is in five pieces, one for each kind of block, and they are given little:
 * in one piece the browser threw its quick version of it away whenever a rare kind of block turned up, and crawled till it had another.
 */
const PICTURE = {
  w: 1, inv: 1, step: 1, round: 1, tall: 1, loose: 0.5, black: 0, ground: 0, kr: 0, kg: 0, kb: 0, hr: 0.5, hg: 0.5, hb: 0.5, ink: new Float32Array(0) as Float32Array, mapW: 1, mapH: 1, now: ringShown(), quick: true,
  carve: 0.5, ring: undefined as readonly [number, number] | undefined, blur: 0.5, dark0: 0.5, dark1: 0.5, near: 0.5, finest: 0.5, height: 0.5, dye: undefined as GasView['dye'],
};
const NOTHING: Uint8Array = new Uint8Array(0);
const LEVEL = { cells1: NOTHING, cells2: NOTHING, tops1: NOTHING, tops2: NOTHING, high1: NOTHING, high2: NOTHING, lit1: NOTHING, lit2: NOTHING, stands1: NOTHING, stands2: NOTHING, tile1: 0, tile2: 0, k1: 1, k2: 1, fine1: false, fine2: false, stood: false };
/** A block with all four corners on near clouds: the ring's tones as they are. Says whether every cell was; should one look past them, the block is done another way. */
function quickBlock(pixels: Uint32Array, bx: number, by: number, xEnd: number, yEnd: number, g: number, g1: number, g2: number, g3: number): boolean {
  const { w, inv, round, tall, now, loose } = PICTURE, { c0, cols, cut, r0, r1 } = now;
  // (Nearly all of them lie within one stretch of the ring: known by the corners, no cell of those is asked whether it does.)
  const left = Math.min(CO[g], CO[g1], CO[g2], CO[g3]) - 0.5 - c0, right = Math.max(CO[g], CO[g1], CO[g2], CO[g3]) + 0.5 - c0, second = left >= cut;
  if ((second ? right < cols : left >= 0 && right < cut) && Math.min(UP[g], UP[g1], UP[g2], UP[g3]) - 0.5 >= r0 && Math.max(UP[g], UP[g1], UP[g2], UP[g3]) + 0.5 < r1) {
    const { low, light, part, step } = second ? now.b : now.a, far = second ? c0 + cut : c0;
    for (let y = by; y <= yEnd; y += 1) {
      const ty = (y - by) * inv, uy = 1 - ty, line = y * w, row = (y & 3) << 2;
      let co = CO[g] * uy + CO[g2] * ty - far, up = UP[g] * uy + UP[g2] * ty - r0;
      const cod = (CO[g1] * uy + CO[g3] * ty - far - co) * inv, upd = (UP[g1] * uy + UP[g3] * ty - r0 - up) * inv;
      for (let x = bx; x <= xEnd; x += 1, co += cod, up += upd) {
        const p = (x & 3) + row, hit = ((co + SIDE2[p] * loose) | 0) * tall + ((up + SIDE1[p] * loose) | 0);
        if (step[hit] === NONE) return false;
        pixels[line + x] = BAYER255[p] < part[hit] ? light[hit] : low[hit];
      }
    }
    return true;
  }
  for (let y = by; y <= yEnd; y += 1) {
    const ty = (y - by) * inv, uy = 1 - ty, line = y * w, row = (y & 3) << 2;
    let co = CO[g] * uy + CO[g2] * ty, up = UP[g] * uy + UP[g2] * ty;
    const cod = (CO[g1] * uy + CO[g3] * ty - co) * inv, upd = (UP[g1] * uy + UP[g3] * ty - up) * inv;
    for (let x = bx; x <= xEnd; x += 1, co += cod, up += upd) {
      const p = (x & 3) + row, u = Math.floor(up + SIDE1[p] * loose);
      let c = Math.floor(co + SIDE2[p] * loose) - c0;
      if (c < 0) c += round; else if (c >= round) c -= round;
      if (c < 0 || c >= cols || u < r0 || u >= r1) return false;
      const it = c < cut ? now.a : now.b, hit = (c < cut ? c : c - cut) * tall + u - r0;
      if (it.step[hit] === NONE) return false;
      pixels[line + x] = BAYER255[p] < it.part[hit] ? it.light[hit] : it.low[hit];
    }
  }
  return true;
}
/**
 * A block over a cloud's edge while the ring is bent: its corners have gone different ways, and what lies between two ways is torn. So each cell goes each corner's way, and takes the
 * nearest that is there indeed (each distance is tried once: a veil asked for by all four would lose its gaps); where none is, it is looked up between them as ever.
 */
function edgeBlock(pixels: Uint32Array, bx: number, by: number, xEnd: number, yEnd: number, g: number, g1: number, g2: number, g3: number): boolean {
  const { w, inv, round, tall, now, loose } = PICTURE, { c0, cols, cut, r0, r1 } = now;
  WAYS[0] = g; WAYS[1] = g1; WAYS[2] = g2; WAYS[3] = g3;
  for (let a = 1; a < 4; a += 1) for (let b = a; b > 0 && FA[WAYS[b]] < FA[WAYS[b - 1]]; b -= 1) { const q = WAYS[b]; WAYS[b] = WAYS[b - 1]; WAYS[b - 1] = q; }
  let ways = 1;
  for (let a = 1; a < 4; a += 1) if (FA[WAYS[a]] > FA[WAYS[ways - 1]] * 1.15) { WAYS[ways] = WAYS[a]; ways += 1; }
  for (let y = by; y <= yEnd; y += 1) for (let x = bx; x <= xEnd; x += 1) {
    const tx = (x - bx) * inv, ty = (y - by) * inv, d3 = tx * ty, d1 = tx - d3, d2 = ty - d3, d0 = 1 - tx - ty + d3, p = (x & 3) + ((y & 3) << 2), sc = SIDE2[p] * loose, sr = SIDE1[p] * loose;
    const co = CO0[g] * d0 + CO0[g1] * d1 + CO0[g2] * d2 + CO0[g3] * d3, up = UP0[g] * d0 + UP0[g1] * d1 + UP0[g2] * d2 + UP0[g3] * d3;
    let found: Ring['a'] = now.a, at = -1;
    for (let k = 0; k <= ways && at < 0; k += 1) {
      const q = k < ways ? WAYS[k] : g, u = Math.floor((k < ways ? up + UP[q] - UP0[q] : UP[g] * d0 + UP[g1] * d1 + UP[g2] * d2 + UP[g3] * d3) + sr);
      let c = Math.floor((k < ways ? co + CO[q] - CO0[q] : CO[g] * d0 + CO[g1] * d1 + CO[g2] * d2 + CO[g3] * d3) + sc) - c0;
      if (c < 0) c += round; else if (c >= round) c -= round;
      if (c < 0 || c >= cols || u < r0 || u >= r1) continue;
      const it = c < cut ? now.a : now.b, hit = (c < cut ? c : c - cut) * tall + u - r0, n = it.step[hit];
      if (n !== NONE && (k === ways || Math.abs(FAR[n] - FA[q]) < FA[q] * 0.12)) { found = it; at = hit; }
    }
    if (at < 0) return false;
    pixels[y * w + x] = BAYER255[p] < found.part[at] ? found.light[at] : found.low[at];
  }
  return true;
}
const WAYS = new Int32Array(4);
/** Whether a block's corners see things far apart from one another. */
const apart = (g: number, g1: number, g2: number, g3: number): boolean => { const a = FA[g], b = FA[g1], c = FA[g2], d = FA[g3]; return Math.max(a, b, c, d) > Math.min(a, b, c, d) * 1.15; };
/** A block with nothing in it but the sky's own haze. */
function skyBlock(pixels: Uint32Array, bx: number, by: number, xEnd: number, yEnd: number, g: number, g1: number, g2: number, g3: number): void {
  const { w, inv, black, ground, kr, kg, kb } = PICTURE;
  // (Its colour is one for so small a block; how light it is goes on evenly.)
  const r = (R[g] + R[g1] + R[g2] + R[g3]) / 4, gr = (G[g] + G[g1] + G[g2] + G[g3]) / 4, b = (B[g] + B[g1] + B[g2] + B[g3]) / 4, most = Math.max(r, gr, b, 1e-6), cr = r / most, cg = gr / most, cb = b / most;
  const s0 = Math.max(R[g], G[g], B[g]), s1 = Math.max(R[g1], G[g1], B[g1]), s2 = Math.max(R[g2], G[g2], B[g2]), s3 = Math.max(R[g3], G[g3], B[g3]);
  for (let y = by; y <= yEnd; y += 1) {
    const ty = (y - by) * inv, uy = 1 - ty, row = (y & 3) << 2, line = y * w, aa = A[g] * uy + A[g2] * ty, ad = (A[g1] * uy + A[g3] * ty - aa) * inv, sa = s0 * uy + s2 * ty, sd = (s1 * uy + s3 * ty - sa) * inv;
    // (Along so short a row its light is one, and so are the two tones that lies between: only how much of it there is is each cell's own.)
    const half = (xEnd - bx) / 2, mid = aa + ad * half, full = sa + sd * half, light = mid < 0.97 ? full / Math.max(1e-3, mid) : full;
    if (light < 0.5) { for (let x = bx; x <= xEnd; x += 1) { const hides = aa + ad * (x - bx); if (hides >= 0.97 || AIRY[((y & 7) << 3) | (x & 7)] < hides) pixels[line + x] = black; } continue; }
    const q = ROOT[light >= 255 ? 1024 : (light * 4.0157) | 0], n = q | 0, k0 = TONE[n], k1 = TONE[n + 1], from = 1 - (q - n), low = inkOf(cr * k0, cg * k0, cb * k0, kr, kg, kb), high = inkOf(cr * k1, cg * k1, cb * k1, kr, kg, kb);
    // (And the cells left over, over the bare ground.)
    const f = mid < FILLS ? 0 : filled(mid), over = f > 0 ? between(ground, low, f) : 0, overs = f > 0 ? between(ground, high, f) : 0;
    for (let x = bx; x <= xEnd; x += 1) {
      const hides = aa + ad * (x - bx), up = BAYER[(x & 3) + row] >= from;
      if (hides >= 0.97 || AIRY[((y & 7) << 3) | (x & 7)] < hides) pixels[line + x] = up ? high : low;
      else if (f > 0) { const was = pixels[line + x]; pixels[line + x] = was === 0 ? (up ? overs : over) : between(was, up ? high : low, f); }
    }
  }
}
/** A colour as a cell holds it, nothing under the page's black; and one `f` of the way from another. */
const inkOf = (r: number, g: number, b: number, kr: number, kg: number, kb: number): number => (0xff000000 | ((b > kb ? b : kb) << 16) | ((g > kg ? g : kg) << 8) | (r > kr ? r : kr)) >>> 0;
const between = (a: number, b: number, f: number): number => (0xff000000 | (((a >>> 16) & 255) * (1 - f) + ((b >>> 16) & 255) * f) << 16 | (((a >>> 8) & 255) * (1 - f) + ((b >>> 8) & 255) * f) << 8 | ((a & 255) * (1 - f) + (b & 255) * f)) >>> 0;
/** Which two levels a block is read from, each with room for all of it; else a coarser one: into `LEVEL`. */
function levelsOf(skin: Skin, g: number, g1: number, g2: number, g3: number): void {
  const { carve, finest } = PICTURE, m0 = M[g], m1 = M[g1], m2 = M[g2], m3 = M[g3];
  let least = Infinity, most = -Infinity, low = Infinity, high = -Infinity;
  if (m0 > 0) { least = most = X[g]; low = high = Y[g]; }
  if (m1 > 0) { const x = X[g1], y = Y[g1]; if (x < least) least = x; if (x > most) most = x; if (y < low) low = y; if (y > high) high = y; }
  if (m2 > 0) { const x = X[g2], y = Y[g2]; if (x < least) least = x; if (x > most) most = x; if (y < low) low = y; if (y > high) high = y; }
  if (m3 > 0) { const x = X[g3], y = Y[g3]; if (x < least) least = x; if (x > most) most = x; if (y < low) low = y; if (y > high) high = y; }
  const f = Math.max(0, Math.min(finest, m0 > 0 ? L[g] : m1 > 0 ? L[g1] : m2 > 0 ? L[g2] : L[g3]));
  let l1 = Math.floor(f), l2 = Math.min(LEVELS, l1 + 1);
  V[3] = f - l1; SPAN[0] = least; SPAN[1] = most; SPAN[2] = low; SPAN[3] = high;
  while (l1 > 0 && !fits(skin, l1)) l1 -= 1;
  while (l2 > l1 && !fits(skin, l2)) l2 -= 1;
  const one = skin.levels[l1], next = skin.levels[l2];
  const k1 = 1 << l1, k2 = 1 << l2;
  LEVEL.k1 = k1; LEVEL.k2 = k2; LEVEL.fine1 = l1 > 0; LEVEL.fine2 = l2 > 0; LEVEL.cells1 = one.cells; LEVEL.cells2 = next.cells; LEVEL.tops1 = one.tops; LEVEL.tops2 = next.tops; LEVEL.high1 = one.high; LEVEL.high2 = next.high; LEVEL.lit1 = one.lit; LEVEL.lit2 = next.lit;
  LEVEL.stands1 = one.stands; LEVEL.stands2 = next.stands; LEVEL.tile1 = one.tile; LEVEL.tile2 = next.tile; LEVEL.stood = false;
  if (carve > 0) {
    // (Toward the eye over the map: far off as flat as the line is, but no flatter than a head can still be told.)
    const ex = (LINE.x0 - (least + most) / 2) * LINE.narrow, ey = LINE.y0 - (low + high) / 2, ground = Math.sqrt(ex * ex + ey * ey) + 1e-6, lie = (carve * Math.min(3.2, ground * DEEP / Math.max(1e-6, PICTURE.height + (ground * DEEP) ** 2 / 2) * (1 + (ground * DEEP) ** 2))) / ground;
    V[0] = (ex * lie) / LINE.narrow; V[1] = ey * lie;
    const lv = skin.levels[l1 > 0 ? l1 : l2];
    LEVEL.stood = l2 > 1 && (l1 > 5 || !calm(lv, l1 > 0 ? k1 : k2, least, most, low, high, V[0] * 0.95, V[1] * 0.95, 240));
  }
}
/** A block of nothing but the tops, with or without near clouds before them (most of a picture): their light is one for so small a block, only their marks are each cell's own. */
function topsBlock(pixels: Uint32Array, bx: number, by: number, xEnd: number, yEnd: number, g: number, g1: number, g2: number, g3: number, beside: boolean): void {
  const { w, inv, round, tall, black, kr, kg, kb, hr, hg, hb, ink, mapW, mapH, now, loose, carve, ring, blur, dark0, dark1 } = PICTURE;
  const { cells1, cells2, tops1, tops2, high1, high2, lit1, lit2, stands1, stands2, tile1, tile2, k1, k2, fine1, fine2, stood } = LEVEL, share = V[3];
  const tt = (T[g] + T[g1] + T[g2] + T[g3]) / 4, own = 1 - tt, lr = (FR[g] + FR[g1] + FR[g2] + FR[g3]) / 4, lg = (FG[g] + FG[g1] + FG[g2] + FG[g3]) / 4, lb = (FB[g] + FB[g1] + FB[g2] + FB[g3]) / 4;
  // (Its light goes on evenly from corner to corner, and the ring's shadow is each cell's own.)
  const even = lg > 0.004 ? 1 / lg : 0, slopes = Math.abs(FG[g] - FG[g3]) + Math.abs(FG[g1] - FG[g2]) > lg * 0.03;
  const shaded = ring !== undefined && Math.max(Q[g], Q[g1], Q[g2], Q[g3]) > dark0 && Math.min(Q[g], Q[g1], Q[g2], Q[g3]) < dark1;
  const ar = hr * tt * lr, ag = hg * tt * lg, ab = hb * tt * lb, br = own * lr, bg = own * lg, bb = own * lb;
  for (let y = by; y <= yEnd; y += 1) {
    const ty = (y - by) * inv, uy = 1 - ty, row = (y & 3) << 2, line = y * w;
    const xx0 = X[g] * uy + X[g2] * ty, yy0 = Y[g] * uy + Y[g2] * ty;
    let co = 0, cod = 0, up = 0, upd = 0;
    if (beside) {
      co = CO[g] * uy + CO[g2] * ty; cod = (CO[g1] * uy + CO[g3] * ty - co) * inv; up = UP[g] * uy + UP[g2] * ty; upd = (UP[g1] * uy + UP[g3] * ty - up) * inv;
    }
    const xd = (X[g1] * uy + X[g3] * ty - xx0) * inv, yd = (Y[g1] * uy + Y[g3] * ty - yy0) * inv;
    let day = 1, dayd = 0, met = 0, metd = 0;
    if (slopes) { day = (FG[g] * uy + FG[g2] * ty) * even; dayd = ((FG[g1] * uy + FG[g3] * ty) * even - day) * inv; }
    if (shaded) { met = Q[g] * uy + Q[g2] * ty; metd = (Q[g1] * uy + Q[g3] * ty - met) * inv; }
    for (let x = bx; x <= xEnd; x += 1, day += dayd, met += metd) {
      const p = (x & 3) + row, bay = BAYER[p], f = x - bx;
      let mix = 1, own1 = 0;
      if (beside) {
        const u = Math.floor(up + upd * f + SIDE1[p] * loose);
        let c = Math.floor(co + cod * f + SIDE2[p] * loose) - now.c0;
        if (c < 0) c += round; else if (c >= round) c -= round;
        if (c >= 0 && c < now.cols && u >= now.r0 && u < now.r1) {
          const it = c < now.cut ? now.a : now.b, hit = (c < now.cut ? c : c - now.cut) * tall + u - now.r0, n = it.step[hit];
          if (n !== NONE) { mix = MIX[n]; if (mix === 0) { pixels[line + x] = BAYER255[p] < it.part[hit] ? it.light[hit] : it.low[hit]; continue; } own1 = it.ink[hit]; }
        }
      }
      const xx = xx0 + xd * f, yy = yy0 + yd * f, second = share > BAYER1[p], s = second ? k2 : k1, cells = second ? cells2 : cells1, inWindow = second ? fine2 : fine1;
      const mx = xx * s + s * 0.5 + bay + 1048575.5, my = yy * s + s * 0.5 + BAYER2[p] + 1048575.5;
      let li = 1, o = 0;
      if (inWindow) { const q = stood && s >= 4 ? topsAt(second ? high2 : high1, second ? stands2 : stands1, second ? tile2 : tile1, mx, my, s, BAYER3[p]) : ((my | 0) & EDGE) * SIDE + ((mx | 0) & EDGE); o = q << 2; if (carve > 0) li = 1 + ((second ? lit2 : lit1)[q] * 0.0078125 - 1) * carve; }
      else o = ((my < 1048576 ? 0 : my >= 1048576 + mapH ? mapH - 1 : (my | 0) - 1048576) * mapW + ((mx | 0) & (mapW - 1))) << 2;
      const ice = inWindow ? (second ? tops2 : tops1)[o >> 2] : cells[o] + cells[o + 3] * 0.35, n = ((cells[o + 1] >> (inWindow && (second ? high2 : high1)[o >> 2] >= 100 ? 5 : 4)) * 64 + (ice > 255 ? 63 : ice < 0 ? 0 : ice >> 2)) * 3;
      li *= day;
      if (shaded) li *= ringLets(met, ring, blur);
      let r = (ink[n] * br + ar) * li, gr = (ink[n + 1] * bg + ag) * li, b = (ink[n + 2] * bb + ab) * li;
      // (A near cloud on its way into the tops: one colour of the two, and then the tones.)
      if (mix < 1) { r = (own1 & 255) * (1 - mix) + r * mix; gr = ((own1 >>> 8) & 255) * (1 - mix) + gr * mix; b = ((own1 >>> 16) & 255) * (1 - mix) + b * mix; }
      const light = r > gr ? (r > b ? r : b) : gr > b ? gr : b;
      if (light < 0.5) { pixels[line + x] = black; continue; }
      const top = light > 255 ? 255 : light, k = TONE[(ROOT[(top * 4.0157) | 0] + bay) | 0] / light;
      const cr = r * k, cg = gr * k, cb = b * k;
      pixels[line + x] = 0xff000000 | ((cb > kb ? cb : kb) << 16) | ((cg > kg ? cg : kg) << 8) | (cr > kr ? cr : kr);
    }
  }
}
/** Any other block: the ball's edge, lightning, thin air, a dye. */
function anyBlock(pixels: Uint32Array, bx: number, by: number, xEnd: number, yEnd: number, g: number, g1: number, g2: number, g3: number, any: boolean, whole: boolean, lightning: boolean): void {
  const { w, inv, round, tall, black, ground, kr, kg, kb, hr, hg, hb, ink, mapW, mapH, now, loose, quick, carve, ring, blur, dark0, dark1, near, dye } = PICTURE;
  const { cells1, cells2, tops1, tops2, high1, high2, lit1, lit2, stands1, stands2, tile1, tile2, k1, k2, fine1, fine2, stood } = LEVEL, share = V[3], m0 = M[g], m1 = M[g1], m2 = M[g2], m3 = M[g3], low = clamp01(1.2 - PICTURE.height * 10);
  for (let y = by; y <= yEnd; y += 1) {
    const ty = (y - by) * inv, uy = 1 - ty;
    // Along the row everything goes in even steps.
    let aa = A[g] * uy + A[g2] * ty, ra = R[g] * uy + R[g2] * ty, ga = G[g] * uy + G[g2] * ty, ba = B[g] * uy + B[g2] * ty;
    const ad = (A[g1] * uy + A[g3] * ty - aa) * inv, rd = (R[g1] * uy + R[g3] * ty - ra) * inv, gd = (G[g1] * uy + G[g3] * ty - ga) * inv, bd = (B[g1] * uy + B[g3] * ty - ba) * inv;
    let met = 9, metd = 0;
    if (whole && ring !== undefined) { met = Q[g] * uy + Q[g2] * ty; metd = (Q[g1] * uy + Q[g3] * ty - met) * inv; }
    let xx = 0, xd = 0, yy = 0, yd = 0, tt = 0, td = 0, fr = 0, frd = 0, fg = 0, fgd = 0, fb = 0, fbd = 0, ma = 0, md = 0;
    if (whole) {
      xx = X[g] * uy + X[g2] * ty; xd = (X[g1] * uy + X[g3] * ty - xx) * inv;
      yy = Y[g] * uy + Y[g2] * ty; yd = (Y[g1] * uy + Y[g3] * ty - yy) * inv;
      tt = T[g] * uy + T[g2] * ty; td = (T[g1] * uy + T[g3] * ty - tt) * inv;
      fr = FR[g] * uy + FR[g2] * ty; frd = (FR[g1] * uy + FR[g3] * ty - fr) * inv;
      fg = FG[g] * uy + FG[g2] * ty; fgd = (FG[g1] * uy + FG[g3] * ty - fg) * inv;
      fb = FB[g] * uy + FB[g2] * ty; fbd = (FB[g1] * uy + FB[g3] * ty - fb) * inv;
      ma = m0 * uy + m2 * ty; md = (m1 * uy + m3 * ty - ma) * inv;
    }
    const row = (y & 3) << 2;
    let co = 0, cod = 0, up = 0, upd = 0;
    if (near > 0) { co = CO[g] * uy + CO[g2] * ty; cod = (CO[g1] * uy + CO[g3] * ty - co) * inv; up = UP[g] * uy + UP[g2] * ty; upd = (UP[g1] * uy + UP[g3] * ty - up) * inv; }
    for (let x = bx; x <= xEnd; x += 1, aa += ad, ra += rd, ga += gd, ba += bd, xx += xd, yy += yd, tt += td, fr += frd, fg += fgd, fb += fbd, ma += md, met += metd, co += cod, up += upd) {
      const p = (x & 3) + row, bay = BAYER[p];
      let hides = aa, r = ra, gr = ga, b = ba, hole = 1, off = 0, offR = 0, offG = 0, offB = 0;
      if (any && !whole) {
        // The ball's edge, true to a cell: on it only the points on the ball are asked, off it only those off it.
        const tx = (x - bx) * inv, d3 = tx * ty, d1 = tx - d3, d2 = ty - d3, d0 = 1 - tx - ty + d3;
        const asked = E[g] * d0 + E[g1] * d1 + E[g2] * d2 + E[g3] * d3 > 0, on = asked ? true : m0 > 0 && m1 > 0 && m2 > 0 && m3 > 0;
        const a0 = m0 > 0 === on ? d0 + 1e-6 : 0, a1 = m1 > 0 === on ? d1 + 1e-6 : 0, a2 = m2 > 0 === on ? d2 + 1e-6 : 0, a3 = m3 > 0 === on ? d3 + 1e-6 : 0, k = 1 / (a0 + a1 + a2 + a3);
        hides = (A[g] * a0 + A[g1] * a1 + A[g2] * a2 + A[g3] * a3) * k; r = (R[g] * a0 + R[g1] * a1 + R[g2] * a2 + R[g3] * a3) * k;
        gr = (G[g] * a0 + G[g1] * a1 + G[g2] * a2 + G[g3] * a3) * k; b = (B[g] * a0 + B[g1] * a1 + B[g2] * a2 + B[g3] * a3) * k;
        ma = on ? (M[g] * a0 + M[g1] * a1 + M[g2] * a2 + M[g3] * a3) * k : 0; md = 0;
        if (on) {
          xx = (X[g] * a0 + X[g1] * a1 + X[g2] * a2 + X[g3] * a3) * k; yy = (Y[g] * a0 + Y[g1] * a1 + Y[g2] * a2 + Y[g3] * a3) * k; tt = (T[g] * a0 + T[g1] * a1 + T[g2] * a2 + T[g3] * a3) * k;
          // (From low down: between the last points on the ball and its edge the streets run together into the haze over it. Drawn on up from those points they stood as little upright blocks.)
          if (low > 0) {
            const b0 = m0 > 0 ? 0 : d0, b1 = m1 > 0 ? 0 : d1, b2 = m2 > 0 ? 0 : d2, b3 = m3 > 0 ? 0 : d3, all = 1 / Math.max(1e-6, A[g] * b0 + A[g1] * b1 + A[g2] * b2 + A[g3] * b3);
            off = low * (b0 + b1 + b2 + b3); offR = (R[g] * b0 + R[g1] * b1 + R[g2] * b2 + R[g3] * b3) * all; offG = (G[g] * b0 + G[g1] * b1 + G[g2] * b2 + G[g3] * b3) * all; offB = (B[g] * b0 + B[g1] * b1 + B[g2] * b2 + B[g3] * b3) * all;
          }
          if (ring !== undefined) met = (Q[g] * a0 + Q[g1] * a1 + Q[g2] * a2 + Q[g3] * a3) * k;
          fr = (FR[g] * a0 + FR[g1] * a1 + FR[g2] * a2 + FR[g3] * a3) * k; fg = (FG[g] * a0 + FG[g1] * a1 + FG[g2] * a2 + FG[g3] * a3) * k; fb = (FB[g] * a0 + FB[g1] * a1 + FB[g2] * a2 + FB[g3] * a3) * k;
        }
      }
      // The clouds round one stand before all that.
      let hit = -1, mix = 1, shown = now.a; // (`mix`: how much of the cell is what lies behind them.)
      if (near > 0) {
        const u = Math.floor(up + SIDE1[p] * loose);
        let c = Math.floor(co + SIDE2[p] * loose) - now.c0;
        if (c < 0) c += round; else if (c >= round) c -= round;
        if (c >= 0 && c < now.cols && u >= now.r0 && u < now.r1) {
          if (c >= now.cut) { shown = now.b; c -= now.cut; }
          hit = c * tall + u - now.r0;
          const n = shown.step[hit];
          if (n === NONE) hit = -1;
          // (Over the horizon, where the haze is thin, there is nothing for it to go over into: it stands whole, and low.)
          else { mix = MIX[n]; if (mix > 0) mix *= ease((hides - 0.8) * 5); }
        }
      }
      if (hit >= 0 && mix === 0) {
        if (quick && !lightning) { pixels[y * w + x] = bay * 255 < shown.part[hit] ? shown.light[hit] : shown.low[hit]; continue; }
        const own = shown.ink[hit];
        r = own & 255; gr = (own >>> 8) & 255; b = (own >>> 16) & 255; hides = 1;
        if (lightning) { const tx = (x - bx) * inv, f = (HS[g] * (1 - tx) + HS[g1] * tx) * uy + (HS[g2] * (1 - tx) + HS[g3] * tx) * ty; r += 190 * f; gr += 205 * f; b += 255 * f; }
      } else if (hit < 0 && hides < 0.97 && AIRY[((y & 7) << 3) | (x & 7)] >= hides) {
        // (No near cloud and no tops here: a cell of thin air that is no haze, or partly.)
        if (hides < FILLS || dye !== undefined) continue;
        hole = filled(hides);
      }
      if (ma > 0 && mix > 0) {
        // (Between two levels, and between two squares, the pattern decides: nothing is ever smeared.)
        const second = share > BAYER1[p], s = second ? k2 : k1, cells = second ? cells2 : cells1, inWindow = second ? fine2 : fine1;
        const mx = xx * s + s * 0.5 + bay - 0.5 + 1048576, my = yy * s + s * 0.5 + BAYER2[p] - 0.5 + 1048576;
        let li = ma, o = 0;
        if (inWindow) { const q = stood && s >= 4 ? topsAt(second ? high2 : high1, second ? stands2 : stands1, second ? tile2 : tile1, mx, my, s, BAYER3[p]) : ((my | 0) & EDGE) * SIDE + ((mx | 0) & EDGE); o = q << 2; if (carve > 0) li *= 1 + ((second ? lit2 : lit1)[q] * 0.0078125 - 1) * carve; }
        else o = ((my < 1048576 ? 0 : my >= 1048576 + mapH ? mapH - 1 : (my | 0) - 1048576) * mapW + ((mx | 0) & (mapW - 1))) << 2;
        const ice = inWindow ? (second ? tops2 : tops1)[o >> 2] : cells[o] + cells[o + 3] * 0.35, n = ((cells[o + 1] >> (inWindow && (second ? high2 : high1)[o >> 2] >= 100 ? 5 : 4)) * 64 + (ice > 255 ? 63 : ice < 0 ? 0 : ice >> 2)) * 3;
        if (met > dark0 && met < dark1 && ring !== undefined) li *= ringLets(met, ring, blur);
        r += (ink[n] + (hr - ink[n]) * tt) * fr * li;
        gr += (ink[n + 1] + (hg - ink[n + 1]) * tt) * fg * li;
        b += (ink[n + 2] + (hb - ink[n + 2]) * tt) * fb * li;
        if (off > 0) { r += (offR - r) * off; gr += (offG - gr) * off; b += (offB - b) * off; }
      }
      const at = y * w + x;
      // (Thin air: some cells of it, the rest what is behind.)
      if (hides < 0.97) { const k = 1 / hides; r *= k; gr *= k; b *= k; }
      if (hit >= 0 && mix > 0) {
        const own = shown.ink[hit];
        let f = 0;
        if (lightning) { const tx = (x - bx) * inv; f = (HS[g] * (1 - tx) + HS[g1] * tx) * uy + (HS[g2] * (1 - tx) + HS[g3] * tx) * ty; }
        r = ((own & 255) + 190 * f) * (1 - mix) + r * mix; gr = (((own >>> 8) & 255) + 205 * f) * (1 - mix) + gr * mix; b = (((own >>> 16) & 255) + 255 * f) * (1 - mix) + b * mix;
      }
      let light = r > gr ? (r > b ? r : b) : gr > b ? gr : b;
      if (light < 0.5) { if (hole === 1) pixels[at] = black; continue; }
      if (dye !== undefined) {
        const s = Math.min(0.999, (0.3 * r + 0.55 * gr + 0.15 * b) / 255) * (dye.length - 1) + bay * 0.999;
        const c = dye[Math.min(dye.length - 1, s | 0)];
        pixels[at] = pixel(c[0], c[1], c[2]);
        continue;
      }
      if (light > 255) { const k = 255 / light; r *= k; gr *= k; b *= k; light = 255; }
      // The light in steps, evener to the eye by its root; the colour as it is.
      const k = TONE[(ROOT[(light * 4.0157) | 0] + bay) | 0] / light;
      r *= k; gr *= k; b *= k;
      if (hole < 1) { const under = pixels[at] || ground; r = r * hole + (under & 255) * (1 - hole); gr = gr * hole + ((under >>> 8) & 255) * (1 - hole); b = b * hole + ((under >>> 16) & 255) * (1 - hole); }
      pixels[at] = 0xff000000 | ((b > kb ? b : kb) << 16) | ((gr > kg ? gr : kg) << 8) | (r > kr ? r : kr);
    }
  }
}
/** The most points its net can have in a picture so wide and high (`drawGas`: two cells apart for a ball under 130 across its radius, else four): a kernel is laid out for all of them at once, or it was laid out anew at every size the ball grew to. */
const netMost = (w: number, h: number): number => Math.max((Math.ceil(w / NET) + 3) * (Math.ceil(h / NET) + 3), (Math.min(150, Math.ceil(w / 2)) + 3) * (Math.min(150, Math.ceil(h / 2)) + 3));
/** A world's kernel laid out before it is first drawn, one piece a call; true: there is nothing left to lay. (`most`: with room for a map so large.) */
export function roomAhead(skin: Skin, w: number, h: number, most = 0): boolean {
  if (R.length < netMost(w, h)) { netOf(netMost(w, h)); return false; }
  return roomPiece(skin, w * h, netMost(w, h), SKY_TABLES, most);
}
function paint(pixels: Uint32Array, w: number, v: GasView, look: GasLook, skin: Skin, ink: Float32Array, x0: number, x1: number, y0: number, y1: number, cols: number, step: number, finest: number, near: number, struck: boolean): void {
  const { black, dye } = v;
  const kr = black & 255, kg = (black >>> 8) & 255, kb = (black >>> 16) & 255;
  const inv = 1 / step;
  const [hr, hg, hb] = look.haze;
  // (For nearly all of a picture among the clouds: the ring has the two tones ready.)
  const quick = dye === undefined, now = ringShown(), loose = now.focal < v.focal ? 1 : 0, sure = near * SURE;
  if (near > 0) for (let n = 0; n < FAR.length; n += 1) { const m = ease((FAR[n] - sure) / (near * GOES)); MIX[n] = m < 0.04 ? 0 : m > 0.96 ? 1 : m; }
  const { w: mapW, h: mapH } = skin.air;
  // (How hard the clouds' own height throws light and shade: more the nearer, till the march takes over.)
  const carve = LINE.deep;
  V[2] = step > NET ? 80 : 60;
  // The ring's shadow: how wide its edge is (the sun's width, over the way from the ring down to the clouds, aslant).
  const { ring } = v, blur = ((v.sunWide ?? SUN_WIDE) * 0.8) / Math.max(0.2, Math.abs(sun[1])), dark0 = ring === undefined ? 9 : ring[0] - blur, dark1 = ring === undefined ? 0 : ring[1] + blur;
  Object.assign(PICTURE, { w, inv, step, round: now.round, tall: now.r1 - now.r0, loose, black, ground: v.ground === undefined || v.ground === 0 ? black : v.ground, kr, kg, kb, hr, hg, hb, ink, mapW, mapH, now, quick, carve, ring, blur, dark0, dark1, near, finest, height: v.height, dye });
  // (What is far tops alone is but listed here, and painted all at one go: `tops.ts`.)
  const nodes = cols * (Math.floor((y1 - y0) / step) + 2), most = netMost(w, Math.floor(pixels.length / w)), room = quick ? roomFor(skin, pixels.length, nodes <= most ? most : nodes, SKY_TABLES) : null, list = room === null ? NO_BLOCKS : room.list;
  let tops = 0, skies = 0;
  // (Downward block by block, not across: the rings of near clouds lie in memory column by column.)
  for (let bx = x0, i = 0; bx <= x1; bx += step, i += 1) {
    for (let by = y0, j = 0; by <= y1; by += step, j += 1) {
      const yEnd = Math.min(y1, by + step - 1);
      const g = j * cols + i, g1 = g + 1, g2 = g + cols, g3 = g2 + 1;
      if (near <= 0 && A[g] + A[g1] + A[g2] + A[g3] < 0.03) continue;
      const xEnd = Math.min(x1, bx + step - 1), lightning = struck && HS[g] + HS[g1] + HS[g2] + HS[g3] > 0.004;
      if (quick && !lightning && near > 0 && allNear(FA, g, g1, g2, g3, sure) && (BENT && apart(g, g1, g2, g3) ? edgeBlock : quickBlock)(pixels, bx, by, xEnd, yEnd, g, g1, g2, g3)) continue;
      const m0 = M[g], m1 = M[g1], m2 = M[g2], m3 = M[g3], any = m0 + m1 + m2 + m3 > 0.004;
      const beside = near > 0 && (FA[g] > 0 || FA[g1] > 0 || FA[g2] > 0 || FA[g3] > 0);
      if (!any && quick && !beside && !(E[g] > 0 || E[g1] > 0 || E[g2] > 0 || E[g3] > 0)) { if (room === null) skyBlock(pixels, bx, by, xEnd, yEnd, g, g1, g2, g3); else { room.sky[skies] = g; skies += 1; } continue; }
      if (room !== null && !beside && m0 === 1 && m1 === 1 && m2 === 1 && m3 === 1) { list[tops] = g; tops += 1; continue; }
      if (any) levelsOf(skin, g, g1, g2, g3);
      if (quick && m0 === 1 && m1 === 1 && m2 === 1 && m3 === 1 && !(beside && lightning)) topsBlock(pixels, bx, by, xEnd, yEnd, g, g1, g2, g3, beside);
      else anyBlock(pixels, bx, by, xEnd, yEnd, g, g1, g2, g3, any, m0 > 0 && m1 > 0 && m2 > 0 && m3 > 0, lightning);
    }
  }
  if (room === null) return;
  // (For a few blocks the picture isn't worth carrying in and out.)
  const corner = (g: number): [number, number, number, number] => { const j = Math.floor(g / cols), bx = x0 + (g - j * cols) * step, by = y0 + j * step; return [bx, by, Math.min(x1, bx + step - 1), Math.min(y1, by + step - 1)]; };
  if (tops < 100) { for (let n = 0; n < tops; n += 1) { const g = list[n]; levelsOf(skin, g, g + 1, g + cols, g + cols + 1); topsBlock(pixels, ...corner(g), g, g + 1, g + cols, g + cols + 1, false); } tops = 0; }
  if (skies < 100 && tops === 0) { for (let n = 0; n < skies; n += 1) { const g = room.sky[n]; skyBlock(pixels, ...corner(g), g, g + 1, g + cols, g + cols + 1); } return; }
  laid(pixels, room, skin, ink, nodes, tops, skies, [w, step, inv, x0, x1, y0, y1, cols, black, hr, hg, hb, mapW, mapH, carve, finest, v.height, LINE.x0, LINE.y0, LINE.narrow, DEEP, V[2], ring === undefined ? 0 : 1, ring?.[0] ?? 0, ring?.[1] ?? 0, blur, dark0, dark1, TONES], v.ringOf ?? 0);
}
const NO_BLOCKS = new Int32Array(0);
/** The listed blocks painted by the kernel: all it reads laid into its memory (`asks`: in the order of `tops.c`), the picture carried in and out. */
function laid(pixels: Uint32Array, room: Room, skin: Skin, ink: Float32Array, nodes: number, tops: number, skies: number, asks: readonly number[], which: number): void {
  room.asks.set(asks);
  const lay = (n: number, of: Float32Array): void => room.nets.set(of.subarray(0, nodes), n * room.nodes);
  if (tops > 0) { lay(0, X); lay(1, Y); lay(2, L); lay(3, T); lay(4, Q); lay(5, FR); lay(6, FG); lay(7, FB); }
  if (skies > 0) { lay(8, R); lay(9, G); lay(10, B); lay(11, A); }
  if (room.ink !== ink) { room.ink = ink; for (let n = 0; n < 1024; n += 1) for (let c = 0; c < 3; c += 1) room.inks[n * 4 + c] = ink[n * 3 + c]; }
  if (room.ring !== which && which === ringletsOf) { room.ring = which; room.ringlets.set(ringlet); room.sums.set(ringSum); }
  room.px.set(pixels);
  if (tops > 0) { levelsTo(room, skin, Math.ceil(PICTURE.finest) + 1); room.k.tops(tops); }
  if (skies > 0) room.k.skies(skies, PICTURE.black, PICTURE.ground);
  pixels.set(pixels.length === room.px.length ? room.px : room.px.subarray(0, pixels.length));
}
const allNear = (far: Float32Array, g: number, g1: number, g2: number, g3: number, sure: number): boolean => far[g] > 0 && far[g1] > 0 && far[g2] > 0 && far[g3] > 0 && far[g] < sure && far[g1] < sure && far[g2] < sure && far[g3] < sure;

/** How finely a ring's ringlets lie. */
const RINGLETS = 340;
const ringlet = new Float32Array(RINGLETS);
let ringletsOf = -1;
const drawn = (a: number, b: number, c: number): number => {
  let x = (Math.imul(a + 1013, 374761393) + Math.imul(b + 77, 668265263) + Math.imul(c + 5, 1440662683)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
/** The ringlets' sums, so that a cell that holds many of them takes their middle. */
const ringSum = new Float32Array(RINGLETS + 1);
function ringletsFor(which: number): void {
  if (ringletsOf === which) return;
  ringletsOf = which;
  let slow = 0.6, fast = 0.5;
  for (let n = 0; n < RINGLETS; n += 1) {
    if (n % 26 === 0) slow = drawn(n, which, 1);
    fast += (drawn(n, which, 2) - fast) * 0.6;
    const u = n / RINGLETS;
    ringlet[n] = u > 0.48 && u < 0.56 ? 0 : clamp01((0.25 + slow * 0.65 + (fast - 0.5) * 0.7) * Math.min(1, u * 14, (1 - u) * 9));
    ringSum[n + 1] = ringSum[n] + ringlet[n];
  }
}
const THICKS = new Float64Array(RINGLETS);
/** Of a row of the screen (`bandIn`): from which cell to before which the ring's band may lie, and from which to before which its empty middle surely does (-1: nowhere). */
const SPANS = new Int32Array(4);
/**
 * Where a row meets the ring's plane between its two edges. The place it meets at, times how steeply the line falls, goes evenly along the row: so each edge is a square equation, and
 * between its two answers one is inside that edge. A cell is given at both ends, and the cells are asked one by one all the same.
 */
function bandIn(fx: number, fy: number, fz: number, x0: number, x1: number, in2: number, out2: number): void {
  const [ex, ey, ez] = eye, [ax, ay, az] = across, p0 = ex * fy - ey * fx, p1 = ex * ay - ey * ax, q0 = ez * fy - ey * fz, q1 = ez * ay - ey * az, a = p1 * p1 + q1 * q1, b = p0 * p1 + q0 * q1, c = p0 * p0 + q0 * q0;
  SPANS[0] = x0; SPANS[1] = x1; SPANS[2] = SPANS[3] = -1;
  const outA = a - out2 * ay * ay, outB = b - out2 * fy * ay, outC = c - out2 * fy * fy;
  if (outA > a * 1e-6) {
    const d = outB * outB - outA * outC;
    if (d <= 0) { SPANS[1] = x0; return; }
    const root = Math.sqrt(d);
    SPANS[0] = Math.max(x0, Math.min(x1, Math.floor((-outB - root) / outA - 1.5))); SPANS[1] = Math.max(x0, Math.min(x1, Math.ceil((-outB + root) / outA + 1.5)));
  }
  const inA = a - in2 * ay * ay, inB = b - in2 * fy * ay, inC = c - in2 * fy * fy;
  if (inA > a * 1e-6) {
    const d = inB * inB - inA * inC;
    if (d <= 0) return;
    const root = Math.sqrt(d), from = Math.max(SPANS[0], Math.ceil((-inB - root) / inA + 0.5)), to = Math.min(SPANS[1], Math.floor((-inB + root) / inA - 1.5));
    if (to > from) { SPANS[2] = from; SPANS[3] = to; }
  }
}
/**
 * Its ring, from afar and from low down the same: a band of small bodies round its middle, dark where the world's own shadow falls. What lies behind the world is laid before it is drawn
 * (so the air's haze and the clouds stand before it), what lies before it after (`front`). `part` of its cells are shown.
 */
export function drawGasRing(pixels: Uint32Array, w: number, h: number, v: GasView, look: GasLook, which: number, part: number, front = false): void {
  const ring = v.ring;
  if (ring === undefined || part <= 0) return;
  seat(w, h, v);
  ringletsFor(which);
  const r2 = (v.r + (front ? 1.5 : -1.5)) ** 2;
  const tones = [0.2, 0.34, 0.5, 0.75, 1].map((k) => pixel((look.ice[0] * 0.6 + 90) * k * v.sun[0], (look.ice[1] * 0.6 + 88) * k * v.sun[1], (look.ice[2] * 0.6 + 84) * k * v.sun[2]));
  const away = 1 + v.height, wideSun = v.sunWide ?? SUN_WIDE;
  const out = v.height > 1 ? v.r * ring[1] * (1 + 2 / v.height) + 2 : Infinity;
  const x0 = Math.max(0, Math.floor(v.cx - out)), x1 = Math.min(w, Math.ceil(v.cx + out)), y0 = Math.max(0, Math.floor(v.cy - out)), y1 = Math.min(h, Math.ceil(v.cy + out));
  // How many ringlets a cell holds, and how much of a clump can still be told.
  const wide = Math.max(1, Math.min(60, ((RINGLETS / (ring[1] - ring[0])) * v.height) / v.focal)), clumped = 1 / Math.max(1, wide / 3);
  const [ex, ey, ez] = eye, [ax, ay, az] = across, [lx, , lz] = sun, [inner, outer] = ring, per = RINGLETS / (outer - inner), in2 = inner * inner, out2 = outer * outer;
  // (The densest a cell can come out, by how much of a clump is told; and each ringlet's thickness, evened over a cell.)
  const most = 1.001 + 0.45 * clumped, near2 = (v.r + 6) ** 2, far = v.height > 1; // (Nearer, its disc is no longer the circle the page has.)
  for (let n = 0; n < RINGLETS; n += 1) { const n0 = Math.max(0, Math.floor(n - wide / 2)), n1 = Math.min(RINGLETS, Math.ceil(n + wide / 2)); THICKS[n] = wide > 1 ? (ringSum[n1] - ringSum[n0]) / (n1 - n0) : ringlet[n]; }
  for (let y = y0; y < y1; y += 1) {
    const fx = at0[0] + down[0] * (y + 0.5), fy = at0[1] + down[1] * (y + 0.5), fz = at0[2] + down[2] * (y + 0.5), my = (y + 0.5 - v.cy) * (y + 0.5 - v.cy), row = (y & 3) << 2;
    // (Where in this row the band is at all, and where its empty middle: only there is it asked cell by cell.)
    bandIn(fx, fy, fz, x0, x1, in2, out2);
    const from = SPANS[0], to = SPANS[1];
    let gap = SPANS[2], after = SPANS[3];
    // (And the ball's own stretch: before the world nothing off it is wanted, behind it nothing on it.)
    const half = my < r2 ? Math.sqrt(r2 - my) : -1, left = Math.ceil(v.cx - half + 1), right = Math.floor(v.cx + half - 1);
    if (front && half < 0) continue;
    const by = far ? (my < near2 ? Math.sqrt(near2 - my) : -1) : 1e9, nearLeft = v.cx - by - 1, nearRight = v.cx + by;
    const begin = front ? Math.max(from, left - 3) : from, end = front ? Math.min(to, right + 3) : to, hides = !front && half > 2;
    for (let x = begin; x < end; x += 1) {
      if (x === gap) { x = after - 1; gap = after = -1; continue; }
      if (hides && x >= left && x < right) { if (gap > x && gap < right) { x = Math.max(right, after) - 1; gap = -1; } else x = right - 1; continue; }
      // (Behind the ball, or off it: known by its disc, but for its very edge.)
      if ((x + 0.5 - v.cx) * (x + 0.5 - v.cx) + my < r2 !== front) continue;
      // (What says no most often and most cheaply is asked first: is it the ring at all, and is there a ringlet for this cell.)
      const dy = fy + ay * (x + 0.5), t = -ey / dy;
      if (!(t > 0)) continue;
      const dx = fx + ax * (x + 0.5), dz = fz + az * (x + 0.5), px = ex + dx * t, pz = ez + dz * t, far2 = px * px + pz * pz;
      if (far2 <= in2 || far2 >= out2) continue;
      const reach = Math.sqrt(far2), n = ((reach - inner) * per) | 0, bay = BAYER[(x & 3) + row];
      const thick = THICKS[n];
      if (bay >= thick * most) continue;
      // (Before the world only what is nearer than it; behind it only what it doesn't hide: well off its disc nothing is hid.)
      if (front || (x > nearLeft && x < nearRight)) { const b = ex * dx + ey * dy + ez * dz, dd = dx * dx + dy * dy + dz * dz, meets = b < 0 && away * away - (b * b) / dd < 1; if (meets !== front || (front && t > -b / dd)) continue; }
      // The world's own shadow on it: as soft at its edge as the sun is wide, the farther behind the softer.
      const toward = px * lx + pz * lz;
      let lit = 1;
      if (toward < 0) {
        const off = Math.sqrt(Math.max(0, far2 - toward * toward)) - 1, soft = -toward * wideSun;
        if (off <= -soft) continue;
        if (off < soft) lit = 0.5 + (0.5 * off) / soft;
        if (lit < 0.3 && lit < drawn(x, y, 4) * 0.3) continue;
      }
      const shown = thick * (0.25 + 0.75 * lit);
      if (bay >= shown * most) continue;
      const turn = atan2Fast(px, pz) + (0.012 * v.clock) / (reach * Math.sqrt(reach)), clump = 0.5 + (drawn(Math.floor((turn / TAU) * 900), n, 9) - 0.5) * clumped;
      if (bay >= shown * (0.55 + 0.9 * clump) || (part < 1 && drawn(x, y, 3) >= part)) continue;
      pixels[y * w + x] = tones[(clump > 0.8 ? 4 : clump > 0.35 ? 3 : 2) - (lit > 0.8 ? 0 : lit > 0.45 ? 1 : 2)];
    }
  }
}
