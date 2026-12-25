import { eyeAt, waveOf } from './web-paint';
import { ease } from './web-ripples';
import { SEEN, unevenAt } from './life-look';
import { ENDS } from './rim-look';
import { SOUP } from './soup';

/**
 * THE LIFE OF THE SHAPE, its hot hours: the opening and the soup (0:00 to 4:58), and the crunch (55:48 to the hour's end). The whole is a fog then that nobody sees into: what one sees is where the light last came from, its outer side.
 * THE SITE HAS MADE THAT ALREADY, for the map: the vaults' colours pouring out, the bubbles, the rings that cross, the cooling. Its picture of the whole map goes round by itself, twice as wide as it is high (`sheet`), and is laid
 * round the ball as a globe's map is. Nothing of it is made anew, so both are always at the same moment. As the fog clears, place by place, the web behind it is seen: that is `life-cast.ts`'s, drawn before.
 */
export const HOT = { /** Of what the shape fills, the fog's own round. */ round: 0.8, /** Its end is no line: so much of the way in the dots grow fewer. */ soft: 0.1, /** THE MAP IS A PIECE: so many of its widths go round (truly nearly five; then one would see nothing but specks), and as many of its heights from foot to head, each row set off from the one before, so that none is seen to come again. */ widths: 2, heights: 2, shear: 0.12 };
export type Hot = { sheet: Uint32Array; sw: number; sh: number; turn: number; tip: number; /** Cells from its middle to its side. */ radius: number; /** The cycle. */ n: number; /** How far the fog has cleared (0 to 1). */ cleared: number; /** The crunch: only its lights, and so many of them as have risen; over black. */ risen?: number; ground: number };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const luma = (v: number): number => 0.3 * (v & 255) + 0.59 * ((v >>> 8) & 255) + 0.11 * ((v >>> 16) & 255);
const diceOf = (i: number): number => {
  let v = Math.imul(i ^ (i >>> 15), 0x85ebca6b);
  v ^= v >>> 13;
  v = Math.imul(v, 0xc2b2ae35);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
};
/** The share of an hour at which the fog has cleared so far, and how large the crunch is still. */
export const clearedAt = (f: number): number => ease((f - SOUP.clear[0]) / (SOUP.clear[1] - SOUP.clear[0]));
export const isHot = (f: number): boolean => f < SOUP.to || f >= ENDS.rise;
/** Over what is drawn already. */
export function drawHot(pixels: Uint32Array, w: number, h: number, { sheet, sw, sh, turn, tip, radius, n, cleared, risen, ground }: Hot): void {
  const { right, down, ahead } = eyeAt([0, 0, 0], 0, turn, tip, 1);
  const wave = waveOf(n);
  // (Where it ends, by the way out from the middle: the same uneven round as the web's.)
  const reach = Float64Array.from({ length: 256 }, (_, k) => {
    const [c, s] = [Math.cos((k * Math.PI) / 128), Math.sin((k * Math.PI) / 128)];
    const [a, b, d] = [0, 1, 2].map((q) => right[q] * c + down[q] * s);
    return (2 * radius) / (1 + unevenAt(a, b, d, wave));
  });
  const far = Math.ceil(radius * (1 + 2 * SEEN.uneven));
  const [mx, my] = [w / 2, h / 2];
  for (let y = Math.max(0, Math.floor(my - far)); y < Math.min(h, my + far); y += 1) for (let x = Math.max(0, Math.floor(mx - far)); x < Math.min(w, mx + far); x += 1) {
    const [u, v] = [x + 0.5 - mx, y + 0.5 - my];
    const r = Math.sqrt(u * u + v * v);
    const R = reach[Math.floor(((Math.atan2(v, u) / (2 * Math.PI) + 1) * 256) % 256)];
    const t = r / R;
    if (t >= 1) continue;
    const tone = BAYER[(y & 3) * 4 + (x & 3)];
    if ((1 - t) / HOT.soft < tone) continue;
    const [a, b, z] = [u / R, v / R, -Math.sqrt(1 - t * t)];
    const [X, Y, Z] = [0, 1, 2].map((q) => right[q] * a + down[q] * b + ahead[q] * z);
    const high = (Math.asin(Math.max(-1, Math.min(1, Y))) / Math.PI + 0.5) * HOT.heights;
    const along = (Math.atan2(X, Z) / (2 * Math.PI) + 0.5) * HOT.widths + high * HOT.shear;
    const i = Math.min(sw - 1, Math.floor((along - Math.floor(along)) * sw));
    const j = Math.min(sh - 1, Math.floor((high - Math.floor(high)) * sh));
    const ink = sheet[j * sw + i];
    if (risen !== undefined) {
      pixels[y * w + x] = luma(ink) > 70 && diceOf(j * sw + i) < risen ? ink : ground;
      continue;
    }
    if (cleared > 0) {
      // (It clears in places; and what the sheet has behind its own fog is the map's, not the shape's.)
      const place = 0.5 + 0.2 * Math.sin(7 * X + 3 * Y + n) + 0.18 * Math.sin(6 * Y - 5 * Z + 2 * n) + 0.12 * Math.sin(11 * Z + 4 * X + 3 * n);
      if (place * 0.75 + 0.25 * tone < cleared * 1.1 || luma(ink) < 90 * cleared) continue;
    }
    pixels[y * w + x] = ink;
  }
}
/** THE CRUNCH FALLS TOGETHER: how large it is still, and how far it has turned, from the moment the map's own begins to (`ENDING` in darkmatter.ts), `p` 0 to 1. */
export const fallsIn = (p: number): { size: number; turned: number } => ({ size: p >= 1 ? 0 : (1 - p * p) ** 1.6, turned: 2.4 * p * p });
