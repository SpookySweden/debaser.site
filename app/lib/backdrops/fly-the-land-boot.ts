import type { LandThread } from './starfieldplus/terrain/round/land-helper';

/**
 * FLY THE LAND: where its threads are started. (The `new Worker(new URL(...))` lines the bundler reads live here and in `land-boot.ts` and nowhere else, so that no check that compiles the rest for Node meets `import.meta`.)
 */
export { startLand } from './starfieldplus/terrain/round/land-boot';
export type { LandThread };
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
export const startGrower = (): Worker => new Worker(new URL('./fly-the-land.worker.ts', import.meta.url));
