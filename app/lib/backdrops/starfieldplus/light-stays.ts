/**
 * THE LIGHT STAYS (docs/lanes/light-stays/REPORT.md): a galaxy's own light from among it. From outside it is HEARTH's lit disc (`hearth.ts`); the nearer one comes, the more of that light is told sun by sun,
 * each in its own place in the galaxy, so that what was the disc closes round one as a band.
 *
 * WHY THE LIGHT WENT OUT. A lit sheet is as bright from near as from far: twice as near, each place of it is four times as large, and sends four times the light. Today's body (`body.ts`) has so many grains and
 * no more: twice as near, there is a quarter of them to a piece of the sky. So here the suns are dealt in SIZES, each with four times as many to a place as the last and seen from half as far: as one comes
 * nearer the next ones come up out of the black, one by one, and there are as many to a piece of the sky from anywhere. Looked at along the disc they stand behind one another: that is the band.
 *
 *   once a galaxy, and as it ages:  its light, place by place (`hearth.ts` `dress`, looked straight down on), of all its suns, those that are dots from outside too
 *   every picture:                  `dustRound`: how much dust lies between one and each place, by which way and how far; `drawStays`: the suns
 *
 * Every sun hangs on its place in the galaxy and on nothing else: no clock, no chance, no step of the wheel. Lengths are in the galaxy's own one (`unitOf`).
 */
import { seam, through } from './arms-seam';
import { BOX, HEARTS, MAPS, SIDE, type Dress, type Heart } from './hearth';
import { newFarCells } from './stages';
import type { Camera } from './universe';

export const STAYS = {
  /** Asked for by GALAXY ARMS alone (`hearth-live.ts` `amongShare`): with those off none of it is drawn. From so far off what one goes to (the galaxy's radii) it comes, and is all there. */
  tells: [0.9, 0.4] as readonly [number, number],
  /** All of it in a galaxy with no young suns left, so much less in one with all of them: that is lit by its own clouds. */
  young: 0.6,
  /** ...and so much more of it from so far off to so near, in the galaxy's radii: there the arms' own glow is behind one, and the band not yet up. */
  more: 3,
  moreAt: [0.2, 0.05] as readonly [number, number],
  /** PLACE FOUR: from so far off what one goes to (radii) to so near, in a galaxy with young suns left, the suns that stay come into their own: each its own heat's colour (amber, white, a few blue) and no longer
   * the rose of the young disc behind it, half as many of the faintest, and the nearest few larger. Farther off they are as they were. */
  grown: [0.35, 0.2] as readonly [number, number],
  /** ...and from so far off to so near they go again, over four rolls: the band has them then. (By the band alone they went all at once, and took a third of the colour along.) */
  lets: [0.07, 0.011] as readonly [number, number],
  /** The largest size is seen from so far, each next one from half as far; and so many sizes. */
  far: 3.2,
  sizes: 9,
  /** So many suns (each could be one) to a square of the screen's focal length, where a place has all it can. */
  many: 0.09,
  /**
   * How many of them a place has, by HEARTH's maps as they are and not as they are squeezed for the eye (so an arm has many times what the gap beside it has): for its old suns, those a while old, the young,
   * the births (each 1 on the whole of the disc); and the heart, by its own table.
   */
  of: { old: 0.095, late: 0.11, young: 0.2, births: 0.12, heart: 1.2 },
  /** Suns stand in clouds with gaps between, not like sand: so many of a size's squares to a cloud, and how much of them the clouds are. */
  cloud: 5,
  gaps: 0.85,
  /** A sun comes up from nothing between this share of how far its size is seen from, and this. */
  comes: [1, 0.62] as readonly [number, number],
  /** How high over the disc's middle they stand (a sun's own height is dealt, most of them low); the old ones, and the young in the arms. */
  high: 0.032,
  /** Toward the heart they stand higher, it is a ball: by so much at the middle, falling off over so far. */
  ball: [0.09, 0.13] as readonly [number, number],
  /** The dust: how high it lies to each side, how much of what `dress` calls thick it stops over that height, and its reach. */
  dust: 0.012,
  stops: 0.06,
  /** Only the lanes are dark: gas thinner than this (its mean over the disc is 1) lets the light by. */
  lanes: 0.9,
  /** Nearer than this none is drawn (radii). */
  near: 0.004,
};
/** From this size on a square's suns are dealt in layers as thick as the size is seen from far, and only the layers near one: dealt as one column, nearly all of them would stand too high or too low to be seen. */
const LAYERS_FROM = 6;
/** To a square of ground there are so many of a size. */
const TO_A_SQUARE = 12;
/** The dust round one: so many ways, so many steps out, each so much longer than the last. */
const WAYS = 256;
const OUTS = 14;
const FIRST = 0.012;
const GROWTH = 1.42;
const dim = new Float32Array(WAYS * (OUTS + 1));
/** How far off each step ends; and by the logarithm of how far off, which step that is in. */
const ends = new Float32Array(OUTS + 1);
for (let k = 0, step = FIRST; k < OUTS; k += 1, step *= GROWTH) ends[k + 1] = ends[k] + step;
const NEARS = 512;
const stepAt = new Float32Array(NEARS);
for (let n = 0; n < NEARS; n += 1) {
  const off = ((n + 0.5) / NEARS) ** 2 * ends[OUTS];
  let k = 0;
  while (k < OUTS - 1 && ends[k + 1] < off) k += 1;
  stepAt[n] = k + Math.min(1, (off - ends[k]) / (ends[k + 1] - ends[k]));
}
/** How much dust lies between (ox, oz) and each place of the disc's plane. */
export function dustRound(map: Float32Array, thick: number, ox: number, oz: number): void {
  const by = (STAYS.stops * thick) / STAYS.dust;
  const k = SIDE / BOX;
  for (let way = 0; way < WAYS; way += 1) {
    const turn = ((way + 0.5) / WAYS) * 4 - 2;
    // (The way by its diamond's rim, as `drawStays` asks for it: no arc's tangent for each of ten thousand suns.)
    const c = turn < 0 ? turn + 1 : 1 - turn;
    const s = turn < -1 ? -2 - turn : turn > 1 ? 2 - turn : turn;
    const l = 1 / Math.sqrt(c * c + s * s);
    let all = 0;
    for (let n = 0; n < OUTS; n += 1) {
      const mid = (ends[n] + ends[n + 1]) / 2;
      const u = ((ox + c * l * mid) * k + SIDE / 2) | 0;
      const v = ((oz + s * l * mid) * k + SIDE / 2) | 0;
      if (u >= 0 && v >= 0 && u < SIDE && v < SIDE) all += Math.max(0, Math.min(4, map[(v * SIDE + u) * MAPS + 4]) - STAYS.lanes) * by * (ends[n + 1] - ends[n]);
      dim[way * (OUTS + 1) + n + 1] = all;
    }
  }
}
/** e to the less, in steps. */
const FALLS = 1024;
const FALL_TO = 6;
const falls = Float32Array.from({ length: FALLS + 1 }, (_, n) => Math.exp((-n / FALLS) * FALL_TO));
falls[FALLS] = 0;
/** How high a sun stands, by its own number: most of them low. */
const HEIGHTS = 256;
const heights = Float32Array.from({ length: HEIGHTS }, (_, n) => {
  const v = ((n + 0.5) / HEIGHTS) * 2 - 1;
  return Math.max(-3, Math.min(3, 0.5 * Math.log((1 + v) / (1 - v))));
});
/** How much higher they stand so far out (by its square, to `BALL_TO`). */
const BALL = 256;
const BALL_TO = 4 * STAYS.ball[1] * STAYS.ball[1];
const balls = Float32Array.from({ length: BALL + 1 }, (_, n) => STAYS.high + (n === BALL ? 0 : STAYS.ball[0] * (Math.exp(-(n / BALL) * 4) - Math.exp(-4))));
/** A galaxy's suns by place: how likely one is there (of 65536); and the ink they have there, brought up to full. */
export type Crowds = { readonly many: Uint16Array; readonly ink: Uint32Array };
export const newCrowds = (): Crowds => ({ many: new Uint16Array(SIDE * SIDE), ink: new Uint32Array(SIDE * SIDE) });
/** Rows `from` to `to` of it: by the maps, `young` of its young suns left; by its dress looked straight down on, for the colour; and its heart (none: a dwarf's), whose light is suns as well. */
export function crowdsOf(map: Float32Array, young: number, d: Dress, heart: Heart | null, out: Crowds, from: number, to: number): void {
  const { of } = STAYS;
  for (let v = from; v < to; v += 1) for (let u = 0; u < SIDE; u += 1) {
    const at = v * SIDE + u;
    const q = at * MAPS;
    const c = at * 4;
    let [r, g, b] = [d.rgb[c], d.rgb[c + 1], d.rgb[c + 2]];
    let many = of.old * map[q] + of.late * map[q + 1] + young * (of.young * map[q + 2] + of.births * map[q + 3]);
    if (heart !== null) {
      const off = (Math.hypot(u + 0.5 - SIDE / 2, v + 0.5 - SIDE / 2) / SIDE) * BOX;
      if (off < heart.reach) {
        const i = Math.min(HEARTS - 1, Math.floor(Math.sqrt(off / heart.reach) * HEARTS)) * 3;
        const [hr, hg, hb] = [heart.a[i], heart.a[i + 1], heart.a[i + 2]];
        many += of.heart * ((0.35 * hr + 0.45 * hg + 0.2 * hb) / 200) ** 2;
        r += hr;
        g += hg;
        b += hb;
      }
    }
    const top = Math.max(r, g, b);
    out.many[at] = top < 3 ? 0 : 65535 * Math.min(1, many);
    out.ink[at] = top < 3 ? 0xff000000 : (0xff000000 | (((b * 255) / top) << 16) | (((g * 255) / top) << 8) | ((r * 255) / top)) >>> 0;
  }
}
/** How many of a column's suns stand about so high (in how high they stand there): as `heights` deals them. */
const THINS = 1024;
const THIN_TO = 8;
const thins = Float32Array.from({ length: THINS }, (_, n) => {
  const e = Math.exp((-2 * (n + 0.5) * THIN_TO) / THINS);
  return (2 * e) / ((1 + e) * (1 + e));
});
/** How bright a sun is by its own number: many faint, few bright; one on the whole. */
const LUCKS = Float32Array.from({ length: 256 }, (_, n) => 0.62 + 2.6 * (n / 255) ** 4);

/** Their clouds lie askew to the squares, or both would show as rows. */
const TURNED = [Math.cos(0.6), Math.sin(0.6)] as const;
/** A corner of the clouds they stand in, 0 to 1. */
const cloudAt = (x: number, z: number, size: number): number => {
  let t = Math.imul(x + 977, 0x9e3779b1) ^ Math.imul(z + 5261, 0x85ebca6b) ^ Math.imul(size + 11, 0xc2b2ae35);
  t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
  return ((t ^ (t >>> 13)) >>> 16) / 65535;
};

/** What is left of a row, from where to where; and what of it has `by * x + at` at 0 or under. */
const stretch = new Float64Array(2);
function within(by: number, at: number): void {
  if (Math.abs(by) < 1e-12) {
    if (at > 0) stretch[1] = stretch[0];
  } else if (by > 0) stretch[1] = Math.min(stretch[1], -at / by);
  else stretch[0] = Math.max(stretch[0], -at / by);
}

/** The cells they light in this picture: kept out of AFTERGLOW (`draw-last.ts`), as every far star's is, or while one glides on each near sun drags a dash behind it, and all of them together are rain. */
export const staysCells = newFarCells(40_000);
/** What the last picture had (the checks and the timings read it): how much of the light, of how many suns it asked where they are, how many it drew, how many sizes it dealt anew. */
export const staysSeen = { share: 0, asked: 0, drawn: 0, dealt: 0 };

/**
 * A SIZE'S SUNS, KEPT. They stand still and only the eye moves: so they are dealt once with all that lie up to `SLACK` of the size's reach outside the picture, and dealt anew when the eye has gone or turned by so much.
 * Whether one is in the picture, how bright and behind how much dust, is asked in every picture: it is the same, to the dot, as if they were dealt for each (`Temp/check-omega-light-stays.cjs` 4).
 */
type Kept = { n: number; at: Float32Array; luck: Float32Array; ink: Uint32Array; heat: Uint8Array; x: number; y: number; z: number; f: readonly number[] };
const SLACK = 0.06;
/** Dealt ahead of time from so much of it on. */
const EARLY = 0.4;
const kept: Kept[] = [];
let keptFor: { readonly crowds: Crowds; readonly focal: number; readonly w: number; readonly h: number; readonly many: number } | null = null;
/** How much of its slack is used up, seen from (x, y, z) and looking so: under 1 it holds all there is to see from here. */
function used(k: Kept, x: number, y: number, z: number, f: readonly number[], far: number): number {
  let turned = 0;
  for (let i = 0; i < 9; i += 3) turned = Math.max(turned, Math.sqrt((f[i] - k.f[i]) ** 2 + (f[i + 1] - k.f[i + 1]) ** 2 + (f[i + 2] - k.f[i + 2]) ** 2));
  return (Math.sqrt((x - k.x) ** 2 + (y - k.y) ** 2 + (z - k.z) ** 2) + 1.1 * far * turned) / (SLACK * far);
}
function put(k: Kept, x: number, y: number, z: number, luck: number, ink: number, heat: number): void {
  if (k.n === k.luck.length) {
    const more = Math.max(1024, k.n * 2);
    const [at, lucks, inks, heats] = [new Float32Array(more * 3), new Float32Array(more), new Uint32Array(more), new Uint8Array(more)];
    at.set(k.at);
    lucks.set(k.luck);
    inks.set(k.ink);
    heats.set(k.heat);
    Object.assign(k, { at, luck: lucks, ink: inks, heat: heats });
  }
  const q = k.n * 3;
  k.at[q] = x;
  k.at[q + 1] = y;
  k.at[q + 2] = z;
  k.luck[k.n] = luck;
  k.ink[k.n] = ink;
  k.heat[k.n] = heat;
  k.n += 1;
}
/** The suns of a size dealt: all in the picture from (ox, oy, oz), and as far outside it as `SLACK` says. `side`: how wide the largest size's squares are; `f`: the ways ahead, right and up. */
function deal(out: Kept, size: number, side: number, crowds: Crowds, ox: number, oy: number, oz: number, f: readonly number[], tanW: number, tanH: number): void {
  Object.assign(out, { n: 0, x: ox, y: oy, z: oz, f });
  const [fx, fy, fz, rx, ry, rz, ux, uy, uz] = f;
  const { many: likely, ink: worn } = crowds;
  const k = SIDE / BOX;
  const edge = BOX / 2;
  const [outW, outH] = [Math.sqrt(1 + tanW * tanW), Math.sqrt(1 + tanH * tanH)];
  /** How far a column of suns reaches past the sides of the picture, and past its top or foot, for its height. */
  const [upW, upH] = [Math.abs(ry) + Math.abs(fy) * tanW, Math.abs(uy) + Math.abs(fy) * tanH];
  const s = side / 2 ** size;
  const slack = (SLACK * STAYS.far) / 2 ** size;
  const thick0 = STAYS.far / 2 ** size;
  const far = thick0 + slack;
  const far2 = far * far;
  const top0 = STAYS.high + STAYS.ball[0];
  const layered = size >= LAYERS_FROM;
  const wide0 = size <= 1;
  const [l0, l1] = layered ? [Math.floor((oy - far) / thick0), Math.floor((oy + far) / thick0)] : [0, 0];
  const reach = Math.sqrt(Math.max(0, far2 - Math.max(0, Math.abs(oy) - 3 * top0) ** 2));
  const span = s * 0.71 + slack;
  const most = layered ? 2 * far : 3 * top0;
  const [z0, z1] = [Math.floor(Math.max(-edge, oz - reach) / s), Math.floor(Math.min(edge, oz + reach) / s)];
  for (let cz = z0; cz <= z1; cz += 1) {
    const mz = (cz + 0.5) * s;
    const vm = (mz * k + SIDE / 2) | 0;
    if (vm < 0 || vm >= SIDE) continue;
    const wide = Math.sqrt(Math.max(0, reach * reach - Math.max(0, Math.abs(mz - oz) - s) ** 2));
    const bz = mz - oz;
    const by = -oy;
    const a0 = by * fy + bz * fz;
    const a1 = by * ry + bz * rz;
    const a2 = by * uy + bz * uz;
    // (The stretch of this row that can be in the picture: said once for the row, for a square at a time there were ten to look at for each that was.)
    stretch[0] = -wide - s;
    stretch[1] = wide + s;
    within(-fx, -a0 - span - most * Math.abs(fy));
    within(rx - fx * tanW, a1 - a0 * tanW - span * outW - most * upW);
    within(-rx - fx * tanW, -a1 - a0 * tanW - span * outW - most * upW);
    within(ux - fx * tanH, a2 - a0 * tanH - span * outH - most * upH);
    within(-ux - fx * tanH, -a2 - a0 * tanH - span * outH - most * upH);
    if (stretch[0] >= stretch[1]) continue;
    const x0 = Math.floor(Math.max(-edge, ox + stretch[0]) / s);
    const x1 = Math.floor(Math.min(edge, ox + stretch[1]) / s);
    for (let cx = x0; cx <= x1; cx += 1) {
      const mx = (cx + 0.5) * s;
      const um = (mx * k + SIDE / 2) | 0;
      if (um < 0 || um >= SIDE) continue;
      const here = likely[vm * SIDE + um];
      if (here === 0) continue;
      const bx = mx - ox;
      const stand = balls[Math.min(BALL, ((mx * mx + mz * mz) * (BALL / BALL_TO)) | 0)];
      // (All of its suns too high or too low to be seen from here; or the square wholly out of the picture.)
      if (Math.abs(oy) - 3 * stand > far) continue;
      const ahead = a0 + bx * fx;
      const tall = layered ? 2 * far : 3 * stand;
      if (ahead < -span - tall * Math.abs(fy) || Math.abs(a1 + bx * rx) - ahead * tanW > span * outW + tall * upW || Math.abs(a2 + bx * ux) - ahead * tanH > span * outH + tall * upH) continue;
      // (The clouds they stand in: how thick here, between four corners.)
      const px = (cx * TURNED[0] - cz * TURNED[1]) / STAYS.cloud;
      const pz = (cx * TURNED[1] + cz * TURNED[0]) / STAYS.cloud;
      const qx = Math.floor(px);
      const qz = Math.floor(pz);
      const ex = (px - qx) * (px - qx) * (3 - 2 * (px - qx));
      const ez = (pz - qz) * (pz - qz) * (3 - 2 * (pz - qz));
      const thick = (cloudAt(qx, qz, size) * (1 - ex) + cloudAt(qx + 1, qz, size) * ex) * (1 - ez) + (cloudAt(qx, qz + 1, size) * (1 - ex) + cloudAt(qx + 1, qz + 1, size) * ex) * ez;
      const crowd = 1 - STAYS.gaps + STAYS.gaps * 7.2 * thick * thick * thick * thick;
      /** How many of its suns there are: as many as there is light. (The largest squares are wider than an arm's edge: there each sun is asked for its own place.) */
      const whole = Math.min(1, (here * crowd) / 65536) * TO_A_SQUARE;
      for (let layer = l0; layer <= l1; layer += 1) {
        let turn = Math.imul(cx + 4099, 0x9e3779b1) ^ Math.imul(cz + 8209, 0x85ebca6b) ^ Math.imul(size + 1 + layer * 64, 0xc2b2ae35);
        turn = Math.imul(turn ^ (turn >>> 15), 0x2c1b3c6d);
        turn ^= turn >>> 13;
        let suns = wide0 ? TO_A_SQUARE : whole;
        if (layered) {
          // (As many of them in this layer as the columns' own heights have there.)
          const q = (Math.abs(layer + 0.5) * thick0) / stand;
          suns *= q >= THIN_TO ? 0 : Math.min(1, (thins[(q * (THINS / THIN_TO)) | 0] * thick0) / stand);
        }
        const last = Math.floor(suns + ((turn >>> 8) & 0xffff) / 65536);
        for (let n = 0; n < last; n += 1) {
          turn = (Math.imul(turn, 0x19660d) + 0x3c6ef35f) | 0;
          const a = turn ^ (turn >>> 16);
          turn = (Math.imul(turn, 0x19660d) + 0x3c6ef35f) | 0;
          const b = turn ^ (turn >>> 16);
          // (What throws most of them away is asked first: too high or too low, too far off, behind one, beside the picture.)
          const y = layered ? (layer + ((b & 255) + 0.5) / 256) * thick0 : heights[b & 255] * stand;
          const dy = y - oy;
          if (dy > far || dy < -far) continue;
          const x = (cx + (a & 0xfff) / 4096) * s;
          const z = (cz + ((a >>> 12) & 0xfff) / 4096) * s;
          const dx = x - ox;
          const dz = z - oz;
          if (dx * dx + dz * dz + dy * dy >= far2) continue;
          const depth = dx * fx + dy * fy + dz * fz;
          if (depth < -slack || Math.abs(dx * rx + dy * ry + dz * rz) - depth * tanW > slack * outW || Math.abs(dx * ux + dy * uy + dz * uz) - depth * tanH > slack * outH) continue;
          const u = (x * k + SIDE / 2) | 0;
          const v = (z * k + SIDE / 2) | 0;
          if (u < 0 || v < 0 || u >= SIDE || v >= SIDE) continue;
          const place = v * SIDE + u;
          if (wide0 && (b >>> 16) > likely[place] * crowd) continue;
          put(out, x, y, z, LUCKS[(b >>> 8) & 255], worn[place], a >>> 24);
        }
      }
    }
  }
}

/**
 * The suns, `share` of their light. `crowds`: its suns by place; `inks`: suns by their heat, 64 of them from the coolest; `cools`: how far up those a galaxy of this age
 * still has; `own`: how much of its own heat's colour a sun has beside its place's.
 */
export function drawStays(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, crowds: Crowds, inks: Uint32Array, cools: number, own: number, share: number, ground: number, grown = 0, keeps = 1): void {
  Object.assign(staysSeen, { share, asked: 0, drawn: 0, dealt: 0 });
  staysCells.count = 0;
  if (share <= 0) return;
  const [ox, oy, oz] = [camera.x / unit, camera.y / unit, camera.z / unit];
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  const ways = [fx, fy, fz, rx, ry, rz, ux, uy, uz];
  const [halfW, halfH] = [w / 2, h / 2];
  if (keptFor === null || keptFor.crowds !== crowds || keptFor.focal !== focal || keptFor.w !== w || keptFor.h !== h || keptFor.many !== STAYS.many) {
    keptFor = { crowds, focal, w, h, many: STAYS.many };
    kept.length = 0;
  }
  const [from, whole] = STAYS.comes;
  const band = STAYS.dust;
  const { near } = STAYS;
  // (As many of a size to a place that where one size hands on to the next there are `many` on the screen; the next has four times as many.)
  const side = Math.sqrt(TO_A_SQUARE / (STAYS.many * focal * focal)) * STAYS.far * 0.75;
  let [next, due] = [EARLY, -1];
  for (let size = 0; size < STAYS.sizes; size += 1) {
    const far = STAYS.far / 2 ** size;
    if (Math.abs(oy) - 3 * (STAYS.high + STAYS.ball[0]) > far) break;
    const mine = (kept[size] ??= { n: 0, at: new Float32Array(0), luck: new Float32Array(0), ink: new Uint32Array(0), heat: new Uint8Array(0), x: Infinity, y: 0, z: 0, f: ways });
    const slack = used(mine, ox, oy, oz, ways, far);
    if (slack > next) [next, due] = [slack, size];
    if (!(slack < 1)) {
      deal(mine, size, side, crowds, ox, oy, oz, ways, halfW / focal, halfH / focal);
      staysSeen.dealt += 1;
    }
    staysSeen.asked += mine.n;
    staysSeen.drawn += someSuns(pixels, w, h, mine, inks, cools, own, share, ground, ox, oy, oz, ways, focal, far, 1 / (far * (from - whole)), near, band, grown, keeps);
  }
  // (With none due in this picture, the one that will be first is dealt already: on the way in several would else fall due in the same one.)
  if (staysSeen.dealt === 0 && due >= 0) deal(kept[due], due, side, crowds, ox, oy, oz, ways, halfW / focal, halfH / focal);
}
/** Those of a size that are in the picture; how many. (By itself, as `body.ts`'s `someGrains` is and for its reason.) */
function someSuns(pixels: Uint32Array, w: number, h: number, mine: Kept, inks: Uint32Array, cools: number, own: number, share: number, ground: number, ox: number, oy: number, oz: number, ways: readonly number[], focal: number, far: number, lift: number, near: number, band: number, grown: number, keeps: number): number {
  const [fx, fy, fz, rx, ry, rz, ux, uy, uz] = ways;
  const { n: count, at, luck, ink: worn, heat } = mine;
  const [halfW, halfH, far2] = [w / 2, h / 2, far * far];
  const veiled = seam.w === w && seam.h === h;
  let drawn = 0;
  for (let n = 0, q = 0; n < count; n += 1, q += 3) {
    const y = at[q + 1];
    const dx = at[q] - ox;
    const dy = y - oy;
    const dz = at[q + 2] - oz;
    const depth = dx * fx + dy * fy + dz * fz;
    if (depth < near) continue;
    const by = focal / depth;
    const sx = halfW + (dx * rx + dy * ry + dz * rz) * by;
    if (!(sx >= 0 && sx < w)) continue;
    const sy = halfH - (dx * ux + dy * uy + dz * uz) * by;
    if (!(sy >= 0 && sy < h)) continue;
    const flat = dx * dx + dz * dz;
    const d2 = flat + dy * dy;
    if (d2 >= far2) continue;
    let much = (far - Math.sqrt(d2)) * lift;
    if (much > 1) much = 1;
    // THE DUST between: as much of the way as lies in it.
    const low = oy < y ? oy : y;
    const top = oy < y ? y : oy;
    const inside = (top < band ? top : band) - (low > -band ? low : -band);
    if (inside > 0) {
      const t = dz / (Math.abs(dx) + Math.abs(dz) + 1e-9);
      const way = dx >= 0 ? t : t >= 0 ? 2 - t : -2 - t;
      const row = (((way + 2) * (WAYS / 4)) | 0) % WAYS * (OUTS + 1);
      const at1 = stepAt[Math.min(NEARS - 1, (Math.sqrt(Math.sqrt(flat) / ends[OUTS]) * NEARS) | 0)];
      const step = at1 | 0;
      const from1 = dim[row + step];
      const tau = ((from1 + (dim[row + (step < OUTS ? step + 1 : OUTS)] - from1) * (at1 - step)) * inside) / Math.max(1e-6, top - low);
      if (tau >= FALL_TO) continue;
      much *= falls[(tau * (FALLS / FALL_TO)) | 0];
    }
    // (And the arms' clouds before it, `arms-seam.ts`: laid already in this picture.)
    if (veiled) much *= through(seam, (sy | 0) * w + (sx | 0), Math.sqrt(d2));
    much *= share * luck[n];
    if (much < 0.05) continue;
    // (A number of its own by where it stands, the same for everybody and whichever way one came.)
    const pick = grown > 0 ? Math.abs((at[q] * 7919.13 + at[q + 2] * 3571.71) % 1) : 0;
    if (grown > 0 && much < 0.35 && pick < 0.5 * grown) continue;
    if (much > 1) much = 1;
    much *= keeps;
    // Its colour: its place's, and its own heat's. (The brighter of the two in each channel: a sun never darkens the light it stands before.)
    const c = worn[n];
    const ink = inks[(heat[n] * cools) >> 8];
    const i = (sy | 0) * w + (sx | 0);
    const lies = pixels[i] === 0 ? ground : pixels[i];
    const mine1 = own * much;
    const its = much - mine1;
    const R = ((c & 255) * its + (ink & 255) * mine1) | 0;
    const G = (((c >>> 8) & 255) * its + ((ink >>> 8) & 255) * mine1) | 0;
    const B = (((c >>> 16) & 255) * its + ((ink >>> 16) & 255) * mine1) | 0;
    const p = lies & 255;
    const g = (lies >>> 8) & 255;
    const o = (lies >>> 16) & 255;
    const now = (0xff000000 | ((B > o ? B : o) << 16) | ((G > g ? G : g) << 8) | (R > p ? R : p)) >>> 0;
    pixels[i] = now;
    // THE NEAREST FEW ARE LARGER: a point of light with its neighbours lit half, and of those the nearest with the next but one lit a quarter.
    if (grown > 0) {
      const how = Math.sqrt(d2) / far;
      if (how < 0.45 && pick > 1 - 0.07 * grown) {
        const reach = how < 0.22 && pick > 1 - 0.02 * grown ? 2 : 1;
        for (let step = 1; step <= reach; step += 1) {
          const k = step === 1 ? 0.55 : 0.25;
          for (const j of [i - step, i + step, i - step * w, i + step * w]) {
            if (j < 0 || j >= pixels.length) continue;
            const u = pixels[j] === 0 ? ground : pixels[j];
            pixels[j] = (0xff000000 | (Math.max((u >>> 16) & 255, (B * k) | 0) << 16) | (Math.max((u >>> 8) & 255, (G * k) | 0) << 8) | Math.max(u & 255, (R * k) | 0)) >>> 0;
          }
        }
      }
    }
    if (staysCells.count < staysCells.at.length) {
      staysCells.at[staysCells.count] = i;
      staysCells.colour[staysCells.count] = now;
      staysCells.count += 1;
    }
    drawn += 1;
  }
  return drawn;
}
