/**
 * THE NEAR WAYS: what lies between a galaxy's suns and a world's first air. ONE switch, `NEAR_WAYS.on`, which GALAXIES THAT LIVE turns: off, every picture as it was. Each part has its own beside it, for looking at it alone.
 * Its files: `world-way.ts` (one roll is one roll: the way to a world by the wheel, and by a click), `long-roll.ts` (a longer roll where nothing is near), `one-light.ts` (the sun ahead, the suns that pass), `sky-band.ts` (the galaxy's band all round), `system-dust.ts` (the dust of the worlds' plane), `own-ink.ts` (one colour, near and far). Its brief: `docs/lanes/near-ways/`.
 */
import { GALAXIES_LIVE } from '../cyclical/galaxies-switch';

export const NEAR_WAYS = {
  /** On with GALAXIES THAT LIVE (`?galaxies=1`), with the way into a galaxy (`arms.ts`), and never without; a check or a bench says for itself (`on = `). */
  asked: null as boolean | null,
  get on(): boolean {
    return this.asked ?? GALAXIES_LIVE.on;
  },
  set on(asked: boolean) {
    this.asked = asked;
  },
  /** 1: a world is followed from where one is, one roll nearer, and rolled out of the same way. */
  way: true,
  /** 2: one light ahead: a sun gone to is a hard point with rays, larger with every roll. */
  light: true,
  /** 2: the galaxy one is in as the band of a night sky, all round. */
  band: true,
  /** 2: ...and it comes in by just so much as the galaxy's own drawing goes, some rolls before the gulf: no dark roll between the two. */
  seam: true,
  /** 2: the suns that pass on the way through the gulf. */
  pass: true,
  /** 5: where nothing is near a roll carries farther. (No hand has tried it yet.) */
  long: true,
  /** 4: a world far off is the mean of its own near disc. */
  colour: true,
  /** 3: the dust in the plane its worlds go round in. */
  dust: true,
  /** The third round: on the way to a world round to its day side while it is a point, and time slowed near it. Off: it changes the day at a world, which is past the way in, so it waits for its own word. */
  day: false as boolean,
};
/** Whether a part of it is on. */
export const nearly = (part: 'way' | 'light' | 'band' | 'pass' | 'dust' | 'colour' | 'long' | 'seam' | 'day'): boolean => NEAR_WAYS.on && NEAR_WAYS[part];
