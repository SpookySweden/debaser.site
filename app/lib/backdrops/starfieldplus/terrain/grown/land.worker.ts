import { makeLandHelper } from './helper';

/** A helper thread that bakes tiles and grows land (`helper.ts`). It takes the place of `../bake-thread.worker.ts` only while `GROWN.rain` is on. */
const scope = self as unknown as { onmessage: ((e: MessageEvent) => void) | null; postMessage(msg: unknown, transfer: Transferable[]): void };
// (The rest of a piece waits its turn behind the messages that have come in: a message to oneself.)
const own = new MessageChannel();
let next: (() => void) | null = null;
own.port1.onmessage = () => next?.();
const handle = makeLandHelper((msg, transfer) => scope.postMessage(msg, transfer), (run) => {
  next = run;
  own.port2.postMessage(null);
});
scope.onmessage = (e) => handle(e.data);
