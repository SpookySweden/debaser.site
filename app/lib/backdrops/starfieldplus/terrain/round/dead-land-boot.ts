import type { DeadThread } from './dead-land';

/** LAND WITHOUT WATER: where its helper's thread is started, the one line the bundler reads (as `land-boot.ts` has it), so that no check that compiles the rest for Node loads it. */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
export const startDead = (): DeadThread => new Worker(new URL('./dead-land.worker.ts', import.meta.url)) as unknown as DeadThread;
