import { makeLifeHelper, type ToLife } from './life-thread';

/** The helper thread of THE LIFE OF THE SHAPE: `life-thread.ts`'s own handler, a message in and a message out. */
const handle = makeLifeHelper(true);
const scope = self as unknown as { onmessage: ((event: MessageEvent<ToLife>) => void) | null; postMessage(message: unknown, transfer: Transferable[]): void };
scope.onmessage = (event) => {
  const { reply, transfer } = handle(event.data);
  scope.postMessage(reply, transfer);
};
