import { dustHand, type DustAsked, type DustMade } from './mass-dust-hand';

/** THE DRAWING OUT's helper thread (see `./mass-dust-hand.ts`): a picture's dust at a time, as it is asked. */
const scope = self as unknown as { onmessage: ((e: MessageEvent<DustAsked>) => void) | null; postMessage(msg: DustMade, transfer: Transferable[]): void };
const hand = dustHand();
scope.onmessage = (e) => {
  const made = hand(e.data);
  scope.postMessage(made, [made.x.buffer, made.y.buffer, made.in.buffer, made.by.buffer, ...(made.layer === null ? [] : [made.layer.buffer])] as ArrayBuffer[]);
};
