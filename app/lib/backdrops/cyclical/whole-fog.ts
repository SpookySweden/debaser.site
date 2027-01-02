import { ease, RESCALE_FROM } from './cycle';
import { SOUP } from './soup';
import type { Chart, Eye } from './whole-view';

/**
 * THE WHOLE (`whole-words.ts`), while it can't be looked into: from the opening till the fog has cleared, and again from the crunch on. Hot fog lets no light through, so from outside one sees its skin and nothing of what is in it. And what is on that skin is
 * there already: the map is a sheet of this same universe at this same moment, and the map's own picture has the colours pouring out, the bubbles, the rings of sound, the cooling and the clearing (`soup.ts`). So the ball wears that picture, and nothing of it is
 * made up here. Where the fog turns to clear gas the web in it comes to be seen.
 */
/** `radius`: of the ball, in map widths, uneven as the body is; `rim`: how much of its light it keeps at its very edge, where one looks along it. */
export const FOG = { radius: 0.88, uneven: 0.05, rim: 0.35 };

/** How much of the ball is fog: all of it at first, none once it has cleared; and all of it again from the crunch to the next opening. */
export function fogAt(f: number): number {
  if (f >= RESCALE_FROM) return 1;
  const [from, to] = SOUP.clear;
  return 1 - ease((f - from) / (to - from));
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
/**
 * The ball laid over the picture, `share` of it (in dots, as the fog itself clears). `sheet`: the map's own picture of this moment, standing as `chart` says; the map goes round, and so does what the ball wears: every place of the skin has the map's place at the
 * same height and the same way along, drawn aside a little with depth, so that no seam is there and its far sides are not the front's again.
 */
export function layFog(pixels: Uint32Array, w: number, h: number, eye: Eye, middle: readonly number[], off: readonly number[], sheet: Uint32Array, chart: Chart, share: number, ground: number): void {
  if (share <= 0) return;
  const { cosTurn: ct, sinTurn: st, cosTip: cp, sinTip: sp, far, per } = eye;
  // The ball's middle as the eye has it.
  const [ox, oy, oz] = [middle[0] - eye.at[0], middle[1] - eye.at[1], middle[2] - eye.at[2]];
  const away = oz * ct - ox * st;
  const [cx, cy, cz] = [ox * ct + oz * st, oy * cp - away * sp, far + away * cp + oy * sp];
  const cc = cx * cx + cy * cy + cz * cz;
  const most = FOG.radius + FOG.uneven;
  const scale = per * far;
  const inside = cc <= most * most;
  const reach = inside ? Infinity : (scale * most) / Math.sqrt(Math.max(1e-6, cc - most * most));
  const [mx, my] = [w / 2 + (cx / cz) * scale, h / 2 + (cy / cz) * scale];
  const [x0, x1, y0, y1] = [Math.max(0, Math.floor(mx - reach)), Math.min(w, Math.ceil(mx + reach) + 1), Math.max(0, Math.floor(my - reach)), Math.min(h, Math.ceil(my + reach) + 1)];
  // (Farther off than the map was drawn for, several of its cells share one: a few of them are read.)
  const taps = chart.per / per > 1.6 ? 4 : 1;
  const apart = (chart.per / per) * 0.25;
  const wrap = (v: number, span: number): number => v - span * Math.round(v / span);
  /** The cell of the map's picture that has a place of the map (or, where the window cuts it off, the nearest there is). */
  const cellOf = (X: number, Y: number, dx: number, dy: number): number => {
    const x = Math.max(0, Math.min(w - 1, Math.floor(w / 2 + wrap(X - chart.x, 1) * chart.per + dx)));
    const y = Math.max(0, Math.min(h - 1, Math.floor(h / 2 + wrap(Y - chart.y, 0.5) * chart.per + dy)));
    return sheet[y * w + x];
  };
  for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) {
    if (share < 1 && BAYER[((y & 3) << 2) | (x & 3)] >= share) continue;
    // The line through this cell, and where it meets the skin: first as if the ball were even, then once more with what it is there.
    const [ux, uy] = [(x + 0.5 - w / 2) / scale, (y + 0.5 - h / 2) / scale];
    const uu = ux * ux + uy * uy + 1;
    const uc = ux * cx + uy * cy + cz;
    let r = FOG.radius;
    let [bx, by, bz] = [0, 0, 0];
    let slant = -1;
    for (let pass = 0; pass < 2; pass += 1) {
      const under = uc * uc - uu * (cc - r * r);
      if (under <= 0) {
        slant = -1;
        break;
      }
      const t = Math.max(0, (uc - Math.sqrt(under)) / uu);
      // Back into the body's own ways: from the eye's to the map's.
      const [px, py, pz] = [ux * t - cx, uy * t - cy, t - cz];
      const Z = pz * cp - py * sp;
      [bx, by, bz] = [px * ct - Z * st, py * cp + pz * sp, px * st + Z * ct];
      slant = Math.sqrt(under / uu) / r;
      r = FOG.radius - FOG.uneven * (Math.sin(5.1 * bx + 1.3) * Math.sin(4.3 * by + 0.4) + Math.sin(4.7 * bz + 2.1) * Math.sin(5.6 * bx + 0.9)) * 0.5;
    }
    if (slant < 0) continue;
    const [X, Y] = [bx + off[0] + bz * 0.38, by + off[1] + bz * 0.21];
    let [R, G, B] = [0, 0, 0];
    for (let n = 0; n < taps; n += 1) {
      const got = cellOf(X, Y, taps === 1 ? 0 : (n & 1 ? apart : -apart), taps === 1 ? 0 : (n & 2 ? apart : -apart));
      const v = got === 0 ? ground : got;
      R += v & 255;
      G += (v >>> 8) & 255;
      B += (v >>> 16) & 255;
    }
    const light = (FOG.rim + (1 - FOG.rim) * Math.min(1, slant * 1.4)) / taps;
    pixels[y * w + x] = (0xff000000 | ((B * light) << 16) | ((G * light) << 8) | (R * light)) >>> 0;
  }
}
