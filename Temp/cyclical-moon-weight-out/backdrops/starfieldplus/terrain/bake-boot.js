"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const bake_thread_1 = require("./bake-thread");
/**
 * TERRAIN BAKE2: where the bake helpers' thread is made. The `new Worker(new URL(..., import.meta.url))` line the bundler reads
 * lives here and nowhere else, so the checks that compile the terrain for Node never load this file (`backdrop.worker.ts` asks
 * for it only inside a real worker, and `app/BackdropThreads.tsx` for the page's own engine). Loaded in the thread that runs
 * the terrain (the backdrop's worker, or the page), it registers the helper; nothing starts until a tile is wanted.
 */
// (The Node checks compile this file with CommonJS, where `import.meta` is an error they cannot use; nothing in Node loads the file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
(0, bake_thread_1.registerBakeThreads)({ bake: () => new Worker(new URL('./bake-thread.worker.ts', import.meta.url)) });
