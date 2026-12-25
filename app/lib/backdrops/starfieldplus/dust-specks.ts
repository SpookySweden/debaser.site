/**
 * THE NEAR WAYS, 3: FROM INSIDE THE DUST IS GRAINS. So many fixed ways round the sky, each with its own turn at being lit: as many are lit each way as there is light there, so it is thick toward the sun and thins out to single ones;
 * what is left of the even light under them is a part. (An even light behind a world was a plain pale beam.) Pure: no clock, no chance.
 */
import { BINS } from './band-make';
import { dealt, fallenOf } from './sky-band';
import { type Dust, type Faint } from './system-dust';
import type { Camera } from './universe';

const SPECKS = 50_000;
/** So many dealt a picture, till all are there. */
const A_PICTURE = 2500;
/** The light (of 255) at which every one is lit; and how much of the even light is left under them. */
const FULL = 44;
const EVEN = 0.33;
/** From within they go by so much of the square of the light too: there is a little whichever way one looks, and by the light itself it lay as grain over half the picture. */
const SQUARE = 0.5;
/** ...and from outside, where the thick toward its sun is brighter than any line within: else all of a disc was thick alike, and its lanes were gone. */
const FULL_OUT = 56;
/** So many more stand by each, up to so many cells off, each with its own turn at being lit: grains, and none more to be turned with the view. From within the dust two; from outside, where a disc is small on the sky and was a few dots, all; one after the other, the last of them slowly. */
const BY_EACH = { within: 2, out: 11 };
const ASIDE = 8;
/** How those by one stand: so many ways of it, each grain across, down, its turn (of 1024), two numbers of its own for what light it asks, and how bright. */
const WAYS = 1024;
let BESIDE: Int16Array = new Int16Array(0);
const besideReady = (): Int16Array => Int16Array.from({ length: WAYS * BY_EACH.out * 5 }, (_, n) => { const own = dealt(n, 15), what = n % 5; return what < 2 ? Math.round((own * 2 - 1) * ASIDE) : what === 2 ? own * 1024 : what === 3 ? own * 64 : 70 + 150 * own ** 3; });
const specks = { next: 0, filling: null as number[][] | null, all: null as { grains: Float32Array[] } | null };
function specksReady(all: boolean): { grains: Float32Array[] } | null {
  if (specks.all !== null) return specks.all;
  const filling = (specks.filling ??= Array.from({ length: 6 * BINS * BINS }, () => []));
  for (let end = all ? SPECKS : Math.min(SPECKS, specks.next + A_PICTURE); specks.next < end; specks.next += 1) {
    const k = specks.next, y = 2 * dealt(k, 11) - 1, turn = dealt(k, 12) * Math.PI * 2, flat = Math.sqrt(1 - y * y), x = flat * Math.cos(turn), z = flat * Math.sin(turn);
    const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z), face = ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5;
    const [u, v] = face < 2 ? [z / ax, y / ax] : face < 4 ? [x / ay, z / ay] : [x / az, y / az];
    filling[(face * BINS + Math.min(BINS - 1, (((v + 1) / 2) * BINS) | 0)) * BINS + Math.min(BINS - 1, (((u + 1) / 2) * BINS) | 0)].push(x, y, z, 70 + 150 * dealt(k, 14) ** 3, dealt(k, 13), k % WAYS);
  }
  if (specks.next >= SPECKS) BESIDE = besideReady();
  if (specks.next >= SPECKS) Object.assign(specks, { all: { grains: filling.map((one) => Float32Array.from(one)) }, filling: null });
  return specks.all;
}
const smooth = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The dust's light on the sheet turned into its grains, by how much of it is (`inside`: `grainedOf`; `away`: from its sun; `high`: over its plane). To be laid before the sheet is: its even light is less by then. */
export function dustSpecks(pixels: Uint32Array, w: number, h: number, sheet: Faint, dust: Dust, camera: Camera, away: number, high: number, inside: number, share: number, still: boolean, ink: number, kept: Uint8Array | null): void {
  if (inside <= 0 || share <= 0 || !sheet.any) return;
  const ready = specksReady(still);
  if (ready === null) return;
  const { across, tile, r } = sheet, { many, cells, told } = fallenOf(ready, w, h, camera);
  const top = Math.max(ink & 255, (ink >>> 8) & 255, (ink >>> 16) & 255, 1), ir = (ink & 255) / top, ig = ((ink >>> 8) & 255) / top, ib = ((ink >>> 16) & 255) / top;
  // (From outside: from beyond its edge, or high over its plane. There wholly by the square of the light: its lanes and rings stand out so, as each is narrower than the grains lie apart.)
  const outside = Math.max(smooth(0.5, 1, away / dust.far), smooth(0.1, 0.4, high / dust.far)), full = 1 / (FULL + (FULL_OUT - FULL) * outside), square = SQUARE + (1 - SQUARE) * outside;
  // (`dark`: four corners with so little light among them light none.)
  const by = inside * share, dark = (0.16 * outside) / full, shift = tile === 8 ? 3 : 2, beside = (BY_EACH.within + (BY_EACH.out - BY_EACH.within) * outside) * 5;
  for (let k = 0, i = 0; k < many; k += 1, i += 3) {
    // (In whole numbers and with no function called: there are some fifty thousand of them.)
    const at = cells[k] | 0, y = (at / w) | 0, x = at - y * w, tu = (x + 0.5) / tile, tv = (y + 0.5) / tile, p = (tv | 0) * across + (tu | 0), q = p + across;
    const p0 = r[p], p1 = r[p + 1], q0 = r[q], q1 = r[q + 1];
    if (p0 + p1 + q0 + q1 <= dark) continue;
    const du = tu - (tu | 0), dv = tv - (tv | 0), so = ((p0 * (1 - du) + p1 * du) * (1 - dv) + (q0 * (1 - du) + q1 * du) * dv) * full;
    // (Each comes up from nothing as the light on it grows.)
    const up = (so * (1 + square * (so - 1)) - told[i + 1]) * 8;
    if (up > 0 && (kept === null || kept[at] === 0)) {
      const light = told[i] * by * (up < 1 ? up : 1), was = pixels[at];
      pixels[at] = (0xff000000 | (Math.max((was >>> 16) & 255, ib * light) << 16) | (Math.max((was >>> 8) & 255, ig * light) << 8) | Math.max(was & 255, ir * light)) >>> 0;
    }
    for (let m = 0, first = told[i + 2] * BY_EACH.out * 5; m < beside; m += 5) {
      const n = first + m, x2 = x + BESIDE[n], y2 = y + BESIDE[n + 1];
      if (x2 < 0 || y2 < 0 || x2 >= w || y2 >= h) continue;
      // (The light at one of the four corners about it, by its own two numbers the likelier the nearer: over many, the light between them.)
      const near = r[((y2 + (BESIDE[n + 3] & (tile - 1))) >> shift) * across + ((x2 + (BESIDE[n + 3] >> 3 & (tile - 1))) >> shift)] * full, lit = (near * (1 + square * (near - 1)) * 1024 - BESIDE[n + 2]) * 0.0078125;
      if (lit <= 0) continue;
      const at2 = y2 * w + x2;
      if (kept !== null && kept[at2] === 1) continue;
      const light = BESIDE[n + 4] * (m + 5 <= beside ? by : (by * (beside - m)) / 5) * (lit < 1 ? lit : 1), was = pixels[at2];
      pixels[at2] = (0xff000000 | (Math.max((was >>> 16) & 255, ib * light) << 16) | (Math.max((was >>> 8) & 255, ig * light) << 8) | Math.max(was & 255, ir * light)) >>> 0;
    }
  }
  const left = 1 - (1 - EVEN) * inside;
  // (All of one ink: `r` alone is used.)
  for (let n = 0; n < r.length; n += 1) r[n] *= left;
}
