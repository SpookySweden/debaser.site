import { makeSafeHelper, type ToBake } from './bake-thread';

/** A bake helper thread (BAKE2): bakes the tiles the terrain sends it with the very same `bakeTile` (see `./bake-thread.ts`). */
const handle = makeSafeHelper();
const scope = self as unknown as { onmessage: ((e: MessageEvent<ToBake>) => void) | null; postMessage(msg: unknown, transfer: Transferable[]): void };
scope.onmessage = (e) => {
  const out = handle(e.data);
  if (out !== null) scope.postMessage(out.reply, out.transfer);
};
