/**
 * THE NEAR WAYS: what lies between a galaxy's suns and a world's first air. ONE switch, `NEAR_WAYS.on`, off: every picture as it was. Each part has its own beside it, for looking at it alone.
 * Its files: `world-way.ts` (one roll is one roll: the way to a world by the wheel, and by a click), `system-dust.ts` (the dust of the worlds' plane). Its brief: `docs/lanes/near-ways/`.
 */
export const NEAR_WAYS = {
  on: false as boolean,
  /** 1: a world is followed from where one is, one roll nearer, and rolled out of the same way. */
  way: true,
  /** 3: the dust in the plane its worlds go round in. */
  dust: true,
};
/** Whether a part of it is on. */
export const nearly = (part: 'way' | 'dust'): boolean => NEAR_WAYS.on && NEAR_WAYS[part];
