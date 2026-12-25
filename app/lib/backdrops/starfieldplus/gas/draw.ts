/**
 * INTO A GAS WORLD: the one drawer, from the ball seen whole to the dark. Every cell looks along its own line into one air (`skin.ts`): far off the line meets the tops of the clouds and
 * takes their colour; near, the same tops have height, and the line goes on between them through three decks, each with clear air under it, dimmer and warmer the deeper. What
 * reaches the eye is worked out at a net of points; the clouds' own fine marks are put in at every cell where they can still be told.
 */
import { pixel } from '../../engine';
import type { GasLook } from './looks';
import { LEVELS, WINDOW, type Skin, ready, tend } from './skin';
import { DECK, DEEP } from './way';

export type GasView = {
  /** The disc's middle and radius on the screen, as the page has them; the camera's height over the clouds in radii, and its focal length in cells. */
  cx: number; cy: number; r: number; height: number; focal: number;
  /** Toward its sun, and the world's own frame, both in the frame facing it: x right, y down, z away. */
  lx: number; ly: number; lz: number; frame: ArrayLike<number>;
  /** The sun's own colour (0 to 1 each), the page's black, the sky's clock. */
  sun: readonly [number, number, number]; black: number; clock: number;
  /** A second sun, as strong as `lit` of the first. */
  two?: { x: number; y: number; z: number; lit: number; sun: readonly [number, number, number] };
  /** Where it has a ring: its inner and outer edge in radii (its shadow falls on the clouds). */
  ring?: readonly [number, number];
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

/** How high a square's cloud stands, for its first number (in radii over the middle top). */
const HIGH = new Float32Array(256), UNDER = new Float32Array(256), THICK = new Float32Array(256);
for (let n = 0; n < 256; n += 1) {
  const v = n / 255;
  HIGH[n] = (DECK.first[0] + (v - 0.5) * DECK.first[1]) * DEEP;
  UNDER[n] = (DECK.second[0] + (v - 0.5) * DECK.second[1]) * DEEP;
  // (Under a fifth there is no cloud there at all: a gap.)
  THICK[n] = Math.max(0, v - 0.13) * 0.46 * DEEP;
}
const TOWER = DECK.tower * DEEP, TOPS = HIGH[255] + TOWER * 0.5;

/** One over e to the `x`, from a table. */
const LESS = new Float32Array(2050);
for (let n = 0; n < 2050; n += 1) LESS[n] = Math.exp(-n / 256);
const less = (x: number): number => (x <= 0 ? 1 : x >= 8 ? 0 : LESS[(x * 256) | 0]);

/** How far aside a cloud's heads stand, by height (in the map's squares). */
const BULGE = new Float32Array(256);
for (let n = 0; n < 256; n += 1) BULGE[n] = 0.07 * Math.abs(Math.sin((n / 256) * Math.PI * 7)) + 0.05 * Math.sin((n / 256) * TAU * 3);

/** Colour by height and dust, 64 x 16, worked out once a look. */
type Inks = { look: GasLook; at: Float32Array };
let inks: Inks | null = null;
function inksOf(look: GasLook): Float32Array {
  if (inks !== null && inks.look.kind === look.kind) return inks.at;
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
  inks = { look, at };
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
/** Which way on the map the sun stands from under the camera: two squares' step. */
const SUNWARD = [0, 0];
let R = new Float32Array(0), G = new Float32Array(0), B = new Float32Array(0), A = new Float32Array(0), X = new Float32Array(0), Y = new Float32Array(0), L = new Float32Array(0), M = new Float32Array(0), T = new Float32Array(0), E = new Float32Array(0);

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
  const step = Math.max(1, Math.min(NET, Math.floor(v.r / 10)));
  const cols = Math.floor((x1 - x0) / step) + 2, lines = Math.floor((y1 - y0) / step) + 2;
  if (R.length < cols * lines) {
    [R, G, B, A, X] = [0, 0, 0, 0, 0].map(() => new Float32Array(cols * lines));
    [Y, L, M, T, E] = [0, 0, 0, 0, 0].map(() => new Float32Array(cols * lines));
    [HX, HY, HZ, HS] = [0, 0, 0, 0].map(() => new Float32Array(cols * lines));
    SKIP = new Uint8Array(cols * lines);
    HELD.of = null;
  }
  // Under the camera.
  const perRad = air.w / TAU;
  const lat0 = Math.asin(eye[1] / away), lon0 = Math.atan2(eye[0], eye[2]);
  const camX = lon0 * perRad, camY = (Math.PI / 2 - lat0) * perRad;
  const texel = TAU / air.w;
  const clear = Math.max(height - HIGH[128], DEEP * 0.12);
  const want = Math.min(LEVELS, Math.max(0, Math.log2((texel * focal) / Math.max(1e-9, clear * 1.5))));
  DONE.rows = tend(skin, camX, camY, want, rows);
  const have = ready(skin, want);
  // (A level that has just come is gone over to in a few pictures.)
  skin.fine = v.still === true || skin.fine > have ? have : Math.min(have, skin.fine + 0.12);
  const finest = Math.min(skin.fine, want);
  DONE.fine = finest;
  // How much the clouds' height is to be seen: nothing while they are thinner than a fraction of a cell.
  // (Told line by line, below: a cloud `FAR_OFF` away is a few cells high.)
  const FAR_OFF = (DEEP * 0.36 * focal) / 9, over = ease((height / DEEP - 0.1) / 0.5);
  const relief = height < FAR_OFF ? 1 : 0;
  const inAir = depthNow(height);
  // The camera's own east, north and up, for the short sums near by.
  const cosLat = Math.max(0.05, Math.cos(lat0)), tanLat = Math.tan(lat0);
  const ux = eye[0] / away, uy = eye[1] / away, uz = eye[2] / away;
  const el = Math.hypot(ux, uz) || 1;
  const eX = uz / el, eZ = -ux / el;
  const nX = uy * eZ, nY = uz * eX - ux * eZ, nZ = -uy * eX;
  const sunUp = ux * sun[0] + uy * sun[1] + uz * sun[2], sunE = eX * sun[0] + eZ * sun[2], sunN = nX * sun[0] + nY * sun[1] + nZ * sun[2];
  const [sr, sg, sb] = v.sun;
  { const q = 2.2 / Math.max(0.3, Math.hypot(sunE / cosLat, sunN)); SUNWARD[0] = (sunE / cosLat) * q; SUNWARD[1] = -sunN * q; }
  const two = v.two;
  const top = 1 + TOPS;
  // (One is always in a gap: the clouds stand off a little way round the eye.)
  const open = DEEP * 0.75;
  // (From over the tops the second deck is what one sees in the gaps from afar; from under them its own colour.)
  const inside2 = ease(0.4 - height / (DEEP * 1.2));
  const fogFar = 0.09 + height * 2.2;
  // The march is shared out: while pictures follow one another a third of the net's points are looked along in each, the rest stand from the last.
  const shared = v.still !== true && relief > 0 && HELD.of === skin && HELD.cols === cols && HELD.lines === lines && HELD.x === x0 && HELD.y === y0 && HELD.relief > 0;
  // (Under the tops every line has farther to go: a fifth of them a picture.)
  const share = inAir > 0.5 ? 5 : SHARE;
  HELD.turn = (HELD.turn + 1) % 60;
  // (And while the view moves by more than a cell a picture, points looked along at different moments would stand beside each other like a comb: then every second one each way is
  // looked along, all at once, and what lies between two is between them.)
  let moved = 0;
  for (let n = 0; n < 3; n += 1) moved = Math.max(moved, Math.abs(at0[n] + across[n] * w * 0.5 + down[n] * h * 0.6 - HELD.way[n]) * focal, (Math.abs(eye[n] - HELD.eye[n]) / Math.max(clear, DEEP * 0.4)) * focal * 0.5);
  for (let n = 0; n < 3; n += 1) { HELD.way[n] = at0[n] + across[n] * w * 0.5 + down[n] * h * 0.6; HELD.eye[n] = eye[n]; }
  const swift = shared && moved > 0.9;
  const rough = finest < want - 0.8;
  Object.assign(HELD, { of: skin, cols, lines, x: x0, y: y0, relief });
  flashes(v.clock, camX, camY, height, air.w, air.h);
  let looks = 0, nodes = 0;
  for (let j = 0; j < lines; j += 1) {
    for (let i = 0; i < cols; i += 1) {
      const g = j * cols + i;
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
      const farTop = ball > 0 && over > 0 ? -b - Math.sqrt(ball) : -1;
      const flatly = farTop > 0 ? ease((farTop / FAR_OFF - 0.35) / 0.4) * over : 0;
      // Whether this line must be followed in among the clouds at all: not one that only sees the sky, or grazes the tops far off.
      const rim2 = top * top - near2, enters = rim2 > 0 && (away <= top || (b < 0 && -b - Math.sqrt(rim2) < FAR_OFF * 0.8));
      if (flatly < 1 && enters && (swift ? ((i | j) & 1) !== 0 && i < cols - 1 && j < lines - 1 : shared && (i + j * 2 + HELD.turn) % share !== 0)) {
        SKIP[g] = 1;
        if (flatly <= 0) continue;
      } else SKIP[g] = 0;
      if (SKIP[g] === 0) M[g] = 0;
      const [wasR, wasG, wasB, wasA, wasM] = SKIP[g] === 1 ? [R[g], G[g], B[g], A[g], M[g]] : NONE;
      L[g] = 0; T[g] = 0;
      let left = 1;
      if (SKIP[g] === 0) HZ[g] = 2;
      if (SKIP[g] === 0 && relief > 0 && (flatly < 1 || height < TOPS)) {
        // Between the clouds: along the line from where it comes to the highest tops (or from the eye), as far as anything is seen.
        const shell = top * top - near2;
        let from = 0, to = -1;
        if (shell > 0) {
          const s = Math.sqrt(shell);
          if (away > top) { if (b < 0) { from = -b - s; to = -b + s; } }
          else to = -b + s;
        }
        if (flatly >= 1) to = Math.min(to, FAR_OFF * 0.8);
        // (A line that only grazes the tops far off finds the sky there: what stands up is less than a cell.)
        if (to > from && from < FAR_OFF * 0.8) {
          const de = dx * eX + dz * eZ, dn = dx * nX + dy * nY + dz * nZ, du = b / away;
          const flat = de * de + dn * dn;
          let s = from + 1e-6, clearAir = 1, hit = 0;
          let last = 0;
          let l = Math.floor(finest), until = l > 0 ? (texel * focal) / (2.4 * (1 << l)) : Infinity;
          const least = Math.max(DEEP * 0.05, clear * 0.03);
          for (let n = 0; n < 40 && s < to && clearAir > 0.05; n += 1) {
            // (Lon and lat by the first two terms: over so short a way that is right to a hundredth.)
            const e = de * s, nn = dn * s;
            const z = height + du * s + (flat * s * s) / (2 * away);
            // (A cloud isn't a wall: it bulges, one head over another.)
            const bulge = BULGE[((z / DEEP) * 160 + 1024) & 255];
            const mx = camX + ((e + tanLat * e * nn) / cosLat) * perRad + bulge, my = camY - (nn - 0.5 * tanLat * e * e) * perRad + bulge * 0.7;
            const width = (s / focal) * 1.5;
            while (s > until) { l -= 1; until = l > 0 ? until * 2 : Infinity; }
            const o = cellAt(skin, l, mx, my);
            const cells = skin.levels[lastLevel].cells;
            let ice = cells[o], dust = cells[o + 1], low = cells[o + 2], tower = cells[o + 3];
            if (rough && lastLevel <= finest) {
              // (Its fine level isn't here yet: read between the squares, or they would show.)
              const k = 1 << lastLevel, half = 0.5 / k, qx = (mx + 0.5) * k - 0.5, qy = (my + 0.5) * k - 0.5, tx = qx - Math.floor(qx), ty = qy - Math.floor(qy), at = lastLevel;
              const a = cellAt(skin, at, mx - half, my - half), b2 = cellAt(skin, at, mx + half, my - half), c2 = cellAt(skin, at, mx - half, my + half), d2 = cellAt(skin, at, mx + half, my + half);
              if (lastLevel === at) {
                const wa = (1 - tx) * (1 - ty), wb = tx * (1 - ty), wc = (1 - tx) * ty, wd = tx * ty;
                ice = (cells[a] * wa + cells[b2] * wb + cells[c2] * wc + cells[d2] * wd) | 0; dust = (cells[a + 1] * wa + cells[b2 + 1] * wb + cells[c2 + 1] * wc + cells[d2 + 1] * wd) | 0;
                low = (cells[a + 2] * wa + cells[b2 + 2] * wb + cells[c2 + 2] * wc + cells[d2 + 2] * wd) | 0; tower = (cells[a + 3] * wa + cells[b2 + 3] * wb + cells[c2 + 3] * wc + cells[d2 + 3] * wd) | 0;
              }
              lastLevel = at;
            }
            const high = HIGH[ice] + (tower / 255) * TOWER * 0.5;
            const foot = high - THICK[ice] * (1 + tower / 90) - (tower > 40 ? (tower - 40) * DEEP * 0.016 : 0);
            const under = UNDER[low];
            looks += 1;
            // How far this step goes: a share of the way there, or of the air left before the next cloud.
            let dt = Math.max(least, s * 0.036);
            const gap = z > high ? z - high : z < foot && z > under ? Math.min(foot - z, z - under) : 0;
            if (gap > 0) dt = Math.max(dt, Math.min(gap * 0.9, s * 0.4 + DEEP * 0.12));
            let thick = 0, deck = 0;
            const soft = DEEP * 0.035 + width * 3;
            if (z < high + soft && z > foot) { thick = clamp01((high + soft - z) / (2 * soft)) * clamp01((z - foot) / soft + 0.2); deck = 1; }
            else if (z < under + soft && z > under - DEEP * 0.11) { thick = clamp01((under + soft - z) / (2 * soft)); deck = 2; }
            else if (z < DECK.third[0] * DEEP + (low - 128) * DEEP * 0.0012) { thick = 1; deck = 3; }
            // The air itself, thicker the deeper.
            if (thick > 0 && s < open) thick *= ease((s / open - 0.25) / 0.75);
            const dep = Math.max(0, -z / DEEP);
            const air1 = 1 - less((dt / DEEP) * (0.012 + 0.09 * dep + 1.3 * dep * dep * dep));
            if (thick * clearAir > 0.02 || air1 > 0.004) {
              // Its light: the sun's, less by what lies over it and by each colour's own reach; and a little from all round.
              const over = deck === 1 ? Math.max(0, high - z) / DEEP : 0;
              const own = clamp01((sunUp + 0.08) / 0.4);
              let shade = 1;
              if (deck === 1) {
                // (Toward the sun, a little way on: what stands higher there throws its shadow here.)
                const push = DEEP * 0.22;
                const o2 = cellAt(skin, l, mx + ((sunE * push) / cosLat) * perRad, my - sunN * push * perRad);
                const c2 = skin.levels[lastLevel].cells;
                const rise = (HIGH[c2[o2]] + (c2[o2 + 3] / 255) * TOWER * 0.5 - z) / (push * (0.35 + Math.max(0, sunUp)));
                shade = 1 - 0.55 * clamp01(rise + 0.05) + 0.2 * clamp01(-rise);
              } else if (deck > 1 || z < under) shade = 0.42 + 0.58 * clamp01(1 - (ice - 60) / 110);
              const lit = own * 0.74 * shade * (0.3 + 0.7 * less(over * 3.2));
              const amb = own * 0.3;
              const dr = less((dep / look.reach[0]) ** 2), dg = less((dep / look.reach[1]) ** 2), db = less((dep / look.reach[2]) ** 2);
              let cr: number, cg: number, cb: number;
              if (deck === 1) {
                const k = ((dust >> 4) * 64 + Math.min(63, (ice + tower * 0.6) >> 2)) * 3;
                const deeper = clamp01(over * 1.6);
                cr = ink[k] + (look.second[0] - ink[k]) * deeper; cg = ink[k + 1] + (look.second[1] - ink[k + 1]) * deeper; cb = ink[k + 2] + (look.second[2] - ink[k + 2]) * deeper;
              } else {
                // (The second deck is as brown as the belt over it is dusty; else blue grey, as one looks into clear air.)
                const f = 0.72 + (low / 255) * 0.56, k = ((dust >> 4) * 64 + 8) * 3, own2 = deck === 3 ? 1 : inside2;
                const c = deck === 3 ? look.third : look.second;
                cr = (ink[k] + (c[0] - ink[k]) * own2) * f; cg = (ink[k + 1] + (c[1] - ink[k + 1]) * own2) * f; cb = (ink[k + 2] + (c[2] - ink[k + 2]) * own2) * f;
              }
              const cloud = thick > 0 ? 1 - less((dt / DEEP) * thick * (deck === 3 ? 60 : 34)) : 0;
              const a = cloud + (1 - cloud) * air1;
              const part = a > 0 ? cloud / a : 0;
              const ember = look.ember * dep * dep * (deck >= 2 ? 0.6 + 0.8 * clamp01(1 - low / 160) : 0.8);
              const li = lit + amb;
              if (clearAir > 0.55) { HX[g] = mx; HY[g] = my; HZ[g] = z; }
              const f = clearAir * a;
              red += f * (((cr * part + look.haze[0] * (1 - part)) * li * sr) * dr + look.glow[0] * ember);
              green += f * (((cg * part + look.haze[1] * (1 - part)) * li * sg) * dg + look.glow[1] * ember);
              blue += f * (((cb * part + look.haze[2] * (1 - part)) * li * sb) * db + look.glow[2] * ember);
              if (cloud * clearAir > hit) { hit = cloud * clearAir; last = s; }
              clearAir *= 1 - a;
              if (cloud > 0.2) dt = Math.min(dt, least * 1.5);
            }
            s += dt;
          }
          // (Come to the end of the steps and not to the end of the clouds: the haze takes the rest.)
          if (s < to && clearAir > 0.03 && flatly < 1) { const own = clamp01((sunUp + 0.12) / 0.4) * 0.62 * clearAir * less(Math.max(0, -height / DEEP) ** 2 * 3); red += look.haze[0] * own * sr; green += look.haze[1] * own * sg; blue += look.haze[2] * own * sb; clearAir = 0; if (last === 0) last = s; }
          hidden = 1 - clearAir;
          left = clearAir;
          // Aerial: what is far off is seen through the haze over it.
          if (hidden > 0) {
            const f = (1 - Math.exp(-(last * last) / (fogFar * fogFar))) * 0.45 * (1 - inAir);
            const own = clamp01((sunUp + 0.12) / 0.4);
            red += (look.haze[0] * own * sr * 0.92 * hidden - red) * f; green += (look.haze[1] * own * sg * 0.92 * hidden - green) * f; blue += (look.haze[2] * own * sb * 0.92 * hidden - blue) * f;
          }
        }
      }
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
        if (v.ring !== undefined && li > 0) li *= ringShade(px, py, pz, v.ring);
        if (v.moons !== undefined) for (const moon of v.moons) li *= moonShade(px, py, pz, moon);
        fr = li * sr; fg = li * sg; fb = li * sb;
        if (li < 0.25) for (let n = 0; n < SPARKS.length; n += 1) { const p = SPARKS[n]; if (p.light > 0) { let ex = X[g] - p.far; ex -= Math.round(ex / air.w) * air.w; const ey = Y[g] - p.farY, s = p.light * less((ex * ex + ey * ey) / 26) * (1 - li * 4) * 1.6; fr += s * 0.8; fg += s * 0.86; fb += s; } }
        if (two !== undefined) { const l2 = clamp01(px * sun2[0] + py * sun2[1] + pz * sun2[2] + 0.1) ** 0.62 * two.lit; fr += l2 * two.sun[0]; fg += l2 * two.sun[1]; fb += l2 * two.sun[2]; }
        T[g] = Math.max(rim * 0.5, (1 - less((farTop * farTop) / (fogFar * fogFar))) * 0.45);
        if (flatly >= 1) M[g] = left;
        else {
          // On the way in: what the march found, and the tops, are the same clouds; one gives way to the other.
          const k = 1 - flatly;
          red *= k; green *= k; blue *= k;
          M[g] = flatly;
          hidden = hidden * k + flatly;
        }
        if (flatly >= 1) hidden = 1;
        // (Kept apart from what is already light: the cell multiplies its own mark by it.)
        X2(g, fr, fg, fb);
      }
      // The haze over the horizon, thinner the higher the line goes by.
      const low1 = b < 0 ? Math.sqrt(Math.max(0, near2)) - 1 : away - 1;
      if (ball <= 0 || inAir > 0) {
        const sky = skyOf(low1, b, height, hazeHigh, sunUp, dx * sun[0] + dy * sun[1] + dz * sun[2], inAir, look, v.sun);
        const f = 1 - hidden;
        red += skyC[0] * f * sky; green += skyC[1] * f * sky; blue += skyC[2] * f * sky;
        hidden = hidden + (1 - hidden) * sky;
      }
      if (SKIP[g] === 1) { R[g] = wasR; G[g] = wasG; B[g] = wasB; A[g] = wasA; M[g] = wasM; } else { R[g] = red; G[g] = green; B[g] = blue; A[g] = hidden; }
    }
  }
  DONE.nodes = nodes; DONE.looks = looks;
  if (swift) {
    for (let j = 0; j < lines; j += 1) for (let i = 0; i < cols; i += 1) {
      const g = j * cols + i;
      if (SKIP[g] === 0) continue;
      const l = (i & 1) === 1 ? 1 : 0, u = (j & 1) === 1 ? cols : 0, a = g - l - u, b = g + l - u, c = g - l + u, d = g + l + u;
      for (const N of [R, G, B, A, M, HX, HY]) N[g] = (N[a] + N[b] + N[c] + N[d]) / 4;
      HZ[g] = Math.max(HZ[a], HZ[d]) > 1 ? 2 : (HZ[a] + HZ[b] + HZ[c] + HZ[d]) / 4;
    }
  }
  const struck = relief > 0 && lightUp(cols * lines, 1);
  paint(pixels, w, v, look, skin, ink, x0, x1, y0, y1, cols, step, finest);
  if (struck) lightUp(cols * lines, -1);
}
/** Where along each line the cloud is that one sees, on the map and in height. */
const NONE = [0, 0, 0, 0, 0] as const;
/** The points not looked along in this picture. */
let SKIP = new Uint8Array(0);
let HX = new Float32Array(0), HY = new Float32Array(0), HZ = new Float32Array(0), HS = new Float32Array(0);
/** Lightning: the cloud round it lights up from inside. Laid on every point of the net for this one picture (`way` 1), and taken off again (-1), whoever looked along it last. */
function lightUp(many: number, way: 1 | -1): boolean {
  if (SPARKS.every((p) => p.light <= 0)) return false;
  for (let g = 0; g < many; g += 1) {
    if (way === 1) {
      let s = 0;
      if (A[g] > 0.05 && HZ[g] < 1) for (let n = 0; n < SPARKS.length; n += 1) { const p = SPARKS[n]; if (p.light > 0) { const ex = HX[g] - p.x, ey = HY[g] - p.y; s += p.light * less((ex * ex + ey * ey) / p.wide + ((HZ[g] - p.z) / DEEP) ** 2 * 6); } }
      HS[g] = s * (1 - Math.min(1, M[g]));
    }
    R[g] += 190 * HS[g] * way; G[g] += 205 * HS[g] * way; B[g] += 255 * HS[g] * way;
  }
  return true;
}
let FR = new Float32Array(0), FG = new Float32Array(0), FB = new Float32Array(0);
function X2(g: number, r: number, gg: number, b: number): void {
  if (FR.length < R.length) [FR, FG, FB] = [new Float32Array(R.length), new Float32Array(R.length), new Float32Array(R.length)];
  FR[g] = r; FG[g] = gg; FB[g] = b;
}
/** The lightning there is now: each place strikes for a moment, then another. `far`: seen from above, by night. */
const SPARKS = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, far: 0, farY: 0, wide: 1, light: 0 }));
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
/** Whose net stands from the last picture. */
const HELD = { of: null as Skin | null, cols: 0, lines: 0, x: 0, y: 0, relief: 0, turn: 0, way: new Float64Array(3), eye: new Float64Array(3) };
export const SHARE = 3;
const depthNow = (height: number): number => clamp01((HIGH[200] - height) / (DEEP * 0.3));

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
function ringShade(x: number, y: number, z: number, ring: readonly [number, number]): number {
  if (sun[1] * y > 0 || Math.abs(sun[1]) < 1e-4) return 1;
  const t = -y / sun[1], qx = x + sun[0] * t, qz = z + sun[2] * t, d = Math.sqrt(qx * qx + qz * qz);
  return d < ring[0] || d > ring[1] ? 1 : 1 - 0.55 * Math.min(1, (d - ring[0]) * 8, (ring[1] - d) * 8);
}
function moonShade(x: number, y: number, z: number, moon: { x: number; y: number; z: number; r: number }): number {
  const ax = moon.x - x, ay = moon.y - y, az = moon.z - z, t = ax * sun[0] + ay * sun[1] + az * sun[2];
  if (t <= 0) return 1;
  const d = Math.sqrt(Math.max(0, ax * ax + ay * ay + az * az - t * t));
  return 1 - 0.85 * clamp01((moon.r * 1.15 - d) / (moon.r * 0.3));
}

/** Which level the last look came from (a place outside a fine window is read from a coarser one). */
let lastLevel = 0;
function cellAt(skin: Skin, l: number, x: number, y: number): number {
  for (let n = l < 0 ? 0 : l; n > 0; n -= 1) {
    const level = skin.levels[n];
    if (level === undefined) continue;
    const xi = Math.floor((x + 0.5) * (1 << n)), yi = Math.floor((y + 0.5) * (1 << n));
    if (xi - level.x >= 0 && xi - level.x < WINDOW && yi - level.y >= 0 && yi - level.y < WINDOW) { lastLevel = n; return ((yi & (WINDOW - 1)) * WINDOW + (xi & (WINDOW - 1))) << 2; }
  }
  lastLevel = 0;
  const { w, h } = skin.air;
  const xi = Math.floor(x + 0.5) & (w - 1);
  let yi = Math.floor(y + 0.5);
  yi = yi < 0 ? 0 : yi >= h ? h - 1 : yi;
  return (yi * w + xi) << 2;
}

/** How many steps of light an ink has (each cell takes the one under or over its own, by the pattern). */
export const TONES = 13;
/** The three other turnings of the pattern: which level, and how far aside a cell looks. */
const BAYER1 = BAYER.map((_, n) => BAYER[((n + 1) & 3) + (((n >> 2) + 2) & 3) * 4]), BAYER2 = BAYER.map((_, n) => BAYER[((n >> 2) & 3) + (((n & 3) + 1) & 3) * 4]);
const ROOT = new Float32Array(1026);
for (let n = 0; n < 1026; n += 1) ROOT[n] = Math.sqrt(n / 1024);
function paint(pixels: Uint32Array, w: number, v: GasView, look: GasLook, skin: Skin, ink: Float32Array, x0: number, x1: number, y0: number, y1: number, cols: number, step: number, finest: number): void {
  const { black, dye } = v;
  const kr = black & 255, kg = (black >>> 8) & 255, kb = (black >>> 16) & 255;
  const inv = 1 / step;
  const [hr, hg, hb] = look.haze;
  const { w: mapW, h: mapH } = skin.air;
  // (How hard the clouds' own height throws light and shade: more the nearer, till the march takes over.)
  const carve = ease((0.55 - v.height) / 0.5) * 0.006;
  for (let by = y0, j = 0; by <= y1; by += step, j += 1) {
    const yEnd = Math.min(y1, by + step - 1);
    for (let bx = x0, i = 0; bx <= x1; bx += step, i += 1) {
      const g = j * cols + i, g1 = g + 1, g2 = g + cols, g3 = g2 + 1;
      if (A[g] + A[g1] + A[g2] + A[g3] < 0.03) continue;
      const xEnd = Math.min(x1, bx + step - 1);
      const m0 = M[g], m1 = M[g1], m2 = M[g2], m3 = M[g3], any = m0 + m1 + m2 + m3 > 0.004, whole = m0 > 0 && m1 > 0 && m2 > 0 && m3 > 0;
      // Which two levels this block is read from, each with room for all of it; else a coarser one.
      let cells1 = skin.levels[0].cells, cells2 = cells1, k1 = 1, k2 = 1, fine1 = false, fine2 = false, share = 0, ox = 0, oy = 0;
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
        [k1, k2, fine1, fine2, cells1, cells2] = [1 << l1, 1 << l2, l1 > 0, l2 > 0, skin.levels[l1].cells, skin.levels[l2].cells];
        // (A step toward the sun on the map: two squares of the level.)
        [ox, oy] = [SUNWARD[0], SUNWARD[1]];
      }
      for (let y = by; y <= yEnd; y += 1) {
        const ty = (y - by) * inv, uy = 1 - ty;
        // Along the row everything goes in even steps.
        let aa = A[g] * uy + A[g2] * ty, ra = R[g] * uy + R[g2] * ty, ga = G[g] * uy + G[g2] * ty, ba = B[g] * uy + B[g2] * ty;
        const ad = (A[g1] * uy + A[g3] * ty - aa) * inv, rd = (R[g1] * uy + R[g3] * ty - ra) * inv, gd = (G[g1] * uy + G[g3] * ty - ga) * inv, bd = (B[g1] * uy + B[g3] * ty - ba) * inv;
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
        for (let x = bx; x <= xEnd; x += 1, aa += ad, ra += rd, ga += gd, ba += bd, xx += xd, yy += yd, tt += td, fr += frd, fg += fgd, fb += fbd, ma += md) {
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
              fr = (FR[g] * a0 + FR[g1] * a1 + FR[g2] * a2 + FR[g3] * a3) * k; fg = (FG[g] * a0 + FG[g1] * a1 + FG[g2] * a2 + FG[g3] * a3) * k; fb = (FB[g] * a0 + FB[g1] * a1 + FB[g2] * a2 + FB[g3] * a3) * k;
            }
          }
          if (hides < 0.97 && bay >= hides) continue;
          if (ma > 0) {
            // (Between two levels, and between two squares, the pattern decides: nothing is ever smeared.)
            const second = share > BAYER1[p], s = second ? k2 : k1, cells = second ? cells2 : cells1, inWindow = second ? fine2 : fine1;
            const mx = xx * s + s * 0.5 + bay - 0.5 + 1048576, my = yy * s + s * 0.5 + BAYER2[p] - 0.5 + 1048576;
            const cx = mx | 0, cy = my | 0;
            const o = inWindow ? ((cy & (WINDOW - 1)) * WINDOW + (cx & (WINDOW - 1))) << 2 : ((cy < 1048576 ? 0 : cy >= 1048576 + mapH ? mapH - 1 : cy - 1048576) * mapW + (cx & (mapW - 1))) << 2;
            const ice = cells[o] + cells[o + 3] * 0.35;
            const n = ((cells[o + 1] >> 4) * 64 + (ice > 255 ? 63 : ice >> 2)) * 3;
            let li = ma;
            if (carve > 0) {
              const nx = (mx + ox) | 0, ny = (my + oy) | 0;
              const q = inWindow ? ((ny & (WINDOW - 1)) * WINDOW + (nx & (WINDOW - 1))) << 2 : ((ny < 1048576 ? 0 : ny >= 1048576 + mapH ? mapH - 1 : ny - 1048576) * mapW + (nx & (mapW - 1))) << 2;
              const rise = (ice - cells[q] - cells[q + 3] * 0.35) * carve;
              li *= rise < -0.3 ? 0.7 : rise > 0.22 ? 1.22 : 1 + rise;
            }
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
/**
 * Its ring from low down: a band of small bodies across the sky, dark where the world's own shadow falls. Laid before the world is drawn, so the air's haze and the clouds stand before
 * it. `part` of them are shown (nearer than its inner edge one is always under it, never beyond). The rest, from farther out, is `draw-behind.ts`'s own ring.
 */
export function drawGasRing(pixels: Uint32Array, w: number, h: number, v: GasView, look: GasLook, which: number, part: number): void {
  const ring = v.ring;
  if (ring === undefined || part <= 0) return;
  seat(w, h, v);
  if (ringletsOf !== which) {
    ringletsOf = which;
    let slow = 0.6, fast = 0.5;
    for (let n = 0; n < RINGLETS; n += 1) {
      if (n % 26 === 0) slow = drawn(n, which, 1);
      fast += (drawn(n, which, 2) - fast) * 0.6;
      const u = n / RINGLETS;
      ringlet[n] = u > 0.48 && u < 0.56 ? 0 : clamp01((0.25 + slow * 0.65 + (fast - 0.5) * 0.7) * Math.min(1, u * 14, (1 - u) * 9));
    }
  }
  const tones = [0.5, 0.75, 1].map((k) => pixel((look.ice[0] * 0.6 + 90) * k * v.sun[0], (look.ice[1] * 0.6 + 88) * k * v.sun[1], (look.ice[2] * 0.6 + 84) * k * v.sun[2]));
  const away = 1 + v.height;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const dx = at0[0] + across[0] * (x + 0.5) + down[0] * (y + 0.5), dy = at0[1] + across[1] * (x + 0.5) + down[1] * (y + 0.5), dz = at0[2] + across[2] * (x + 0.5) + down[2] * (y + 0.5);
      const t = -eye[1] / dy;
      if (!(t > 0)) continue;
      const px = eye[0] + dx * t, pz = eye[2] + dz * t, reach = Math.sqrt(px * px + pz * pz);
      if (reach <= ring[0] || reach >= ring[1]) continue;
      const b = eye[0] * dx + eye[1] * dy + eye[2] * dz;
      if (b < 0 && away * away - (b * b) / (dx * dx + dy * dy + dz * dz) < 1) continue;
      const toward = px * sun[0] + pz * sun[2];
      if (toward < 0 && reach * reach - toward * toward < 1) continue;
      const n = (((reach - ring[0]) / (ring[1] - ring[0])) * RINGLETS) | 0;
      const turn = Math.atan2(px, pz) + (0.012 * v.clock) / (reach * Math.sqrt(reach));
      const clump = drawn(Math.floor((turn / TAU) * 900), n, 9);
      if (BAYER[(x & 3) + ((y & 3) << 2)] >= ringlet[n] * (0.55 + 0.9 * clump) || drawn(x, y, 3) >= part) continue;
      pixels[y * w + x] = tones[clump > 0.8 ? 2 : clump > 0.35 ? 1 : 0];
    }
  }
}
