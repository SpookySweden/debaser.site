import { COUNTRY_NAME, COUNTRY_ON } from './country-switch';
import type { LandThread } from './land-helper';
import type { Thread } from './water-helper';

/**
 * CHOOSING THE LAND: where a helper's thread is started. The `new Worker(new URL(...))` line the bundler reads lives here and nowhere else (as `../bake-boot.ts` has it), so that no check that compiles the drawer for Node loads it.
 * Whoever draws the land gives it to the drawer: `round.helpers = new LandHelpers(source, startLand)`.
 */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
export const startLand = (): LandThread => (COUNTRY_ON ? new Worker(new URL('./land-helper.worker.ts', import.meta.url), { name: COUNTRY_NAME }) : new Worker(new URL('./land-helper.worker.ts', import.meta.url))) as unknown as LandThread;
/** ...and the water's, once somebody has raised a rock (`water-helper.ts`): `new WaterThread(hand, river, startWater).on()`. */
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
export const startWater = (): Thread => (COUNTRY_ON ? new Worker(new URL('./water-helper.worker.ts', import.meta.url), { name: COUNTRY_NAME }) : new Worker(new URL('./water-helper.worker.ts', import.meta.url))) as unknown as Thread;
