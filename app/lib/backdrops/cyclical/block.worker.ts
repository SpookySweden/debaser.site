import { makeBlockHelper, type ToBlockThread } from './block-thread';

/** The block's helper thread: `block-thread.ts`'s own handler, a message in and a message out. */
const handle = makeBlockHelper();
const scope = self as unknown as { onmessage: ((event: MessageEvent<ToBlockThread>) => void) | null; postMessage(message: unknown, transfer: Transferable[]): void };
scope.onmessage = (event) => {
  const { reply, transfer } = handle(event.data);
  scope.postMessage(reply, transfer);
};
