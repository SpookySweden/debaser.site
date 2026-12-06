/**
 * TERRAIN (R1206-09, SPEC-starfield-terrain.md): real planets in STARFIELDPLUS, the same world from orbit to the surface, in
 * Luke's five stages (ORBIT, ATMOSPHERE, SKY, TERRAIN, SURFACE). What CYCLICAL OMEGA imports too (SPEC-starfield-3 D10).
 *
 * T1, THE WORLD AS DATA (this push): pure functions only, nothing on screen. A world is made from a body (`makeWorld`), its
 * height and slope read anywhere on the sphere at any footprint (`sample`), its biome there (`biomeAt`), its colours
 * (`paletteOf`). Module level holds only the shared gate and scratch (safe: one galaxy state per thread, SPEC-3); per-view
 * state comes with T2 in a `TerrainState` the `StarState` holds.
 */
export { RELIEF, OUT, fibonacci, footprintOf, kindOf, lightOf, makeWorld, radiiOf, sample, type World, type WorldKind } from './planet';
export { BIOME, BIOMES, BIOME_NAMES, CLIMATE, LAPSE, MEAN_LAT, MEAN_LON, biomeAt, climateAt, isSea, lightsCanBe, meansOf, slopeOfOut, BIOME_FOOTPRINT, type Biome, type Means } from './biome';
export { GLOWS, LAND_COLOURS, TONES, paletteOf, type Inks } from './palette';
export { GRAD, hash32, makeNoise, snoise, stream, type Noise } from './noise';

/**
 * The gate, shared by every importer in a thread (never toggled per state). Off until T2 draws anything: with it off every
 * STARFIELDPLUS picture is dot for dot as before.
 */
export const TERRAIN = { on: false };
