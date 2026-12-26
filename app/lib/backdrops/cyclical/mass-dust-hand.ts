import { dotsBy, dustBy, type Counted, type DustAsk } from './mass-dust';

/**
 * What THE DRAWING OUT's helper thread does (`mass-dust.worker.ts`), and what is said to it and back: the dust of one picture, counted and laid in dots, by the same kernel as the picture itself has. By itself: a file the
 * worker loads must never lead to the one that starts the worker (`mass-dust-helper.ts` does, by `mass-dust-boot.ts`), or the bundler goes round for ever.
 */
/** `full`, `tones`, `dither`: as `dotsBy` has them. */
export type DustAsked = { readonly id: number; readonly ask: Omit<DustAsk, 'part' | 'parts'>; readonly full: number; readonly tones: Uint32Array; readonly dither: readonly number[]; readonly layer: Uint32Array };
/** The layer (null: it could not), and the lists that came, given back to be used again. */
export type DustMade = { readonly id: number; readonly layer: Uint32Array | null; readonly x: Float32Array; readonly y: Float32Array; readonly in: Uint8Array; readonly by: Uint8Array };
/** How much dust makes how many tones, of `full`: `dustOf`'s own sum. */
export const toneOf = (v: number, step: number, full: number): number => Math.floor(Math.min(1, v / full) * 4 + step);

export function dustHand(): (asked: DustAsked) => DustMade {
  let dust: Counted = { sum: new Float32Array(0) };
  return ({ id, ask, full, tones, dither, layer }) => {
    if (dust.sum.length !== ask.w * ask.h) dust = { sum: new Float32Array(ask.w * ask.h) };
    const made = dustBy({ ...ask, part: 0, parts: 1 }, dust) && dotsBy(dust, ask.w, ask.h, full, tones, dither, (v, step) => toneOf(v, step, full), layer);
    return { id, layer: made ? layer : null, x: ask.x, y: ask.y, in: ask.in, by: ask.by };
  };
}
