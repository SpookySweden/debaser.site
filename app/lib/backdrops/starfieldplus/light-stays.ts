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
import { BOX, HEARTS, MAPS, SIDE, type Dress, type Heart } from './hearth';
import type { Camera } from './universe';

export const STAYS = {
  /** The one switch. Off: every picture is as it was, cell for cell. */
  on: false as boolean,
  /** The largest size is seen from so far, each next one from half as far; and so many sizes. */
  far: 3.2,
  sizes: 8,
  /** So many suns (each could be one) to a square of the screen's focal length, where a place has all it can. */
  many: 0.16,
  /**
   * How many of them a place has, by HEARTH's maps as they are and not as they are squeezed for the eye (so an arm has many times what the gap beside it has): for its old suns, those a while old, the young,
   * the births (each 1 on the whole of the disc); and the heart, by its own table.
   */
  of: { old: 0.035, late: 0.06, young: 0.2, births: 0.12, heart: 1.2 },
  /** Suns stand in clouds with gaps between, not like sand: so many of a size's squares to a cloud, and how much of them the clouds are. */
  cloud: 7,
  gaps: 0.85,
  /** A sun comes up from nothing between this share of how far its size is seen from, and this. */
  comes: [1, 0.62] as readonly [number, number],
  /** How high over the disc's middle they stand (a sun's own height is dealt, most of them low); the old ones, and the young in the arms. */
  high: 0.026,
  /** Toward the heart they stand higher, it is a ball: by so much at the middle, falling off over so far. */
  ball: [0.09, 0.13] as readonly [number, number],
  /** The dust: how high it lies to each side, how much of what `dress` calls thick it stops over that height, and its reach. */
  dust: 0.012,
  stops: 0.08,
  /** Only the lanes are dark: gas thinner than this (its mean over the disc is 1) lets the light by. */
  lanes: 0.9,
  /** Nearer than this none is drawn (radii). */
  near: 0.004,
};
/** From this size on a square's suns are dealt in layers as thick as the size is seen from far, and only the layers near one: dealt as one column, nearly all of them would stand too high or too low to be seen. */
const LAYERS_FROM = 6;
/** To a square of ground there are so many of a size. */
const TO_A_SQUARE = 6;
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
/** How bright a sun is by its own number: many faint, few bright; one on the whole. */
const LUCKS = Float32Array.from({ length: 256 }, (_, n) => 0.3 + 3.5 * (n / 255) ** 4);

/** Their clouds lie askew to the squares, or both would show as rows. */
const TURNED = [Math.cos(0.6), Math.sin(0.6)] as const;
/** A corner of the clouds they stand in, 0 to 1. */
const cloudAt = (x: number, z: number, size: number): number => {
  let t = Math.imul(x + 977, 0x9e3779b1) ^ Math.imul(z + 5261, 0x85ebca6b) ^ Math.imul(size + 11, 0xc2b2ae35);
  t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
  return ((t ^ (t >>> 13)) >>> 16) / 65535;
};

/** What the last picture had (the checks and the timings read it). */
export const staysSeen = { share: 0, asked: 0, drawn: 0 };

/**
 * The suns, `share` of their light. `crowds`: its suns by place; `inks`: suns by their heat, 64 of them from the coolest; `cools`: how far up those a galaxy of this age
 * still has; `own`: how much of its own heat's colour a sun has beside its place's.
 */
export function drawStays(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, crowds: Crowds, inks: Uint32Array, cools: number, own: number, share: number, ground: number): void {
  Object.assign(staysSeen, { share, asked: 0, drawn: 0 });
  if (share <= 0) return;
  const [ox, oy, oz] = [camera.x / unit, camera.y / unit, camera.z / unit];
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  const [halfW, halfH] = [w / 2, h / 2];
  const { many: likely, ink: worn } = crowds;
  const k = SIDE / BOX;
  const edge = BOX / 2;
  const [tanW, tanH] = [halfW / focal, halfH / focal];
  const [outW, outH] = [Math.sqrt(1 + tanW * tanW), Math.sqrt(1 + tanH * tanH)];
  /** How far a column of suns reaches past the sides of the picture, and past its top or foot, for its height. */
  const [upW, upH] = [Math.abs(ry) + Math.abs(fy) * tanW, Math.abs(uy) + Math.abs(fy) * tanH];
  const [from, whole] = STAYS.comes;
  const band = STAYS.dust;
  const { near } = STAYS;
  let asked = 0;
  let drawn = 0;
  // (As many of a size to a place that where one size hands on to the next there are `many` on the screen; the next has four times as many.)
  const side = Math.sqrt(TO_A_SQUARE / (STAYS.many * focal * focal)) * STAYS.far * 0.75;
  for (let size = 0; size < STAYS.sizes; size += 1) {
    const s = side / 2 ** size;
    const far = STAYS.far / 2 ** size;
    const top0 = STAYS.high + STAYS.ball[0];
    if (Math.abs(oy) - 3 * top0 > far) break;
    const [far2, lift] = [far * far, 1 / (far * (from - whole))];
    const layered = size >= LAYERS_FROM;
    const wide0 = size === 0;
    const [l0, l1] = layered ? [Math.floor(oy / far - 1), Math.floor(oy / far + 1)] : [0, 0];
    const reach = Math.sqrt(Math.max(0, far2 - Math.max(0, Math.abs(oy) - 3 * top0) ** 2));
    const [z0, z1] = [Math.floor(Math.max(-edge, oz - reach) / s), Math.floor(Math.min(edge, oz + reach) / s)];
    for (let cz = z0; cz <= z1; cz += 1) {
      const mz = (cz + 0.5) * s;
      const wide = Math.sqrt(Math.max(0, reach * reach - Math.max(0, Math.abs(mz - oz) - s) ** 2));
      const [x0, x1] = [Math.floor(Math.max(-edge, ox - wide) / s), Math.floor(Math.min(edge, ox + wide) / s)];
      const bz = mz - oz;
      const by = -oy;
      const [a0, a1, a2] = [by * fy + bz * fz, by * ry + bz * rz, by * uy + bz * uz];
      for (let cx = x0; cx <= x1; cx += 1) {
        const mx = (cx + 0.5) * s;
        const um = (mx * k + SIDE / 2) | 0;
        const vm = (mz * k + SIDE / 2) | 0;
        if (um < 0 || vm < 0 || um >= SIDE || vm >= SIDE) continue;
        const here = likely[vm * SIDE + um];
        if (here === 0) continue;
        const bx = mx - ox;
        const stand = balls[Math.min(BALL, ((mx * mx + mz * mz) * (BALL / BALL_TO)) | 0)];
        // (All of its suns too high or too low to be seen from here; or the square wholly out of the picture.)
        if (Math.abs(oy) - 3 * stand > far) continue;
        const ahead = a0 + bx * fx;
        const tall = layered ? 2 * far : 3 * stand;
        const out = s * 0.71;
        if (ahead < -out - tall * Math.abs(fy) || Math.abs(a1 + bx * rx) - ahead * tanW > out * outW + tall * upW || Math.abs(a2 + bx * ux) - ahead * tanH > out * outH + tall * upH) continue;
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
        const whole1 = Math.min(1, (here * crowd) / 65536) * TO_A_SQUARE;
        for (let layer = l0; layer <= l1; layer += 1) {
          let deal = Math.imul(cx + 4099, 0x9e3779b1) ^ Math.imul(cz + 8209, 0x85ebca6b) ^ Math.imul(size + 1 + layer * 64, 0xc2b2ae35);
          deal = Math.imul(deal ^ (deal >>> 15), 0x2c1b3c6d);
          deal ^= deal >>> 13;
          let suns = wide0 ? TO_A_SQUARE : whole1;
          if (layered) {
            // (As many of them in this layer as the columns' own heights have there.)
            const e = Math.exp((2 * (layer + 0.5) * far) / stand);
            suns *= Math.min(1, (2 * e * far) / ((1 + e) * (1 + e) * stand));
          }
          const last = Math.floor(suns + ((deal >>> 8) & 0xffff) / 65536);
          for (let n = 0; n < last; n += 1) {
            deal = (Math.imul(deal, 0x19660d) + 0x3c6ef35f) | 0;
            const a = deal ^ (deal >>> 16);
            deal = (Math.imul(deal, 0x19660d) + 0x3c6ef35f) | 0;
            const b = deal ^ (deal >>> 16);
            const x = (cx + (a & 0xfff) / 4096) * s;
            const z = (cz + ((a >>> 12) & 0xfff) / 4096) * s;
            const u = (x * k + SIDE / 2) | 0;
            const v = (z * k + SIDE / 2) | 0;
            if (u < 0 || v < 0 || u >= SIDE || v >= SIDE) continue;
            const place = v * SIDE + u;
            if (wide0 && (b >>> 16) > likely[place] * crowd) continue;
            const y = layered ? (layer + ((b & 255) + 0.5) / 256) * far : heights[b & 255] * stand;
            asked += 1;
            const dx = x - ox;
            const dy = y - oy;
            const dz = z - oz;
            const depth = dx * fx + dy * fy + dz * fz;
            if (depth < near) continue;
            const by1 = focal / depth;
            const sx = halfW + (dx * rx + dy * ry + dz * rz) * by1;
            const sy = halfH - (dx * ux + dy * uy + dz * uz) * by1;
            if (!(sx >= 0 && sy >= 0 && sx < w && sy < h)) continue;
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
              const at = stepAt[Math.min(NEARS - 1, (Math.sqrt(Math.sqrt(flat) / ends[OUTS]) * NEARS) | 0)];
              const step = at | 0;
              const from1 = dim[row + step];
              const tau = ((from1 + (dim[row + (step < OUTS ? step + 1 : OUTS)] - from1) * (at - step)) * inside) / Math.max(1e-6, top - low);
              if (tau >= FALL_TO) continue;
              much *= falls[(tau * (FALLS / FALL_TO)) | 0];
            }
            much *= share * LUCKS[(b >>> 8) & 255];
            if (much < 0.05) continue;
            if (much > 1) much = 1;
            // Its colour: its place's, and its own heat's. (The brighter of the two in each channel: a sun never darkens the light it stands before.)
            const c = worn[place];
            const ink = inks[((a >>> 24) * cools) >> 8];
            const i = (sy | 0) * w + (sx | 0);
            const lies = pixels[i] === 0 ? ground : pixels[i];
            const [mine, its] = [own * much, (1 - own) * much];
            const R = ((c & 255) * its + (ink & 255) * mine) | 0;
            const G = (((c >>> 8) & 255) * its + ((ink >>> 8) & 255) * mine) | 0;
            const B = (((c >>> 16) & 255) * its + ((ink >>> 16) & 255) * mine) | 0;
            const p = lies & 255;
            const q = (lies >>> 8) & 255;
            const o = (lies >>> 16) & 255;
            pixels[i] = (0xff000000 | ((B > o ? B : o) << 16) | ((G > q ? G : q) << 8) | (R > p ? R : p)) >>> 0;
            drawn += 1;
          }
        }
      }
    }
  }
  staysSeen.asked = asked;
  staysSeen.drawn = drawn;
}
