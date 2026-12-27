/**
 * TERRAIN (R1206-09, SPEC-starfield-terrain.md): real planets in STARFIELDPLUS, the same world from orbit to the surface, in
 * Luke's five stages (ORBIT, ATMOSPHERE, SKY, TERRAIN, SURFACE). What CYCLICAL OMEGA imports too (SPEC-starfield-3 D10).
 *
 * T1, THE WORLD AS DATA: pure functions. A world is made from a body (`makeWorld`), its height and slope read anywhere on
 * the sphere at any footprint (`sample`), its biome there (`biomeAt`), its colours (`paletteOf`).
 * T2, THE GLOBE (ORBIT and ATMOSPHERE): `terrainDraw` draws a world over its disc, from tiles baked in slices (`tiles.ts`),
 * with its air (`atmosphere.ts`). Everything a view keeps is in a `TerrainState` (`makeTerrainState`) the StarState holds;
 * module level holds only the shared gate and scratch (safe: one galaxy state per thread, SPEC-3).
 * T3, THE CAMERA: `timeEase` (`time.ts`), how much slower time runs close in (CYCLICAL owns the rate and its readout).
 */
export { RELIEF, OUT, fibonacci, footprintOf, kindOf, lightOf, makeWorld, radiiOf, sample, type World, type WorldKind } from './planet';
export { BIOME, BIOMES, BIOME_NAMES, CLIMATE, LAPSE, MEAN_LAT, MEAN_LON, biomeAt, climateAt, frozenAt, isSea, isSeaIce, lightsCanBe, meansOf, slopeOfOut, BIOME_FOOTPRINT, type Biome, type Means } from './biome';
export { EYE, eyeHeat, eyeMu, eyeSky, eyeWet, isEyeBody, isEyed } from './eye';
export { GLOWS, LAND_COLOURS, TONES, huedPaletteOf, paletteOf, type Inks } from './palette';
export { GRAD, hash32, makeNoise, snoise, stream, type Noise } from './noise';
export { DRAA_F, DRAA_TALL, DUNE, DUNE_CLEAR, DUNE_F, DUNE_STOSS, DUNE_TALL, dunesAt, sandOf } from './dunes';
export { CARVE_MAX, LAKE_DEPTH, RIVER_N, RIVER_SHOW, RIVER_WIDTH, bakeRiversSome, makeRiverOut, makeRivers, riverAt, type RiverNet, type RiverOut } from './rivers';
export { makeSubOut, subriverAt, type SubOut } from './subrivers';
export { DISSOLVE, FA, MOST_LEVEL, TILE, bakeSome, bakeTile, faceOf, facePoint, finest, footprintAt, makeWorldTiles, readTile, type Tile, type WorldTiles } from './tiles';
export { BAKE_HELPERS, endBakeThreads, registerBakeThreads } from './bake-thread';
export { MORPH, heightAt, levelOf } from './heights';
export { AIR_BINS, AIR_LOW, KIND_AIR, airBin, makeAir, type Air } from './atmosphere';
export { BAYER4, groundBayer, screenBayer } from './dither';
export { COVER, SKYCOVER, airDepth, lumOf, showsThrough } from './skycover';
export { RAYCAST_FROM, RAYCAST_FULL, rayLast } from './globe';
export { RAY_MOST, RAY_STEP, makeRayGrid, raycastGrid, type HeightAt, type RayGrid } from './raycast';
export { BAKE_MS, FOG_DAWN, FOG_DEEP, FOG_FP, FOG_LIT, FOG_MOST, FOG_NOON, FOG_UP, STRIDE, cloudAt, detailOf, fogOf, globeFrame, makeTerrainState, practise, terrainDraw, terrainWorld, townLight, type DrawStats, type GlobeView, type TerrainState, type Weather } from './globe';
export { WORLDS_KEPT, keepWorlds } from './let-go';
export { EASE_BOTTOM, EASE_FLOOR, EASE_FROM, terrainEase, timeEase } from './time';
export {
  CAMERA_FROM,
  CAMERA_SKY,
  DRAG_MOST,
  IDLE_AFTER,
  NOTCHES,
  awayOf,
  cameraBasis,
  cameraClimb,
  cameraDrag,
  cameraFromOrbit,
  cameraGrab,
  cameraLetGo,
  cameraPan,
  cameraSettle,
  cameraStep,
  cameraTurn,
  cameraWheel,
  notchOf,
  groundAt,
  makeCamera,
  tiltOf,
  worldBasis,
  type CameraBasis,
  type TerrainCamera,
} from './camera';

/**
 * The gate, shared by every importer in a thread (never toggled per state). Off until T2 draws anything: with it off every
 * STARFIELDPLUS picture is dot for dot as before.
 */
export const TERRAIN = { on: false };
