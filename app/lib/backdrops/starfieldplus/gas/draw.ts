/**
 * INTO A GAS WORLD: the one drawer, from the ball seen whole to the dark. Every cell looks along its own line into one air (`skin.ts`): far off the line meets the tops of the clouds and
 * takes their colour; near, the same tops have height, and the line goes on between them through three decks, each with clear air under it, dimmer and warmer the deeper. What
 * reaches the eye is worked out at a net of points; the clouds' own fine marks are put in at every cell where they can still be told.
 */
import { pixel } from '../../engine';
import type { GasLook } from './looks';
import { FAR, LOOK, NONE, RING, TONES, less, PASS, lookAlong, ringRound, ringShown, ringWas, tendRing } from './near';
import { LEVELS, WINDOW, type Skin, calm, ready, tend } from './skin';
import { DEEP } from './way';

export type GasView = {
  /** The disc's middle and radius on the screen, as the page has them; the camera's height over the clouds in radii, and its focal length in cells. */
  cx: number; cy: number; r: number; height: number; focal: number;
  /** The height the wheel is taking it to (absent: it hangs still). */
  goes?: number;
  /** Toward its sun, and the world's own frame, both in the frame facing it: x right, y down, z away. */
  lx: number; ly: number; lz: number; frame: ArrayLike<number>;
  /** The sun's own colour (0 to 1 each), the page's black, the sky's clock. */
  sun: readonly [number, number, number]; black: number; clock: number;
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

const TAU = Math.PI * 2;
const BAYER = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16));
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (v: number): number => { const c = clamp01(v); return c * c * (3 - 2 * c); };
/** How many cells apart the net's points are. */
export const NET = 4;
/** What the last picture did, for the checks. */
export const DONE = { nodes: 0, looks: 0, rows: 0, fine: 0 };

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
const LINE = { x: 0, y: 0, falls: 1, far: 1, calm: 0, deep: 0, x0: 0, y0: 0, narrow: 1, key: 0 };
/** What ink a square's ice has: from afar its own, nearer that of its sheet (a low one, a high one, a step between, as `skin.ts` lays them). */
const SHEET = new Uint8Array(256);
function decks(calm: number): void {
  if (LINE.calm === calm && SHEET[255] > 0) return;
  LINE.calm = calm;
  for (let n = 0; n < 256; n += 1) {
    const step = ease((n - 92) / 46), flat = 66 + step * 112 + (n - 92 - step * 46) * 0.3;
    SHEET[n] = Math.max(0, Math.min(255, Math.round(n + (flat - n) * calm)));
  }
}
/** (Said here again as plain numbers: they are asked for at every cell.) */
const SIDE: number = WINDOW, EDGE = SIDE - 1;
/** How far a line has come over the map, toward the eye, for each step it is over the sheet. */
const V = new Float64Array(2);
/**
 * What a line meets on its way down to the sheet at (`x`, `y`): the first thing that stands as high as the line is there, asked at four heights; else the sheet itself. Its square's number in
 * the level. (`s`: the level's squares in one of the map's; `up`: this cell's own part of a step.)
 */
function topsAt(high: Uint8Array, x: number, y: number, s: number, up: number): number {
  const vx = (V[0] * s) / 255, vy = (V[1] * s) / 255;
  for (let z = (3.25 + 0.75 * up) * 60; z > 0; z -= 60) {
    const q = (((y + vy * z) | 0) & EDGE) * SIDE + (((x + vx * z) | 0) & EDGE);
    if (high[q] >= z) return q;
  }
  return ((y | 0) & EDGE) * SIDE + ((x | 0) & EDGE);
}
/** The net: at each point the light that comes along the line (red, green, blue), how much of what is behind is hidden, and where the clouds' own marks are read: the map's square, how fine, how strongly. */
let R = new Float32Array(0), G = new Float32Array(0), B = new Float32Array(0), A = new Float32Array(0), X = new Float32Array(0), Y = new Float32Array(0), L = new Float32Array(0), M = new Float32Array(0), T = new Float32Array(0), E = new Float32Array(0), Q = new Float32Array(0);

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
  const step = Math.max(1, Math.min(v.r < 130 ? NET / 2 : NET, Math.floor(v.r / 10)));
  const cols = Math.floor((x1 - x0) / step) + 2, lines = Math.floor((y1 - y0) / step) + 2;
  if (R.length < cols * lines) {
    [R, G, B, A, X] = [0, 0, 0, 0, 0].map(() => new Float32Array(cols * lines));
    [Y, L, M, T, E, Q] = [0, 0, 0, 0, 0, 0].map(() => new Float32Array(cols * lines));
    [CO, UP, HS, FA, CO2, UP2, FA2] = [0, 0, 0, 0, 0, 0, 0].map(() => new Float32Array(cols * lines));
    HID = new Uint8Array(cols * lines);
  }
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
  decks(Math.round(ease((0.42 - height) / 0.3) * 32) / 32);
  const clear = Math.max(height + 0.04 * DEEP, DEEP * 0.1);
  const want = Math.min(LEVELS, Math.max(0, Math.log2((texel * focal) / Math.max(1e-9, clear * 1.5))));
  DONE.rows = tend(skin, camX, camY, want, rows, LINE);
  const have = ready(skin, want);
  // (A level that has just come is gone over to in a few pictures.)
  skin.fine = v.still === true || skin.fine > have ? have : Math.min(have, skin.fine + 0.12);
  const finest = Math.min(skin.fine, want);
  DONE.fine = finest;
  // How much the clouds' height is to be seen: nothing while they are thinner than a fraction of a cell.
  // (Told line by line, below: a cloud `FAR_OFF` away is a few cells high.)
const over = ease((height / DEEP - 0.12) / 0.3);
  // (And they come in from under one: none from a quarter of that up.)
  const most = (DEEP * 0.36 * focal) / 9, FAR_OFF = most * ease((0.27 * most - height) / (0.11 * most));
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
    // (From over the highest towers nothing near stands higher than this tangent.)
    const stands = height > DEEP * 2 ? (DEEP * 2 - height) / (DEEP * 17) : Infinity;
    for (let j = 0; j < lines; j += 1) for (let i = 0; i < cols; i += 1) {
      // Which column of the ring this line looks along, and how high (`near.ts`).
      const g = j * cols + i, sx = x0 + i * step + 0.5, sy = y0 + j * step + 0.5;
      const dx = at0[0] + across[0] * sx + down[0] * sy, dy = at0[1] + across[1] * sx + down[1] * sy, dz = at0[2] + across[2] * sx + down[2] * sy;
      const de = dx * eX + dz * eZ, dn = dx * nX + dy * nY + dz * nZ, ground = Math.sqrt(de * de + dn * dn) + 1e-9;
      let turn = atan2Fast(de, dn) / TAU;
      if (turn - middle > 0.5) turn -= 1; else if (turn - middle < -0.5) turn += 1;
      CO[g] = turn * round; UP[g] = (dx * ux + dy * uy + dz * uz) / ground;
      if (CO[g] < from) from = CO[g];
      if (CO[g] > to) to = CO[g];
      if (UP[g] > highest) highest = UP[g];
      if (UP[g] < lowest) lowest = UP[g];
    }
    tendRing({ skin, look, ink, focal, height, goes: v.goes ?? height, x: camX, y: camY, perEast: perRad / cosLat, perNorth: perRad, sunUp, sunE, sunN, sun: v.sun, day: 1.04 * clamp01(sunUp + 0.1) ** 0.62, black: [v.black & 255, (v.black >>> 8) & 255, (v.black >>> 16) & 255], finest }, Math.floor(from) - 1, Math.ceil(to) + 1, FRESH, Math.max(lowest + 0.05, Math.min(highest, stands)), lowest, v.still === true);
    struck = SPARKS.some((p) => p.light > 0);
    const old = PASS.part < 1;
    // (Risen over the tops from where the ring was seen, it says less and less of what is under one: it goes, cell by cell, and the tops as from afar come in its place.)
    SINCE.stale = v.still === true || (v.goes ?? height) < height - DEEP * 0.02 ? 0 : clamp01((height - Math.max(ringShown().height, DEEP * 0.1)) / (DEEP * 1.1) - 0.25) * clamp01(height / (DEEP * 0.3));
    for (const it of old ? [ringShown(), ringWas()] : [ringShown()]) {
      Object.assign(SINCE, { east: ((camX - it.x) / perRad) * cosLat, north: (it.y - camY) / perRad, rise: height - it.height });
      const first = it === ringShown();
      findAll(it, cols * lines, old && first, camX, camY, perRad / cosLat, perRad, height, round, struck && first);
    }
    if (old) { [CO, CO2] = [CO2, CO]; [UP, UP2] = [UP2, UP]; }
    // Where the clouds round one cover all, what is behind them isn't asked for.
    const sure = FAR_OFF * 0.35;
    for (let j = 0; j < lines; j += 1) for (let i = 0; i < cols; i += 1) {
      const g = j * cols + i;
      HID[g] = 1;
      for (let b = Math.max(0, j - 1); b <= j + 1 && b < lines; b += 1) for (let a = Math.max(0, i - 1); a <= i + 1 && a < cols; a += 1) { const f = FA[b * cols + a]; if (f <= 0 || f >= sure || SINCE.stale > 0 || (PASS.part < 1 && (FA2[b * cols + a] <= 0 || FA2[b * cols + a] >= sure))) HID[g] = 0; }
    }
  }
  // (What stands behind the near clouds isn't worked out; should a cell see past them, it is this haze.)
  let [br, bg, bb] = [0, 0, 0];
  if (relief > 0) { skyOf(Math.min(0, height), -0.4, height, hazeHigh, sunUp, 0, 1, look, v.sun); [br, bg, bb] = [skyC[0] * 0.7, skyC[1] * 0.7, skyC[2] * 0.7]; }
  let nodes = 0;
  for (let j = 0; j < lines; j += 1) {
    for (let i = 0; i < cols; i += 1) {
      const g = j * cols + i;
      if (relief > 0 && HID[g] === 1) { M[g] = 0; A[g] = 1; R[g] = br; G[g] = bg; B[g] = bb; continue; }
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
      // (Where the ring has nothing to say, a gap, or a place it doesn't hold yet, the tops go on as from afar.)
      const flatly = farTop > 0 ? (relief > 0 && (FA[g] <= 0 || SINCE.stale > 0) ? 1 - inAir : over) : 0;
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
        li = 1.08 * li ** 0.62;
        // (Seen aslant, through more of the haze: the edge is softer and dimmer.)
        const rim = (1 - slant) ** 3;
        li *= 1 - 0.35 * rim * clamp01(height * 6);
        // (Where the sun's line through here meets the ring: its shadow is laid at every cell, below.)
        if (v.ring !== undefined) Q[g] = ringMet(px, py, pz);
        if (v.moons !== undefined) for (const moon of v.moons) li *= moonShade(px, py, pz, moon);
        fr = li * sr; fg = li * sg; fb = li * sb;
        if (li < 0.25) for (let n = 0; n < SPARKS.length; n += 1) { const p = SPARKS[n]; if (p.light > 0) { let ex = X[g] - p.far; ex -= Math.round(ex / air.w) * air.w; const ey = Y[g] - p.farY, s = p.light * less((ex * ex + ey * ey) / 26) * (1 - li * 4) * 1.6; fr += s * 0.8; fg += s * 0.86; fb += s; } }
        if (two !== undefined) { const l2 = clamp01(px * sun2[0] + py * sun2[1] + pz * sun2[2] + 0.1) ** 0.62 * two.lit; fr += l2 * two.sun[0]; fg += l2 * two.sun[1]; fb += l2 * two.sun[2]; }
        T[g] = Math.max(rim * 0.5, (1 - less((farTop * farTop) / (fogFar * fogFar))) * 0.45);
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
        const sky = skyOf(low1, b, height, hazeHigh, there, dx * sun[0] + dy * sun[1] + dz * sun[2], inAir, look, v.sun);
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
/** In how many pictures a whole ring is worked out. */
export const FRESH = 20;
/** How far the camera has gone since the ring shown was seen (radii). */
const SINCE = { east: 0, north: 0, rise: 0, stale: 0 };
let CO = new Float32Array(0), UP = new Float32Array(0), HS = new Float32Array(0), FA = new Float32Array(0), CO2 = new Float32Array(0), UP2 = new Float32Array(0), FA2 = new Float32Array(0), HID = new Uint8Array(0);
/**
 * For each line of the net, where in ring `it` to look (`near.ts` lookAlong), and how much lightning there is on its cloud. The lines' own columns and tangents are in `CO` and `UP`; the
 * answers take their place, or go beside them (`aside`: another ring is asked after).
 */
function findAll(it: ReturnType<typeof ringShown>, many: number, aside: boolean, x: number, y: number, perEast: number, perNorth: number, height: number, round: number, struck: boolean): void {
  const [c, u, f] = aside ? [CO2, UP2, FA] : it === ringShown() ? [CO, UP, FA] : [CO, UP, FA2];
  for (let g = 0; g < many; g += 1) {
    const way = (CO[g] / round) * TAU, e = Math.sin(way), n = Math.cos(way), t = UP[g];
    lookAlong(it, CO[g], t, SINCE.east * e + SINCE.north * n, SINCE.east * n - SINCE.north * e, SINCE.rise);
    c[g] = LOOK.c; u[g] = LOOK.r; f[g] = LOOK.far;
    if (!struck) continue;
    let s = 0;
    if (LOOK.far > 0) {
      const mx = x + e * LOOK.far * perEast, my = y - n * LOOK.far * perNorth, z = height + t * LOOK.far;
      for (let k = 0; k < SPARKS.length; k += 1) { const p = SPARKS[k]; if (p.light > 0) { const ex = mx - p.x, ey = my - p.y; s += p.light * less((ex * ex + ey * ey) / p.wide + ((z - p.z) / DEEP) ** 2 * 5); } }
    }
    HS[g] = s;
  }
}
let FR = new Float32Array(0), FG = new Float32Array(0), FB = new Float32Array(0);
function X2(g: number, r: number, gg: number, b: number): void {
  if (FR.length < R.length) [FR, FG, FB] = [new Float32Array(R.length), new Float32Array(R.length), new Float32Array(R.length)];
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
const depthNow = (height: number): number => clamp01((AMONG - height) / AMONG);

const skyC = new Float32Array(3);
/** The sky's own light along a line that goes by `low` over the tops; how much of it hides what is behind. */
function skyOf(low: number, b: number, height: number, high: number, sunUp: number, toSun: number, inAir: number, look: GasLook, s: readonly [number, number, number]): number {
  const day = clamp01((sunUp + 0.1) / 0.4);
  const dim = Math.max(0, -height / DEEP);
  // (How much air the line goes through: past the ball, as low as it comes; up from the eye, the less the steeper.)
  const thin = b < 0 ? Math.exp(-Math.max(0, low) / high) * 6 : (Math.exp(-Math.max(0, height) / high) * 0.42) / (b + 0.07);
  const cover = 1 - (1 - inAir * 0.96) * Math.exp(-thin * (1 - 0.5 * clamp01(height * 5)));
  // The sun, a dull spot through the cloud over one: wider and dimmer the deeper.
  const spot = inAir * (0.55 * Math.max(0, toSun) ** 40 + 0.35 * Math.max(0, toSun) ** 7);
  const up = clamp01(b * 1.6);
  const light = day * (1 - 0.25 * inAir) * (0.42 + (0.4 - 0.3 * inAir) * Math.min(1, thin / 3) + 0.3 * inAir * up + spot);
  for (let c = 0; c < 3; c += 1) skyC[c] = ((look.deep[c] * 0.8 + (look.haze[c] - look.deep[c] * 0.8) * clamp01(thin * 0.24)) * (1 - inAir) + (look.haze[c] * 0.65 + look.second[c] * 0.35) * inAir) * light * s[c] * less((dim / look.reach[c]) ** 2) + look.glow[c] * look.ember * dim * dim * 0.5;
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

/** Which cells pass over to a new ring first: an even scatter that isn't the tones' own pattern. */
const SCATTER = Float32Array.from({ length: 256 }, (_, n) => { const v = (n & 15) * 0.7548776662 + (n >> 4) * 0.5698402910; return v - Math.floor(v); });
const BAYER255 = BAYER.map((v) => v * 255);
/** The three other turnings of the pattern: which level, and how far aside a cell looks. */
const BAYER1 = BAYER.map((_, n) => BAYER[((n + 1) & 3) + (((n >> 2) + 2) & 3) * 4]), BAYER2 = BAYER.map((_, n) => BAYER[((n >> 2) & 3) + (((n & 3) + 1) & 3) * 4]), BAYER3 = BAYER.map((_, n) => BAYER[((n + 2) & 3) + (((n >> 2) + 1) & 3) * 4]);
const ROOT = new Float32Array(1026);
for (let n = 0; n < 1026; n += 1) ROOT[n] = Math.sqrt(n / 1024);
function paint(pixels: Uint32Array, w: number, v: GasView, look: GasLook, skin: Skin, ink: Float32Array, x0: number, x1: number, y0: number, y1: number, cols: number, step: number, finest: number, near: number, struck: boolean): void {
  const { black, dye } = v;
  const round = ringRound(v.focal);
  const kr = black & 255, kg = (black >>> 8) & 255, kb = (black >>> 16) & 255;
  const inv = 1 / step;
  const [hr, hg, hb] = look.haze;
  // (For nearly all of a picture among the clouds: the ring has the two tones ready.)
  const quick = dye === undefined, now = ringShown(), was = ringWas(), stale = near > 0 ? SINCE.stale : 0, passing = near > 0 && PASS.part < 1, passed = PASS.part, sure = near * 0.35, edge = near * 0.4;
  const { c0: rc0, c1: rc1, r0: rr0, r1: rr1, tall } = now;
  const { w: mapW, h: mapH } = skin.air;
  // (How hard the clouds' own height throws light and shade: more the nearer, till the march takes over.)
  const carve = LINE.deep;
  // (A head that stands high is fresh ice: whiter than the sheet, with little dust.)
  // (And on the sheets lie streets of thicker and thinner cloud, along the wind.)
  const white = LINE.calm, streets = 0.42 * LINE.calm, pale = LINE.calm > 0.5 ? 5 : 4;
  // The ring's shadow: how wide its edge is (the sun's width, over the way from the ring down to the clouds, aslant).
  const { ring } = v, blur = ((v.sunWide ?? SUN_WIDE) * 0.8) / Math.max(0.2, Math.abs(sun[1])), dark0 = ring === undefined ? 9 : ring[0] - blur, dark1 = ring === undefined ? 0 : ring[1] + blur;
  for (let by = y0, j = 0; by <= y1; by += step, j += 1) {
    const yEnd = Math.min(y1, by + step - 1);
    for (let bx = x0, i = 0; bx <= x1; bx += step, i += 1) {
      const g = j * cols + i, g1 = g + 1, g2 = g + cols, g3 = g2 + 1;
      if (near <= 0 && A[g] + A[g1] + A[g2] + A[g3] < 0.03) continue;
      const xEnd = Math.min(x1, bx + step - 1);
      const lightning = struck && HS[g] + HS[g1] + HS[g2] + HS[g3] > 0.004;
      if (quick && !lightning && near > 0 && stale === 0 && FA[g] > 0 && FA[g1] > 0 && FA[g2] > 0 && FA[g3] > 0 && Math.max(FA[g], FA[g1], FA[g2], FA[g3]) < sure && (!passing || (FA2[g] > 0 && FA2[g1] > 0 && FA2[g2] > 0 && FA2[g3] > 0 && Math.max(FA2[g], FA2[g1], FA2[g2], FA2[g3]) < sure))) {
        // (All four corners on near clouds: the ring's tones as they are; should one cell look past them, the block is done the long way.)
        let whole = true;
        for (let y = by; y <= yEnd && whole; y += 1) {
          const ty = (y - by) * inv, uy = 1 - ty, line = y * w, row = (y & 3) << 2;
          let co = CO[g] * uy + CO[g2] * ty, up = UP[g] * uy + UP[g2] * ty;
          const cod = (CO[g1] * uy + CO[g3] * ty - co) * inv, upd = (UP[g1] * uy + UP[g3] * ty - up) * inv;
          let oc = 0, ocd = 0, ou = 0, oud = 0;
          if (passing) { oc = CO2[g] * uy + CO2[g2] * ty; ocd = (CO2[g1] * uy + CO2[g3] * ty - oc) * inv; ou = UP2[g] * uy + UP2[g2] * ty; oud = (UP2[g1] * uy + UP2[g3] * ty - ou) * inv; }
          for (let x = bx; x <= xEnd; x += 1, co += cod, up += upd, oc += ocd, ou += oud) {
            const older = passing && SCATTER[((y & 15) << 4) | (x & 15)] >= passed, it = older ? was : now;
            const c = Math.floor(older ? oc : co), u = (older ? ou : up) | 0;
            if (older ? c < was.c0 || c > was.c1 || u < was.r0 || u >= was.r1 : c < rc0 || c > rc1 || u < rr0 || u >= rr1) { whole = false; break; }
            const hit = (c < 0 ? c + round : c >= round ? c - round : c) * tall + u;
            if (it.step[hit] === NONE) { whole = false; break; }
            pixels[line + x] = BAYER255[(x & 3) + row] < it.part[hit] ? it.light[hit] : it.low[hit];
          }
        }
        if (whole) continue;
      }
      const m0 = M[g], m1 = M[g1], m2 = M[g2], m3 = M[g3], any = m0 + m1 + m2 + m3 > 0.004, whole = m0 > 0 && m1 > 0 && m2 > 0 && m3 > 0;
      // Which two levels this block is read from, each with room for all of it; else a coarser one.
      let cells1 = skin.levels[0].cells, cells2 = cells1, high1 = skin.levels[0].high, high2 = high1, lit1 = skin.levels[0].lit, lit2 = lit1, k1 = 1, k2 = 1, fine1 = false, fine2 = false, share = 0, stood = false;
      if (any) {
        const least = Math.min(m0 > 0 ? X[g] : Infinity, m1 > 0 ? X[g1] : Infinity, m2 > 0 ? X[g2] : Infinity, m3 > 0 ? X[g3] : Infinity), most = Math.max(m0 > 0 ? X[g] : -Infinity, m1 > 0 ? X[g1] : -Infinity, m2 > 0 ? X[g2] : -Infinity, m3 > 0 ? X[g3] : -Infinity);
        const low = Math.min(m0 > 0 ? Y[g] : Infinity, m1 > 0 ? Y[g1] : Infinity, m2 > 0 ? Y[g2] : Infinity, m3 > 0 ? Y[g3] : Infinity), high = Math.max(m0 > 0 ? Y[g] : -Infinity, m1 > 0 ? Y[g1] : -Infinity, m2 > 0 ? Y[g2] : -Infinity, m3 > 0 ? Y[g3] : -Infinity);
        const f = Math.max(0, Math.min(finest, m0 > 0 ? L[g] : m1 > 0 ? L[g1] : m2 > 0 ? L[g2] : L[g3]));
        const fits = (l: number): boolean => {
          const level = skin.levels[l], s = 1 << l;
          return level !== undefined && (least - 1) * s >= level.x && (most + 2) * s < level.x + WINDOW && (low - 1) * s >= level.y && (high + 2) * s < level.y + WINDOW;
        };
        let l1 = Math.floor(f), l2 = Math.min(LEVELS, l1 + 1);
        share = f - l1;
        while (l1 > 0 && !fits(l1)) l1 -= 1;
        while (l2 > l1 && !fits(l2)) l2 -= 1;
        const one = skin.levels[l1], next = skin.levels[l2];
        k1 = 1 << l1; k2 = 1 << l2; fine1 = l1 > 0; fine2 = l2 > 0; cells1 = one.cells; cells2 = next.cells; high1 = one.high; high2 = next.high; lit1 = one.lit; lit2 = next.lit;
        if (carve > 0) {
          // (Toward the eye over the map: far off as flat as the line is, but no flatter than a head can still be told.)
          const ex = (LINE.x0 - (least + most) / 2) * LINE.narrow, ey = LINE.y0 - (low + high) / 2, ground = Math.hypot(ex, ey) + 1e-6, lie = (carve * Math.min(3.2, ground * DEEP / Math.max(1e-6, v.height + (ground * DEEP) ** 2 / 2) * (1 + (ground * DEEP) ** 2))) / ground;
          V[0] = (ex * lie) / LINE.narrow; V[1] = ey * lie;
          const lv = skin.levels[l1 > 0 ? l1 : l2];
stood = l2 > 1 && !calm(lv, l1 > 0 ? k1 : k2, least, most, low, high, V[0] * 0.95, V[1] * 0.95, 240);
        }
      }
      if (whole && dye === undefined && m0 === 1 && m1 === 1 && m2 === 1 && m3 === 1 && (near <= 0 || (FA[g] <= 0 && FA[g1] <= 0 && FA[g2] <= 0 && FA[g3] <= 0 && !passing))) {
        // Nothing here but the tops (most of a ball): their light is one for so small a block, only their marks are each cell's own.
        const tt = (T[g] + T[g1] + T[g2] + T[g3]) / 4, own = 1 - tt, lr = (FR[g] + FR[g1] + FR[g2] + FR[g3]) / 4, lg = (FG[g] + FG[g1] + FG[g2] + FG[g3]) / 4, lb = (FB[g] + FB[g1] + FB[g2] + FB[g3]) / 4;
        // (Its light goes on evenly from corner to corner, and the ring's shadow is each cell's own.)
        const even = lg > 0.004 ? 1 / lg : 0, slopes = Math.abs(FG[g] - FG[g3]) + Math.abs(FG[g1] - FG[g2]) > lg * 0.03;
        const shaded = ring !== undefined && Math.max(Q[g], Q[g1], Q[g2], Q[g3]) > dark0 && Math.min(Q[g], Q[g1], Q[g2], Q[g3]) < dark1;
        const ar = hr * tt * lr, ag = hg * tt * lg, ab = hb * tt * lb, br = own * lr, bg = own * lg, bb = own * lb;
        for (let y = by; y <= yEnd; y += 1) {
          const ty = (y - by) * inv, uy = 1 - ty, row = (y & 3) << 2, line = y * w;
          let xx = X[g] * uy + X[g2] * ty, yy = Y[g] * uy + Y[g2] * ty;
          const xd = (X[g1] * uy + X[g3] * ty - xx) * inv, yd = (Y[g1] * uy + Y[g3] * ty - yy) * inv;
          let day = 1, dayd = 0, met = 0, metd = 0;
          if (slopes) { day = (FG[g] * uy + FG[g2] * ty) * even; dayd = ((FG[g1] * uy + FG[g3] * ty) * even - day) * inv; }
          if (shaded) { met = Q[g] * uy + Q[g2] * ty; metd = (Q[g1] * uy + Q[g3] * ty - met) * inv; }
          for (let x = bx; x <= xEnd; x += 1, xx += xd, yy += yd, day += dayd, met += metd) {
            const p = (x & 3) + row, bay = BAYER[p], second = share > BAYER1[p], s = second ? k2 : k1, cells = second ? cells2 : cells1, inWindow = second ? fine2 : fine1;
            const mx = xx * s + s * 0.5 + bay + 1048575.5, my = yy * s + s * 0.5 + BAYER2[p] + 1048575.5;
            let li = 1, o = 0;
            if (inWindow) { const q = stood && s >= 4 ? topsAt(second ? high2 : high1, mx, my, s, BAYER3[p]) : ((my | 0) & EDGE) * SIDE + ((mx | 0) & EDGE); o = q << 2; if (carve > 0) li = 1 + ((second ? lit2 : lit1)[q] * 0.0078125 - 1) * carve; }
            else o = ((my < 1048576 ? 0 : my >= 1048576 + mapH ? mapH - 1 : (my | 0) - 1048576) * mapW + ((mx | 0) & (mapW - 1))) << 2;
            const t = cells[o + 3], ice = t > 40 && white > 0.5 ? 138 + t * 0.44 : SHEET[cells[o]] + t * 0.35 + (cells[o + 2] - 128) * streets, n = ((cells[o + 1] >> (t > 40 ? pale : 4)) * 64 + (ice > 255 ? 63 : ice < 0 ? 0 : ice >> 2)) * 3;
            li *= day;
            if (shaded) li *= ringLets(met, ring, blur);
            const r = (ink[n] * br + ar) * li, gr = (ink[n + 1] * bg + ag) * li, b = (ink[n + 2] * bb + ab) * li;
            const light = r > gr ? (r > b ? r : b) : gr > b ? gr : b;
            if (light < 0.5) { pixels[line + x] = black; continue; }
            const top = light > 255 ? 255 : light, q = ((ROOT[(top * 4.0157) | 0] * TONES + bay) | 0) / TONES, k = (q > 1 ? 255 : q * q * 255) / light;
            const cr = r * k, cg = gr * k, cb = b * k;
            pixels[line + x] = 0xff000000 | ((cb > kb ? cb : kb) << 16) | ((cg > kg ? cg : kg) << 8) | (cr > kr ? cr : kr);
          }
        }
        continue;
      }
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
        let co = 0, cod = 0, up = 0, upd = 0, oc = 0, ocd = 0, ou = 0, oud = 0;
        if (passing) { oc = CO2[g] * uy + CO2[g2] * ty; ocd = (CO2[g1] * uy + CO2[g3] * ty - oc) * inv; ou = UP2[g] * uy + UP2[g2] * ty; oud = (UP2[g1] * uy + UP2[g3] * ty - ou) * inv; }
        if (near > 0) { co = CO[g] * uy + CO[g2] * ty; cod = (CO[g1] * uy + CO[g3] * ty - co) * inv; up = UP[g] * uy + UP[g2] * ty; upd = (UP[g1] * uy + UP[g3] * ty - up) * inv; }
        for (let x = bx; x <= xEnd; x += 1, aa += ad, ra += rd, ga += gd, ba += bd, xx += xd, yy += yd, tt += td, fr += frd, fg += fgd, fb += fbd, ma += md, met += metd, co += cod, up += upd, oc += ocd, ou += oud) {
          const p = (x & 3) + row, bay = BAYER[p];
          let hides = aa, r = ra, gr = ga, b = ba;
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
              if (ring !== undefined) met = (Q[g] * a0 + Q[g1] * a1 + Q[g2] * a2 + Q[g3] * a3) * k;
              fr = (FR[g] * a0 + FR[g1] * a1 + FR[g2] * a2 + FR[g3] * a3) * k; fg = (FG[g] * a0 + FG[g1] * a1 + FG[g2] * a2 + FG[g3] * a3) * k; fb = (FB[g] * a0 + FB[g1] * a1 + FB[g2] * a2 + FB[g3] * a3) * k;
            }
          }
          // The clouds round one stand before all that.
          let hit = -1, far = 0, shown = now;
          if (near > 0) {
            let c = Math.floor(co), u = Math.floor(up);
            if (passing && SCATTER[((y & 15) << 4) | (x & 15)] >= passed) { shown = was; c = Math.floor(oc); u = Math.floor(ou); }
            if (c >= shown.c0 && c <= shown.c1 && u >= shown.r0 && u < shown.r1) {
              hit = (c < 0 ? c + round : c >= round ? c - round : c) * tall + u;
              const n = shown.step[hit];
              if (n === NONE) hit = -1; else far = FAR[n];
            }
          }
          if (hit >= 0 && (stale === 0 || SCATTER[((x & 15) << 4) | (y & 15)] >= stale) && (far < sure || (far - sure) / edge < BAYER1[p])) {
            if (quick && !lightning) { pixels[y * w + x] = bay * 255 < shown.part[hit] ? shown.light[hit] : shown.low[hit]; continue; }
            const own = shown.ink[hit];
            r = own & 255; gr = (own >>> 8) & 255; b = (own >>> 16) & 255; hides = 1;
            if (lightning) { const tx = (x - bx) * inv, f = (HS[g] * (1 - tx) + HS[g1] * tx) * uy + (HS[g2] * (1 - tx) + HS[g3] * tx) * ty; r += 190 * f; gr += 205 * f; b += 255 * f; }
          } else if (hides < 0.97 && bay >= hides) continue;
          else if (ma > 0) {
            // (Between two levels, and between two squares, the pattern decides: nothing is ever smeared.)
            const second = share > BAYER1[p], s = second ? k2 : k1, cells = second ? cells2 : cells1, inWindow = second ? fine2 : fine1;
            const mx = xx * s + s * 0.5 + bay - 0.5 + 1048576, my = yy * s + s * 0.5 + BAYER2[p] - 0.5 + 1048576;
            let li = ma, o = 0;
            if (inWindow) { const q = stood && s >= 4 ? topsAt(second ? high2 : high1, mx, my, s, BAYER3[p]) : ((my | 0) & EDGE) * SIDE + ((mx | 0) & EDGE); o = q << 2; if (carve > 0) li *= 1 + ((second ? lit2 : lit1)[q] * 0.0078125 - 1) * carve; }
            else o = ((my < 1048576 ? 0 : my >= 1048576 + mapH ? mapH - 1 : (my | 0) - 1048576) * mapW + ((mx | 0) & (mapW - 1))) << 2;
            const t = cells[o + 3], ice = t > 40 && white > 0.5 ? 138 + t * 0.44 : SHEET[cells[o]] + t * 0.35 + (cells[o + 2] - 128) * streets, n = ((cells[o + 1] >> (t > 40 ? pale : 4)) * 64 + (ice > 255 ? 63 : ice < 0 ? 0 : ice >> 2)) * 3;
            if (met > dark0 && met < dark1 && ring !== undefined) li *= ringLets(met, ring, blur);
            r += (ink[n] + (hr - ink[n]) * tt) * fr * li;
            gr += (ink[n + 1] + (hg - ink[n + 1]) * tt) * fg * li;
            b += (ink[n + 2] + (hb - ink[n + 2]) * tt) * fb * li;
          }
          const at = y * w + x;
          // (Thin air: some cells of it, the rest what is behind.)
          if (hides < 0.97) { const k = 1 / hides; r *= k; gr *= k; b *= k; }
          let light = r > gr ? (r > b ? r : b) : gr > b ? gr : b;
          if (light < 0.5) { pixels[at] = black; continue; }
          if (dye !== undefined) {
            const s = Math.min(0.999, (0.3 * r + 0.55 * gr + 0.15 * b) / 255) * (dye.length - 1) + bay * 0.999;
            const c = dye[Math.min(dye.length - 1, s | 0)];
            pixels[at] = pixel(c[0], c[1], c[2]);
            continue;
          }
          if (light > 255) { const k = 255 / light; r *= k; gr *= k; b *= k; light = 255; }
          // The light in steps, evener to the eye by its root; the colour as it is.
          const q = ((ROOT[(light * 4.0157) | 0] * TONES + bay) | 0) / TONES, k = (q > 1 ? 255 : q * q * 255) / light;
          r *= k; gr *= k; b *= k;
          pixels[at] = 0xff000000 | ((b > kb ? b : kb) << 16) | ((gr > kg ? gr : kg) << 8) | (r > kr ? r : kr);
        }
      }
    }
  }
}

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
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      // (Behind the ball, or off it: known by its disc, but for its very edge.)
      if ((x + 0.5 - v.cx) ** 2 + (y + 0.5 - v.cy) ** 2 < r2 !== front) continue;
      const dx = at0[0] + across[0] * (x + 0.5) + down[0] * (y + 0.5), dy = at0[1] + across[1] * (x + 0.5) + down[1] * (y + 0.5), dz = at0[2] + across[2] * (x + 0.5) + down[2] * (y + 0.5);
      const t = -eye[1] / dy;
      if (!(t > 0)) continue;
      const px = eye[0] + dx * t, pz = eye[2] + dz * t, reach = Math.sqrt(px * px + pz * pz);
      if (reach <= ring[0] || reach >= ring[1]) continue;
      const b = eye[0] * dx + eye[1] * dy + eye[2] * dz;
      const dd = dx * dx + dy * dy + dz * dz, meets = b < 0 && away * away - (b * b) / dd < 1;
      // (Before the world only what is nearer than it; behind it only what it doesn't hide.)
      if (meets !== front || (front && t > -b / dd)) continue;
      const toward = px * sun[0] + pz * sun[2];
      // The world's own shadow on it: as soft at its edge as the sun is wide, the farther behind the softer.
      let lit = 1;
      if (toward < 0) {
        const off = Math.sqrt(Math.max(0, reach * reach - toward * toward)) - 1, soft = -toward * wideSun;
        if (off <= -soft) continue;
        if (off < soft) lit = 0.5 + (0.5 * off) / soft;
        if (lit < 0.3 && lit < drawn(x, y, 4) * 0.3) continue;
      }
      const n = (((reach - ring[0]) / (ring[1] - ring[0])) * RINGLETS) | 0;
      const n0 = Math.max(0, Math.floor(n - wide / 2)), n1 = Math.min(RINGLETS, Math.ceil(n + wide / 2)), thick = wide <= 1 ? ringlet[n] : (ringSum[n1] - ringSum[n0]) / (n1 - n0), bay = BAYER[(x & 3) + ((y & 3) << 2)];
      if (bay >= thick * (0.25 + 0.75 * lit) * 1.46) continue;
      const turn = Math.atan2(px, pz) + (0.012 * v.clock) / (reach * Math.sqrt(reach));
      const clump = 0.5 + (drawn(Math.floor((turn / TAU) * 900), n, 9) - 0.5) * clumped;
      if (bay >= thick * (0.25 + 0.75 * lit) * (0.55 + 0.9 * clump) || drawn(x, y, 3) >= part) continue;
      pixels[y * w + x] = tones[(clump > 0.8 ? 4 : clump > 0.35 ? 3 : 2) - (lit > 0.8 ? 0 : lit > 0.45 ? 1 : 2)];
    }
  }
}
