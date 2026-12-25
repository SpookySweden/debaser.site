import { registerWebThread } from './web-thread';

/** Where the web's helper thread is made. Fetched with it, once its switch is on: `web-door.ts`. */
// (The Node checks compile with CommonJS, where `import.meta` is an error they cannot use; nothing in Node loads this file.)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore TS1343
registerWebThread(() => new Worker(new URL('./web.worker.ts', import.meta.url)));
