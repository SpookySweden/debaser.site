import { tornThread } from './torn-helper';

/**
 * Where the helper thread of A GALAXY TORN BY A HOLE is made: the `new Worker(new URL(..., import.meta.url))` line the bundler reads lives here and
 * nowhere else, so the checks that compile OMEGA for Node never load it (`torn-helper.ts` asks for this file only in a browser, and only with TORN on).
 */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use; nothing in Node loads the file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
tornThread.start = () => new Worker(new URL('./torn.worker.ts', import.meta.url));
