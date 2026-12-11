/**
 * The sky bent round a black hole (STARFIELDPLUS-3 step 2; SPEC-backgrounds.md "STARFIELDPLUS-3, five more steps"). Gravity
 * bends light, so what is behind a black hole is seen moved away from it: a star right behind it is pulled out into a ring
 * (its Einstein ring), one nearly behind into two arcs either side, and the sky close round it is stretched outward.
 *
 * How: the lens equation of a point mass, run backwards for each cell near the hole. A cell `theta` from the middle shows the
 * sky that lies `theta - ring^2 / theta` from it on the same line (past the middle when that is negative: the second, inner
 * image). The pull fades out toward the edge of what is bent, so the bent patch has no seam with the sky round it. It only
 * moves the sky's own dots (far stars, the galaxy, the clouds, moments): it draws nothing new (the art rule).
 */

/** The ring, as so many times the radius of the hole's black disc on the screen. */
export const LENS = { ring: 5 };
/** How far out the sky is bent, as so many rings. */
const REACH = 3.2;
/** Where the pull starts to fade, as so many rings. */
const FADE_FROM = 1.6;
/**
 * The biggest ring bent, in cells: a hole filling the view bends the sky round it at this size (at 1920x1080 a ring 190 pixels
 * out, the bent patch most of the screen's height). Kept to this so a close pass stays inside a frame's budget.
 */
const BIGGEST = 64;
/** The biggest a black hole's disc is drawn while the sky bends round it: its ring is always round it, never under it. */
export const BIGGEST_DISC = BIGGEST / LENS.ring;

/** How far out from its middle a hole with this ring bends the sky, in cells. */
export function lensReach(ring: number): number {
  return Math.min(BIGGEST, ring) * REACH;
}

let copy = new Uint32Array(0);

/**
 * Bends the sky in `pixels` round a hole at (`cx`, `cy`) whose ring is `ring` cells across from the middle. Cells beyond the
 * screen read as empty sky. A ring under a cell does nothing.
 */
export function bendSky(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, ring: number): void {
  if (!(ring >= 1)) return;
  const e = Math.min(BIGGEST, ring);
  const reach = e * REACH;
  const x0 = Math.max(0, Math.floor(cx - reach));
  const x1 = Math.min(w - 1, Math.ceil(cx + reach));
  const y0 = Math.max(0, Math.floor(cy - reach));
  const y1 = Math.min(h - 1, Math.ceil(cy + reach));
  if (x0 > x1 || y0 > y1) return;
  // What the patch looked like before (read from it while writing over it), with a margin: the inner image reads past the middle.
  const m = Math.ceil(reach);
  const bx0 = Math.max(0, x0 - m);
  const bx1 = Math.min(w - 1, x1 + m);
  const by0 = Math.max(0, y0 - m);
  const by1 = Math.min(h - 1, y1 + m);
  const bw = bx1 - bx0 + 1;
  const bh = by1 - by0 + 1;
  const need = bw * bh;
  if (copy.length < need) copy = new Uint32Array(need);
  for (let y = by0; y <= by1; y += 1) copy.set(pixels.subarray(y * w + bx0, y * w + bx1 + 1), (y - by0) * bw);
  const e2 = e * e;
  const fadeFrom = e * FADE_FROM;
  const fadeSpan = reach - fadeFrom;
  const reach2 = reach * reach;
  const fade2 = fadeFrom * fadeFrom;
  for (let y = y0; y <= y1; y += 1) {
    const dy = y + 0.5 - cy;
    const dy2 = dy * dy;
    if (dy2 >= reach2) continue;
    // Only across the circle that is bent on this row.
    const half = Math.sqrt(reach2 - dy2);
    const xa = Math.max(x0, Math.floor(cx - half - 0.5));
    const xb = Math.min(x1, Math.ceil(cx + half - 0.5));
    const row = y * w;
    for (let x = xa; x <= xb; x += 1) {
      const dx = x + 0.5 - cx;
      const t2 = dx * dx + dy2;
      if (t2 >= reach2 || t2 < 0.25) continue;
      // k = (theta - pull) / theta, with pull = ring^2 / theta: 1 - ring^2 / theta^2, tapered past FADE_FROM.
      let k: number;
      if (t2 <= fade2) k = 1 - e2 / t2;
      else {
        const theta = Math.sqrt(t2);
        const f = (theta - fadeFrom) / fadeSpan;
        k = 1 - (e2 / t2) * (1 - f * f * (3 - 2 * f));
      }
      // Where to read, inside the copy (positive there, so truncating is flooring); outside it, empty sky.
      const fx = cx + dx * k - bx0;
      const fy = cy + dy * k - by0;
      pixels[row + x] = fx < 0 || fx >= bw || fy < 0 || fy >= bh ? 0 : copy[(fy | 0) * bw + (fx | 0)];
    }
  }
}

/** How wide a band of sky a huge hole bends outside its disc, in cells. */
const RIM = 40;
/** How much wider that band is at the hand-over from `bendSky`, so the two bend the same sky there. */
const RIM_WIDE = BIGGEST * REACH - BIGGEST_DISC - RIM;
/** A huge hole's ring never sinks deeper into its disc than this much of it: what is behind it is drawn out along its edge. */
const RIM_PULL = 0.95;

/** How far out from its middle `bendRim` bends the sky round a disc of radius `r`, in cells. */
export function rimReach(r: number): number {
  if (r <= BIGGEST_DISC) return r * LENS.ring * REACH;
  const near = BIGGEST_DISC / r;
  return r + RIM + RIM_WIDE * near * near;
}

/**
 * Bends the sky in `pixels` round a hole whose black disc is `r` cells in radius, as big as it likes (CYCLICAL OMEGA's
 * supermassive hearts; STARFIELDPLUS never calls it). Up to BIGGEST_DISC it is `bendSky` outside the disc, cell for cell.
 * Past it the band narrows as the disc grows, so the nearer the hole the less sky is moved, and its ring keeps just inside
 * the disc's edge, so what is behind it is drawn out in arcs along the rim. The disc itself is left alone: the caller draws
 * it black. Gives back how many cells it moved.
 */
export function bendRim(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number): number {
  if (!(r * LENS.ring >= 1)) return 0;
  const e = Math.max(Math.min(BIGGEST, r * LENS.ring), r * RIM_PULL);
  const e2 = e * e;
  const reach = rimReach(r);
  const x0 = Math.max(0, Math.floor(cx - reach));
  const x1 = Math.min(w - 1, Math.ceil(cx + reach));
  const y0 = Math.max(0, Math.floor(cy - reach));
  const y1 = Math.min(h - 1, Math.ceil(cy + reach));
  if (x0 > x1 || y0 > y1) return 0;
  // What is read: as far as the inner image reaches past the middle, from the disc's edge (never nearer than half a cell).
  const edge = Math.max(0.5, r);
  const m = Math.ceil(Math.max(reach, e2 / edge));
  const bx0 = Math.max(0, Math.floor(cx) - m);
  const bx1 = Math.min(w - 1, Math.ceil(cx) + m);
  const by0 = Math.max(0, Math.floor(cy) - m);
  const by1 = Math.min(h - 1, Math.ceil(cy) + m);
  if (bx0 > bx1 || by0 > by1) return 0;
  const bw = bx1 - bx0 + 1;
  const bh = by1 - by0 + 1;
  const need = bw * bh;
  if (copy.length < need) copy = new Uint32Array(need);
  for (let y = by0; y <= by1; y += 1) copy.set(pixels.subarray(y * w + bx0, y * w + bx1 + 1), (y - by0) * bw);
  const fadeFrom = Math.max(r, reach * (FADE_FROM / REACH));
  const fadeSpan = reach - fadeFrom;
  const reach2 = reach * reach;
  const fade2 = fadeFrom * fadeFrom;
  const r2 = edge * edge;
  let moved = 0;
  for (let y = y0; y <= y1; y += 1) {
    const dy = y + 0.5 - cy;
    const dy2 = dy * dy;
    if (dy2 >= reach2) continue;
    const half = Math.sqrt(reach2 - dy2);
    const xa = Math.max(x0, Math.floor(cx - half - 0.5));
    const xb = Math.min(x1, Math.ceil(cx + half - 0.5));
    // The disc's own cells on this row are stepped over.
    const hole = dy2 < r2 ? Math.sqrt(r2 - dy2) : 0;
    const skipFrom = hole > 0 ? Math.ceil(cx - hole - 0.5) : xb + 1;
    const skipTo = hole > 0 ? Math.floor(cx + hole - 0.5) : xb + 1;
    const row = y * w;
    for (let x = xa; x <= xb; x += 1) {
      if (x >= skipFrom && x <= skipTo) {
        x = skipTo;
        continue;
      }
      const dx = x + 0.5 - cx;
      const t2 = dx * dx + dy2;
      if (t2 >= reach2 || t2 < r2) continue;
      let k: number;
      if (t2 <= fade2) k = 1 - e2 / t2;
      else {
        const theta = Math.sqrt(t2);
        const f = (theta - fadeFrom) / fadeSpan;
        k = 1 - (e2 / t2) * (1 - f * f * (3 - 2 * f));
      }
      const fx = cx + dx * k - bx0;
      const fy = cy + dy * k - by0;
      pixels[row + x] = fx < 0 || fx >= bw || fy < 0 || fy >= bh ? 0 : copy[(fy | 0) * bw + (fx | 0)];
      moved += 1;
    }
  }
  return moved;
}
