"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const block_thread_1 = require("./block-thread");
/**
 * Where the block's helper thread is made (`block-thread.ts`). Loaded in the thread that runs OMEGA (the backdrop's worker, or the
 * page); nothing starts until the block's switch is on.
 */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use; nothing in Node loads this file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
(0, block_thread_1.registerBlockThread)(() => new Worker(new URL('./block.worker.ts', import.meta.url)));
