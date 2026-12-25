import { makeGrower, type FromGrow, type ToGrow } from './fly-the-land-grow';

/** FLY THE LAND: a thread that grows a world's squares (`fly-the-land-grow.ts`). Only with the key. */
const scope = self as unknown as { onmessage: ((e: MessageEvent<ToGrow>) => void) | null; postMessage(m: FromGrow, over: Transferable[]): void };
// (The next square waits its turn behind the messages that have come in: a message to oneself.)
const own = new MessageChannel();
let next: (() => void) | null = null;
own.port1.onmessage = () => next?.();
const handle = makeGrower((m, over) => scope.postMessage(m, over), (run) => { next = run; own.port2.postMessage(null); });
scope.onmessage = (e) => handle(e.data);
