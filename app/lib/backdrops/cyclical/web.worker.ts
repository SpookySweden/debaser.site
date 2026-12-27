import { makeWebHelper, type ToWebThread } from './web-thread';

/** The web's helper thread: `web-thread.ts`'s own handler, a message in and a message out. */
const handle = makeWebHelper(true);
const scope = self as unknown as { onmessage: ((event: MessageEvent<ToWebThread>) => void) | null; postMessage(message: unknown, transfer: Transferable[]): void };
scope.onmessage = (event) => {
  const { reply, transfer } = handle(event.data);
  scope.postMessage(reply, transfer);
};
