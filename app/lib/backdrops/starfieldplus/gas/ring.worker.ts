import { type RingAsked, type RingMade, type RingWorld, ringHand } from './ring-hand';

/** One of the two helper threads of the near clouds (see `./ring-hand.ts`). */
const scope = self as unknown as { onmessage: ((e: MessageEvent<RingWorld | RingAsked>) => void) | null; postMessage(msg: RingMade, transfer: Transferable[]): void };
const take = ringHand((made) => scope.postMessage(made, made.room === null ? [] : [made.room]));
scope.onmessage = (e) => take(e.data);
