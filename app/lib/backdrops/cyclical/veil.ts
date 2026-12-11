/**
 * CYCLICAL OMEGA's stage veil (SPEC-starfield-3 push 3b; coordinator-1206, 2026-12-07: the stages read alike at the distance a
 * dive lands, where the frame holds one sun and the far sky, so the galaxy's own knobs have little to act on). At that distance
 * the galaxy's picture is laid over with the COSMOS's own picture, the simulation one scale up, for the two stages whose look
 * is the cosmos's and not the suns':
 *   - `unlit`: the cosmos's own dark-matter web round the dot (no suns yet: the threads are what there is);
 *   - `swallowed`: the cosmos's own black hole that took the dot, its disc and its light bent round it, drawn the way the
 *     cosmos draws its holes (`sim.ts`), not a shape of the veil's.
 * No drawn shapes: the veil is a mix of two simulations' pictures, cell by cell through the hand-over's own 4x4 dither, and only
 * where the cosmos's cell is the brighter (a sun of the galaxy's is never covered). Fading, spent and the young stages need no
 * veil: their look is the galaxy's own suns, laid by the phase layer and aged by R3.
 *
 * It fades as you roll in: whole in the open sky and rising to 0.7 of the way out, nothing from SYSTEM scale in (the stage is
 * then the real suns and holes alone). GALAXY-VIEW V3: over the last 0.3 of the pull-back it eases down to 0.4 of its share, so
 * the far end is not a zoom-2 web laid over a view about to dissolve into the cosmos's oval. Pure: no engine, no clock.
 */

/** The 4x4 ordered dither's thresholds (0 to 15), the hand-over's and the veil's. */
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** How much of the cosmos's picture the veil lets through, whole, by stage (the rest of the stages: none). */
export const VEIL: Readonly<Record<'unlit' | 'swallowed', number>> = { unlit: 0.75, swallowed: 0.95 };

/**
 * The cosmos camera's zoom for the veil's picture, put on the dot, by stage: the web wants a wide look (its threads read as
 * threads near full size; at the cosmos's deepest zoom they melt into a haze), the hole a close one (the one that took the dot,
 * filling the middle with its disc and bent light; closer still and the goo it sits in floods the frame).
 */
export const VEIL_ZOOM: Readonly<Record<'unlit' | 'swallowed', number>> = { unlit: 2, swallowed: 8 };

/** The veil's share for a stage, before the zoom's fade (0 for a stage with no veil). */
export function veilOf(stage: string): number {
  return stage === 'unlit' || stage === 'swallowed' ? VEIL[stage] : 0;
}

/**
 * How much of the veil is left at this zoom (STARFIELDPLUS's visit zoom: `far` the PULL-BACK's far end, `systemTo` where the
 * SYSTEM scale starts): 1 in the open sky (`zoom` null), falling smoothly to 0 at `systemTo`, 0 inside it; rising with the zoom to 0.7 of the way out, then easing down to `VEIL_TAIL` (0.4) at the far end (never up again).
 */
export function veilFade(zoom: number | null, far: number, systemTo: number, tail = VEIL_TAIL): number {
  if (zoom === null) return 1;
  if (!(zoom > systemTo) || !(far > systemTo)) return 0;
  const t = Math.min(1, (zoom - systemTo) / (far - systemTo));
  if (t <= VEIL_TAIL_FROM) return rise(t);
  const s = (t - VEIL_TAIL_FROM) / (1 - VEIL_TAIL_FROM);
  return rise(VEIL_TAIL_FROM) + (tail - rise(VEIL_TAIL_FROM)) * rise(s);
}

/** How far out the tail begins (0 to 1 of the way from SYSTEM scale to the far end), and the share left at the far end (GALAXY-VIEW V3: at the far end the view is about to dissolve into the cosmos's own oval, and a zoom-2 web laid over it would be a jump). */
export const VEIL_TAIL_FROM = 0.7;
export const VEIL_TAIL = 0.4;
/** An unlit galaxy's: its gas is what there is to see there, and the web's dots would drown it. */
export const UNLIT_TAIL = 0.1;
const rise = (x: number): number => x * x * (3 - 2 * x);

/** A pixel's brightness (the three channels summed: pixels are 0xAABBGGRR). */
const lightOf = (p: number): number => (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255);

/**
 * The veil mixed into `pixels` (the galaxy's picture, `w` cells a row): where the dither lets `share` (0 to 1) through, the
 * cosmos's cell of `veil` takes the galaxy's, if it is the brighter. Returns how many cells it changed.
 */
export function mixVeil(pixels: Uint32Array, veil: Uint32Array, share: number, w: number): number {
  if (!(share > 0) || veil.length !== pixels.length) return 0;
  const s = share * 16;
  const h = Math.floor(pixels.length / w);
  let changed = 0;
  for (let y = 0, i = 0; y < h; y += 1) {
    const row = (y & 3) * 4;
    for (let x = 0; x < w; x += 1, i += 1) {
      if (BAYER[row + (x & 3)] + 0.5 >= s) continue;
      const v = veil[i];
      if (lightOf(v) > lightOf(pixels[i])) {
        pixels[i] = v;
        changed += 1;
      }
    }
  }
  return changed;
}
