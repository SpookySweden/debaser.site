/**
 * NEBULAE, PUT IN THE PICTURE: the blocks that stand in a galaxy (`./volume.ts`), seen from the galaxy's own camera, over what lies
 * behind them (the far stars, the body) and under the systems. From afar, from beside and from within it is one and the same block.
 * (For the checks and the bench: every cell is looked at afresh, seconds a picture. The site keeps pictures: `kept.ts`, `live.ts`.)
 */
import { mix } from '../../app/lib/backdrops/engine';
import type { Camera } from '../../app/lib/backdrops/starfieldplus/universe';
import { newSeen, see, type Eye } from '../../app/lib/backdrops/seeing/layers';
import { look, newTold } from '../../app/lib/backdrops/starfieldplus/nebula/march';
import type { Volume } from '../../app/lib/backdrops/starfieldplus/nebula/volume';

/** One that stands somewhere: its block, where (the galaxy's units), half its side, and which of its lamps burn. */
export type Standing = { volume: Volume; x: number; y: number; z: number; size: number; on: readonly boolean[] };

export type PlaceLook = {
  /** The layer it is seen through (`seeing/layers.ts` `eyeOf`). */
  eye: Eye;
  /** The page's own ground: dim gas goes toward it, never toward black. */
  ground: number;
  /** How bright the light is taken (the eye's). */
  expose: number;
  /** How many times farther off a thing so far away is drawn (NIGHT SKY's law; 1: where it is). */
  away?: (off: number) => number;
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const TONES = 10;
/** Light under this is not drawn: the sky between stays black. */
const LEAST = 0.035;

let light = new Float32Array(0);
/** Draws them all; says how many cells had any light or dust in them. */
export function drawStanding(pixels: Uint32Array, w: number, h: number, camera: Camera, list: readonly Standing[], how: PlaceLook): number {
  if (light.length !== w * h * 4) light = new Float32Array(w * h * 4);
  light.fill(0);
  for (let n = 3; n < light.length; n += 4) light[n] = 1;
  const { focal, fx, fy, fz, rx, ry, rz, ux, uy, uz } = camera;
  const [told, seen] = [newTold(), newSeen()];
  const placed = list
    .map((it) => {
      let [x, y, z] = [it.x - camera.x, it.y - camera.y, it.z - camera.z];
      const off = Math.hypot(x, y, z);
      // One you are in, or beside, stays where it is; farther ones draw off as everything does.
      const near = Math.max(0, Math.min(1, (off / it.size - 1) / 1.2));
      const by = how.away === undefined ? 1 : how.away(off) ** near;
      [x, y, z] = [x * by, y * by, z * by];
      return { it, x, y, z, off: off * by };
    })
    .sort((a, b) => b.off - a.off);
  for (const { it, x, y, z, off } of placed) {
    // The box on the screen its ball covers (all of it from within).
    let [x0, x1, y0, y1] = [0, w, 0, h];
    if (off > it.size * 1.02) {
      const ahead = x * fx + y * fy + z * fz;
      const wide = Math.asin(Math.min(1, it.size / off));
      if (Math.acos(Math.max(-1, Math.min(1, ahead / off))) > wide + 1.15) continue;
      if (ahead > it.size * 1.05) {
        const [sx, sy] = [w / 2 + ((x * rx + y * ry + z * rz) / ahead) * focal, h / 2 - ((x * ux + y * uy + z * uz) / ahead) * focal];
        const r = (it.size * focal) / (ahead - it.size) + 1;
        [x0, x1, y0, y1] = [Math.max(0, Math.floor(sx - r)), Math.min(w, Math.ceil(sx + r)), Math.max(0, Math.floor(sy - r)), Math.min(h, Math.ceil(sy + r))];
      }
    }
    const [ox, oy, oz] = [-x / it.size, -y / it.size, -z / it.size];
    for (let j = y0; j < y1; j += 1) {
      const b = h / 2 - j - 0.5;
      for (let i = x0; i < x1; i += 1) {
        const a = i + 0.5 - w / 2;
        let [dx, dy, dz] = [fx * focal + rx * a + ux * b, fy * focal + ry * a + uy * b, fz * focal + rz * a + uz * b];
        const long = Math.sqrt(dx * dx + dy * dy + dz * dz);
        [dx, dy, dz] = [dx / long, dy / long, dz / long];
        look(it.volume, it.on, ox, oy, oz, dx, dy, dz, (52.9829189 * ((0.06711056 * i + 0.00583715 * j) % 1)) % 1, told);
        if (told.n === 0) continue;
        const at = (j * w + i) * 4;
        // (Its slabs from the farthest to the nearest, each as the layer sees it.)
        for (let q = told.n - 1; q >= 0; q -= 1) {
          see(told.slab[q], how.eye, seen);
          light[at] = light[at] * seen.passR + seen.r;
          light[at + 1] = light[at + 1] * seen.passG + seen.g;
          light[at + 2] = light[at + 2] * seen.passB + seen.b;
          light[at + 3] *= seen.passG;
        }
      }
    }
  }
  let cells = 0;
  const { ground } = how;
  for (let j = 0, n = 0; j < h; j += 1) {
    for (let i = 0; i < w; i += 1, n += 1) {
      const pass = light[n * 4 + 3];
      const [r, g, b] = [light[n * 4], light[n * 4 + 1], light[n * 4 + 2]];
      const whole = Math.max(r, g, b);
      // (A gentle shoulder on how bright it is, and none on its colour: as `layers.ts` `tone` has it.)
      const much = whole * how.expose;
      const most = much <= 0.6 ? much : 0.6 + 0.4 * (1 - Math.exp(-(much - 0.6) / 0.6));
      if (most < LEAST && pass > 0.97) continue;
      cells += 1;
      const dot = BAYER[(i & 3) + ((j & 3) << 2)];
      const tone = most < LEAST ? 0 : Math.min(TONES, Math.floor(most * TONES + dot));
      const ink = tone === 0 ? 0 : mix(ground, (0xff000000 | (Math.round((b / whole) * 255) << 16) | (Math.round((g / whole) * 255) << 8) | Math.round((r / whole) * 255)) >>> 0, tone / TONES);
      const was = pixels[n];
      const empty = (was & 0xffffff) === 0;
      // Dust hides what is behind it, in dots; light is seen on the empty sky and over what is fainter than it.
      if (!empty && 1 - pass > BAYER[((i + 1) & 3) + (((j + 2) & 3) << 2)]) pixels[n] = ink;
      else if (tone > 0 && (empty || (was & 255) + ((was >>> 8) & 255) + ((was >>> 16) & 255) < (ink & 255) + ((ink >>> 8) & 255) + ((ink >>> 16) & 255))) pixels[n] = ink;
    }
  }
  return cells;
}
