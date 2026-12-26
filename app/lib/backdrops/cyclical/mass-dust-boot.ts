import { dustThread } from './mass-dust-helper';

/**
 * Where THE DRAWING OUT's helper thread is made: the `new Worker(new URL(..., import.meta.url))` line the bundler reads lives here and nowhere else, so
 * the checks that compile OMEGA for Node never load it (`mass-dust-helper.ts` asks for this file only in a browser, and only once the ending is drawn out).
 */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use; nothing in Node loads the file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
dustThread.start = () => new Worker(new URL('./mass-dust.worker.ts', import.meta.url));
