import { foldsThread } from './folds-helper';

/** Where the folds' helper thread is made: the line the bundler reads lives here and nowhere else, so the checks that compile OMEGA for Node never load it (`folds-helper.ts` asks for this file only in a browser, and only with the way into a galaxy on). */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use; nothing in Node loads the file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
foldsThread.start = () => new Worker(new URL('./folds.worker.ts', import.meta.url));
