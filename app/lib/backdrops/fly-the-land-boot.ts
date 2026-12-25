/**
 * FLY THE LAND: where its threads are started, all in one place. (The `new Worker(new URL(...))` lines the bundler reads live here and in the two files named here, and nowhere else, so that no check that compiles the rest for Node meets `import.meta`.)
 */
export { startLand } from './starfieldplus/terrain/round/land-boot';
export { startDead } from './starfieldplus/terrain/round/dead-land-boot';
export { startGrower as startRecord } from './starfieldplus/terrain/grown/record-boot';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
export const startThings = (): Worker => new Worker(new URL('./fly-the-land.worker.ts', import.meta.url));
