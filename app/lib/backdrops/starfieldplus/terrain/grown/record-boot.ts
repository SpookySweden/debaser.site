import { COUNTRY_NAME, COUNTRY_ON } from '../round/country-switch';
import type { RecordThread } from './record-live';

/**
 * THE RECORD, ALIVE: where a helper that grows land is started for the new ground. The `new Worker(new URL(...))` line the bundler reads stands here and nowhere else (as `boot.ts` has it), so that no check that compiles the rest for Node loads it.
 * Whoever draws the new ground gives it on: `new RecordLand(world, shares, files, startGrower)`.
 */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
export const startGrower = (): RecordThread => (COUNTRY_ON ? new Worker(new URL('./land.worker.ts', import.meta.url), { name: COUNTRY_NAME }) : new Worker(new URL('./land.worker.ts', import.meta.url))) as unknown as RecordThread;
