import { CloudsHand, type CloudsAsked, type CloudsMade } from './clouds-helper';

/** The clouds' own thread (see `./clouds-helper.ts`). */
const scope = self as unknown as { onmessage: ((e: MessageEvent<CloudsAsked>) => void) | null; postMessage(m: CloudsMade, give: Transferable[]): void };
const hand = new CloudsHand((m, give) => scope.postMessage(m, give));
scope.onmessage = (e) => hand.take(e.data);
