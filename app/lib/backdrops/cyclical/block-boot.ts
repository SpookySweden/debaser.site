import { registerBlockThread } from './block-thread';

/**
 * Where the block's helper thread is made (`block-thread.ts`). Loaded with the block, in the thread that runs OMEGA (the
 * backdrop's worker, or the page), once its switch is on: `block-door.ts`.
 */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use; nothing in Node loads this file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
registerBlockThread(() => new Worker(new URL('./block.worker.ts', import.meta.url)));
