import { pixel, type Palette } from '../engine';
import { along, eyeOf, SEEING, type LayerId } from '../seeing/layers';
import { HEATED } from './one-hole';

/**
 * ONE BLACK HOLE's rings in FOUR WAYS OF SEEING. Of a ring's star one thing is known, its heat (0 to 1), and each view reads it in its own way: HEAT by its own run from cool to hot; GASES by which gas glows
 * at it, sulphur the coolest, hydrogen, and oxygen the hottest, passing over from one to the next. In every other view it glows as `one-hole.ts` has it. (WEIGHT has no light at all.)
 */
/** How bright the coolest is in GASES, against the hottest: a hungry ring is a dull one there too. */
const COOLEST = 0.5;
const KEPT = new WeakMap<Palette, Partial<Record<LayerId, Uint32Array>>>();
/** The run of heat for this view, in 65 even steps, as `heated` reads it. */
export function heatsOf(layer: LayerId | 'off', palette: Palette): Uint32Array {
  if (layer !== 'heat' && layer !== 'gases') return HEATED.natural;
  let of = KEPT.get(palette);
  if (of === undefined) KEPT.set(palette, (of = {}));
  const eye = eyeOf(layer, palette);
  const run = layer === 'heat' ? eye.scale : [eye.sulphur, eye.hydrogen, eye.oxygen];
  return (of[layer] ??= Uint32Array.from({ length: HEATED.natural.length }, (_, n) => {
    const v = n / (HEATED.natural.length - 1);
    const much = 255 * (layer === 'heat' ? 1 : COOLEST + (1 - COOLEST) * v);
    const [r, g, b] = along(run, v);
    return pixel(Math.round(r * much), Math.round(g * much), Math.round(b * much));
  }));
}
/** Every ring drawn from now on glows as this picture's view has it. */
export function seeRings(palette: Palette): void {
  HEATED.now = heatsOf(SEEING.layer, palette);
}
