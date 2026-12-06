/**
 * TERRAIN (R1206-09, SPEC-starfield-terrain.md): real planets in STARFIELDPLUS, the same world from orbit to the surface, in
 * Luke's five stages (ORBIT, ATMOSPHERE, SKY, TERRAIN, SURFACE). What CYCLICAL OMEGA imports too (SPEC-starfield-3 D10).
 *
 * T1, THE WORLD AS DATA: pure functions. A world is made from a body (`makeWorld`), its height and slope read anywhere on
 * the sphere at any footprint (`sample`), its biome there (`biomeAt`), its colours (`paletteOf`).
 * T2, THE GLOBE (ORBIT and ATMOSPHERE): `terrainDraw` draws a world over its disc, from tiles baked in slices (`tiles.ts`),
 * with its air (`atmosphere.ts`). Everything a view keeps is in a `TerrainState` (`makeTerrainState`) the StarState holds;
 * module level holds only the shared gate and scratch (safe: one galaxy state per thread, SPEC-3).
 */
export { RELIEF, OUT, fibonacci, footprintOf, kindOf, lightOf, makeWorld, radiiOf, sample, type World, type WorldKind } from './planet';
export { BIOME, BIOMES, BIOME_NAMES, CLIMATE, LAPSE, MEAN_LAT, MEAN_LON, biomeAt, climateAt, isSea, lightsCanBe, meansOf, slopeOfOut, BIOME_FOOTPRINT, type Biome, type Means } from './biome';
export { GLOWS, LAND_COLOURS, TONES, paletteOf, type Inks } from './palette';
export { GRAD, hash32, makeNoise, snoise, stream, type Noise } from './noise';
export { DISSOLVE, FA, MOST_LEVEL, TILE, bakeSome, bakeTile, faceOf, facePoint, finest, footprintAt, makeWorldTiles, readTile, type Tile, type WorldTiles } from './tiles';
export { AIR_BINS, AIR_LOW, airBin, makeAir, type Air } from './atmosphere';
export { BAYER4, groundBayer, screenBayer } from './dither';
export { BAKE_MS, STRIDE, makeTerrainState, terrainDraw, terrainWorld, type DrawStats, type GlobeView, type TerrainState, type Weather } from './globe';

/**
 * The gate, shared by every importer in a thread (never toggled per state). Off until T2 draws anything: with it off every
 * STARFIELDPLUS picture is dot for dot as before.
 */
export const TERRAIN = { on: false };
