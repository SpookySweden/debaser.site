import { DeadHand, type ToDead } from './dead-land';

/** A helper that makes squares of a world without water (`dead-land.ts`): one name, one square. */
const scope = self as unknown as { onmessage: ((e: MessageEvent<ToDead>) => void) | null; postMessage(m: unknown, give: Transferable[]): void };
const hand = new DeadHand((m, give) => scope.postMessage(m, give));
scope.onmessage = (e) => hand.hear(e.data);
