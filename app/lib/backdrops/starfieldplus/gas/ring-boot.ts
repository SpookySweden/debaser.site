import { ringThread } from './rings';

/** Where the near clouds' helper threads are made: the line the bundler reads lives here and nowhere else (as `boot.ts` has it for the thread that grows the air). */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use; nothing in Node loads the file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
ringThread.start = () => new Worker(new URL('./ring.worker.ts', import.meta.url));
