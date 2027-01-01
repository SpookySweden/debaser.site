import { threadsThread } from './threads-helper';

/**
 * Where the helper thread of the web's threads is made: the `new Worker(new URL(..., import.meta.url))` line the bundler reads lives here and nowhere else, so the checks that compile OMEGA for Node never load it
 * (`threads-helper.ts` asks for this file only in a browser, and only once there is a web to draw).
 */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use; nothing in Node loads the file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
threadsThread.start = () => new Worker(new URL('./threads.worker.ts', import.meta.url));
