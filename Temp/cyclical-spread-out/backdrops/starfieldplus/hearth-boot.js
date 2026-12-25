"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const hearth_helper_1 = require("./hearth-helper");
/**
 * Where HEARTH's helper thread is made: the `new Worker(new URL(..., import.meta.url))` line the bundler reads lives here and nowhere else, so
 * the checks that compile OMEGA for Node never load it (`hearth-helper.ts` asks for this file only in a browser, and only with HEARTH switched on).
 */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use; nothing in Node loads the file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
hearth_helper_1.hearthThread.start = () => new Worker(new URL('./hearth.worker.ts', import.meta.url));
