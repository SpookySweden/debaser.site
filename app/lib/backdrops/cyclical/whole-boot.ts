import { wholeThread } from './whole-body';

/** Where THE WHOLE's helper thread is made (`whole-body.ts`): the line the bundler reads lives here and nowhere else, so the checks that compile OMEGA for Node never load it (`whole-door.ts` asks for this file only in a browser). */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use; nothing in Node loads the file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
wholeThread.start = () => new Worker(new URL('./whole.worker.ts', import.meta.url));
