"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nearly = exports.NEAR_WAYS = void 0;
/**
 * THE NEAR WAYS: what lies between a galaxy's suns and a world's first air. ONE switch, `NEAR_WAYS.on`, off: every picture as it was. Each part has its own beside it, for looking at it alone.
 * Its files: `world-way.ts` (one roll is one roll: the way to a world by the wheel, and by a click), `long-roll.ts` (a longer roll where nothing is near), `one-light.ts` (the sun ahead, the suns that pass), `sky-band.ts` (the galaxy's band all round), `system-dust.ts` (the dust of the worlds' plane), `own-ink.ts` (one colour, near and far). Its brief: `docs/lanes/near-ways/`.
 */
exports.NEAR_WAYS = {
    on: false,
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
};
/** Whether a part of it is on. */
const nearly = (part) => exports.NEAR_WAYS.on && exports.NEAR_WAYS[part];
exports.nearly = nearly;
