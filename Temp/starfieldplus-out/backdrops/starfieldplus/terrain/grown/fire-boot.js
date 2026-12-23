"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const fire_thread_1 = require("./fire-thread");
/**
 * FIRE AND TIME: where its helper's thread is made, as `../bake-boot.ts` makes the bakers' (the bundler reads this line here and nowhere else). Loaded only
 * with GROWN_FIRE on, in the thread that runs the terrain. Nothing starts until somebody comes down to a green world.
 */
// (The Node checks compile with CommonJS, where `import.meta` is an error; nothing in Node loads this file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
(0, fire_thread_1.registerFireThread)(() => new Worker(new URL('./fire-thread.worker.ts', import.meta.url)));
