import { WaterHand, type WaterAsked, type WaterMade } from './water-helper';

/** The water's own thread (see `./water-helper.ts`). */
const scope = self as unknown as { onmessage: ((e: MessageEvent<WaterAsked>) => void) | null; postMessage(m: WaterMade, give: Transferable[]): void };
const hand = new WaterHand((m, give) => scope.postMessage(m, give));
scope.onmessage = (e) => hand.take(e.data);
