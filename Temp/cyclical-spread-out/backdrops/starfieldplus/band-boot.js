"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const band_helper_1 = require("./band-helper");
/** Where the band's helper thread is made: the line the bundler reads lives here and nowhere else, so the checks that compile OMEGA for Node never load it (`band-helper.ts` asks for this file only in a browser, and only with the near ways on). */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use; nothing in Node loads the file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
band_helper_1.bandThread.start = () => new Worker(new URL('./band.worker.ts', import.meta.url));
