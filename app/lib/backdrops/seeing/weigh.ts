/**
 * FOUR WAYS OF SEEING, WEIGHT: no light at all, but a map of what weighs. How it is really done, by scale: the web and the great
 * clusters by the light they bend; a galaxy by how fast its stars go round; a sun and its worlds by the pull each feels from the
 * others. Drawn as a chart (flat steps of tone and dotted lines of equal weight), so nobody takes it for something that glows.
 * A PROTOTYPE for Luke's pictures (2026-12-22): the web's thickness is read from `darkmatter.ts`'s field till DARK WEB's layer lands.
 */
import { pixel, type Palette } from '../engine';
import { fieldOf } from '../cyclical/darkmatter';
import { H, W, type Cycle, type RailState } from '../cyclical/rails';
import type { AddBodies } from '../starfieldplus/draw-added';
import { scratch } from '../starfieldplus/draw-lists';
import { along, eyeOf } from './layers';

/** How many steps the scale has from the least weight drawn to the most. */
const STEPS = 20;
let heights = new Float32Array(0);
/** The map: `heights` (0 to 1 up the scale, under 0: nothing) as steps of tone, each edge a dotted line. */
function chart(pixels: Uint32Array, w: number, h: number, palette: Palette, ground: number): void {
  const eye = eyeOf('weight', palette);
  const [gr, gg, gb] = [ground & 255, (ground >>> 8) & 255, (ground >>> 16) & 255];
  const fill = new Uint32Array(STEPS + 1);
  const line = new Uint32Array(STEPS + 1);
  for (let k = 0; k <= STEPS; k += 1) {
    const t = k / STEPS;
    const ink = along(eye.scale, t);
    const of = (much: number): number => pixel(Math.round(gr + (ink[0] * 255 - gr) * much), Math.round(gg + (ink[1] * 255 - gg) * much), Math.round(gb + (ink[2] * 255 - gb) * much));
    fill[k] = of(0.07 + 0.55 * t ** 2.2);
    line[k] = of(Math.min(1, 0.3 + 0.7 * t));
  }
  const stepOf = (v: number): number => (v <= 0 ? 0 : Math.min(STEPS, 1 + Math.floor(v * STEPS)));
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      const k = stepOf(heights[i]);
      const beside = Math.max(x + 1 < w ? stepOf(heights[i + 1]) : k, y + 1 < h ? stepOf(heights[i + w]) : k, x > 0 ? stepOf(heights[i - 1]) : k, y > 0 ? stepOf(heights[i - w]) : k);
      if (beside > k && ((x + y) & 1) === 0) pixels[i] = line[beside];
      else pixels[i] = k === 0 ? 0 : fill[k];
    }
  }
}
const sized = (n: number): void => {
  if (heights.length !== n) heights = new Float32Array(n);
};

/** The web: the hidden layer's own thickness, by its logarithm, with each galaxy's weight a point on it and each hole's the top of the scale. */
export function weighWeb(pixels: Uint32Array, w: number, h: number, view: { readonly s: number; readonly ox: number; readonly oy: number; readonly ws: number; readonly hs: number }, cycle: Cycle, rails: RailState, palette: Palette, ground: number, discs: readonly { x: number; y: number; r: number }[]): void {
  sized(w * h);
  const { ridge } = fieldOf(cycle, rails);
  const [fw, fh] = [256, ridge.length / 256];
  for (let y = 0; y < h; y += 1) {
    const py = ((y + 0.5 + view.oy) / view.s / H) * fh - 0.5;
    const iy = Math.floor(py);
    const ty = py - iy;
    const ya = (iy & (fh - 1)) * fw;
    const yb = ((iy + 1) & (fh - 1)) * fw;
    for (let x = 0; x < w; x += 1) {
      const px = ((x + 0.5 + view.ox) / view.s / W) * fw - 0.5;
      const ix = Math.floor(px);
      const tx = px - ix;
      const xa = ix & (fw - 1);
      const xb = (ix + 1) & (fw - 1);
      // (Eased between its squares, or the map's lines would run along them.)
      const ex = tx * tx * (3 - 2 * tx);
      const ey = ty * ty * (3 - 2 * ty);
      const v = (ridge[ya + xa] * (1 - ex) + ridge[ya + xb] * ex) * (1 - ey) + (ridge[yb + xa] * (1 - ex) + ridge[yb + xb] * ex) * ey;
      heights[y * w + x] = (v + 0.12) / 1.9;
    }
  }
  const top = along(eyeOf('weight', palette).scale, 1);
  const peak = pixel(Math.round(top[0] * 255), Math.round(top[1] * 255), Math.round(top[2] * 255));
  chart(pixels, w, h, palette, ground);
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if (rails.matterIn[i] === 1) continue;
    const x = Math.floor((((rails.matterX[i] * view.s - view.ox) % view.ws) + view.ws) % view.ws);
    const y = Math.floor((((rails.matterY[i] * view.s - view.oy) % view.hs) + view.hs) % view.hs);
    if (x < w && y < h) pixels[y * w + x] = peak;
  }
  for (const d of discs) {
    for (let y = Math.max(0, Math.floor(d.y - d.r)); y <= Math.min(h - 1, d.y + d.r); y += 1) {
      for (let x = Math.max(0, Math.floor(d.x - d.r)); x <= Math.min(w - 1, d.x + d.r); x += 1) if ((x + 0.5 - d.x) ** 2 + (y + 0.5 - d.y) ** 2 <= d.r * d.r) pixels[y * w + x] = peak;
    }
  }
}

const FIELD = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
/** A sample of a galaxy's weight every so many cells. */
const COARSE = 6;
/**
 * Inside or beside a galaxy: the weight along each line of sight (its round dark halo, many times all it holds that shines; its
 * discs of suns and gas; its great clouds, which weigh next to nothing), and near a sun the pull of that sun and its worlds.
 */
export function weighGalaxy(f: AddBodies): void {
  const { state, pixels, w, h, gcam, palette, farGround, portrait, drawn, visiting } = f;
  sized(w * h);
  const radius = portrait?.radius ?? 400;
  const { x, y, z, fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = gcam;
  const gw = Math.ceil(w / COARSE) + 2;
  const gh = Math.ceil(h / COARSE) + 2;
  const rough = new Float32Array(gw * gh);
  const reach = radius * 3;
  for (let j = 0; j < gh; j += 1) {
    const b = (h / 2 - j * COARSE) / focal;
    for (let i = 0; i < gw; i += 1) {
      const a = (i * COARSE - w / 2) / focal;
      const n = 1 / Math.sqrt(1 + a * a + b * b);
      const [dx, dy, dz] = [(fx + a * rx + b * ux) * n, (fy + a * ry + b * uy) * n, (fz + a * rz + b * uz) * n];
      // Through the halo's ball: where the line goes in and comes out.
      const mid = -(x * dx + y * dy + z * dz);
      const off2 = x * x + y * y + z * z - mid * mid;
      let sum = 0;
      if (off2 < reach * reach) {
        const half = Math.sqrt(reach * reach - off2);
        const from = Math.max(0, mid - half);
        const to = mid + half;
        // (Closer steps about its nearest point to the middle, where the weight is.)
        const PARTS = 22;
        let was = from;
        for (let k = 1; k <= PARTS && to > 0; k += 1) {
          const q = (k / PARTS) * 2 - 1;
          const t = Math.max(from, Math.min(to, mid + half * q * Math.abs(q)));
          const step = t - was;
          if (step <= 0) continue;
          const at = (t + was) / 2;
          was = t;
          const [px, py, pz] = [x + dx * at, y + dy * at, z + dz * at];
          const r2 = (px * px + py * py + pz * pz) / (radius * radius);
          let dense = 0.55 / (0.02 + r2) / (1 + r2 * 0.6);
          if (portrait?.field !== undefined && r2 < 2.4 && Math.abs(py) < radius * 0.3) {
            portrait.field.at(px, py, pz, FIELD);
            dense += 7 * FIELD.stars + 5 * FIELD.gas;
          }
          sum += dense * (step / radius);
        }
      }
      rough[j * gw + i] = sum;
    }
  }
  // A great cloud weighs next to nothing beside the halo it lies in: the faintest swelling of a line.
  for (const cloud of portrait?.clouds ?? []) {
    const [cx, cy, cz] = [cloud.x - x, cloud.y - y, cloud.z - z];
    const ahead = cx * fx + cy * fy + cz * fz;
    if (ahead < cloud.r * 0.3) continue;
    const [sx, sy] = [(w / 2 + ((cx * rx + cy * ry + cz * rz) / ahead) * focal) / COARSE, (h / 2 - ((cx * ux + cy * uy + cz * uz) / ahead) * focal) / COARSE];
    const r = (cloud.r * 0.6 * focal) / ahead / COARSE;
    for (let j = 0; j < gh; j += 1) for (let i = 0; i < gw; i += 1) rough[j * gw + i] *= 1 + 0.12 * Math.exp(-((i - sx) ** 2 + (j - sy) ** 2) / (r * r));
  }
  // (Smoothed once, so no line has the coarse grid's corners.)
  const was = rough.slice();
  for (let j = 1; j < gh - 1; j += 1) for (let i = 1; i < gw - 1; i += 1) {
    const n = j * gw + i;
    rough[n] = (was[n] * 4 + (was[n - 1] + was[n + 1] + was[n - gw] + was[n + gw]) * 2 + was[n - gw - 1] + was[n - gw + 1] + was[n + gw - 1] + was[n + gw + 1]) / 16;
  }
  // Near a sun: the pull of it and of its worlds, on the same scale of steps. Their places on the screen are the picture's own.
  const s = scratch;
  const bodies: { x: number; y: number; m: number; r: number }[] = [];
  let sunR = 0;
  for (let n = 0; n < drawn; n += 1) if (s.kind[n] === 0 && s.which[n] === visiting) sunR = s.rad[n];
  for (let n = 0; n < drawn; n += 1) {
    const own = s.kind[n] === 0 ? s.which[n] === visiting : (s.kind[n] === 1 || s.kind[n] === 2) && s.system[n] === visiting;
    if (own && sunR > 0) bodies.push({ x: s.sx[n], y: s.sy[n], m: s.kind[n] === 0 ? 1 : Math.min(0.2, 0.6 * (s.rad[n] / sunR) ** 3), r: Math.max(0.7, s.rad[n]) });
  }
  const close = Math.min(1, Math.max(0, (sunR - 0.8) / 3));
  for (let j = 0; j < h; j += 1) {
    const gy = j / COARSE;
    const jy = Math.floor(gy);
    const ty = gy - jy;
    for (let i = 0; i < w; i += 1) {
      const gx = i / COARSE;
      const ix = Math.floor(gx);
      const tx = gx - ix;
      const n = jy * gw + ix;
      const sum = (rough[n] * (1 - tx) + rough[n + 1] * tx) * (1 - ty) + (rough[n + gw] * (1 - tx) + rough[n + gw + 1] * tx) * ty;
      let v = sum <= 0 ? -1 : (Math.log2(sum) + 1.2) / 8.5;
      if (close > 0) {
        let pull = 0;
        for (const b of bodies) {
          const d2 = (i + 0.5 - b.x) ** 2 + (j + 0.5 - b.y) ** 2;
          pull += b.m / Math.max(b.r * b.r, d2);
        }
        const own = 1 + Math.log2(pull * sunR * sunR) / 9;
        v = v * (1 - close) + Math.max(own, 0) * close;
      }
      heights[j * w + i] = v;
    }
  }
  chart(pixels, w, h, palette, farGround);
  // The bodies themselves, and the hole: the heaviest for their size, the top of the scale.
  const eye = eyeOf('weight', palette);
  const scale = (t: number): number => {
    const c = along(eye.scale, t);
    return pixel(Math.round(c[0] * 255), Math.round(c[1] * 255), Math.round(c[2] * 255));
  };
  for (let n = 0; n < drawn; n += 1) {
    const kind = s.kind[n];
    const mine = s.system[n] === visiting;
    const r = Math.max(0.6, s.rad[n]);
    if (r > h) continue;
    const ink = scale(kind === 0 || kind >= 3 ? 1 : mine ? 0.72 : 0.5);
    for (let q = Math.max(0, Math.floor(s.sy[n] - r)); q <= Math.min(h - 1, s.sy[n] + r); q += 1) {
      for (let p = Math.max(0, Math.floor(s.sx[n] - r)); p <= Math.min(w - 1, s.sx[n] + r); p += 1) if ((p + 0.5 - s.sx[n]) ** 2 + (q + 0.5 - s.sy[n]) ** 2 <= r * r) pixels[q * w + p] = ink;
    }
  }
}
