import { makeSafeHelper, type ToBake } from './bake-thread';

/** A bake helper thread (BAKE2): bakes the tiles the terrain sends it with the very same `bakeTile` (see `./bake-thread.ts`). */
const scope = self as unknown as { onmessage: ((e: MessageEvent<ToBake>) => void) | null; postMessage(msg: unknown, transfer: Transferable[]): void };
// (The one that cuts nets has more to say than one answer to each word: ground-net.ts.)
const handle = makeSafeHelper((reply, transfer) => scope.postMessage(reply, transfer));
scope.onmessage = (e) => {
  const out = handle(e.data);
  if (out !== null) scope.postMessage(out.reply, out.transfer);
};
