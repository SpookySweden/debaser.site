/**
 * LAND FOR EVERYBODY, WHAT IT MAY HOLD, AND WHO DOESN'T GET IT. The land's squares lie in the line's own stores, each with its limit in bytes (`starfieldplus/terrain/round/kept.ts`); there is none beside them here.
 */
export const MEMORY = {
  /** Over what the page holds without the land, at the bank, the tab and the card together, all threads (MB): the aim, decided 25 December (docs/lanes/land-for-all/FEEDBACK.md, 20:11Z). `Temp/check-land-for-all.cjs`, MEMORY, holds it to that. */
  most: 1000,
  /** A machine that says it has less than this (GB; a browser tells 2, 4, 8 and no more than 8) keeps today's ground until there is a lighter land for it: with 4 there isn't 1.5 to spare. */
  least: 8,
  /** What a card has to grant: so wide a picture, so many layers of one. */
  wide: 8192,
  layers: 1024,
};
/** Cards of phones and tablets, by the names they give. */
const SMALL = /mali|adreno|powervr|apple a\d|videocore|vivante|tegra/i;
/** Whether a card can hold it, by its name and by what it grants. */
export function holds(gl: WebGL2RenderingContext): boolean {
  const told = gl.getExtension('WEBGL_debug_renderer_info');
  return !SMALL.test(String(gl.getParameter(told === null ? gl.RENDERER : told.UNMASKED_RENDERER_WEBGL))) && (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) >= MEMORY.wide && (gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS) as number) >= MEMORY.layers;
}
