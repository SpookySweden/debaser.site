"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const helper_1 = require("./helper");
/**
 * Where the gas worlds' helper thread is made: the `new Worker(new URL(..., import.meta.url))` line the bundler reads lives here and nowhere else, so the checks that compile OMEGA for
 * Node never load it (`helper.ts` asks for this file only in a browser, and only with GAS WAY switched on).
 */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use; nothing in Node loads the file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
helper_1.gasThread.start = () => new Worker(new URL('./gas.worker.ts', import.meta.url));
