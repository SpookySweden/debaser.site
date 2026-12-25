import { registerLifeThread } from './life-thread';

/** Where the helper thread of THE LIFE OF THE SHAPE is made. Fetched with it, once its key is on: `web-door.ts`. */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use; nothing in Node loads this file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
registerLifeThread(() => new Worker(new URL('./life.worker.ts', import.meta.url)));
