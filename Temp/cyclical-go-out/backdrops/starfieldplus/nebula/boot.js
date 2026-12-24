"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const helper_1 = require("./helper");
/**
 * Where NEBULAE's helper thread is made: the `new Worker(new URL(..., import.meta.url))` line the bundler reads lives here and nowhere else, so
 * the checks that compile OMEGA for Node never load it (`live.ts` asks for this file only in a browser, and only with nebulae switched on).
 */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use; nothing in Node loads the file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
helper_1.nebulaThread.start = () => new Worker(new URL('./nebula.worker.ts', import.meta.url));
