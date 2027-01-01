import { threadsHand, threadsParcels, type ThreadsAsked, type ThreadsMade } from './threads-hand';

/** The helper thread of the web's threads (see `./threads-helper.ts`): the next set, as it is asked. */
const scope = self as unknown as { onmessage: ((e: MessageEvent<ThreadsAsked>) => void) | null; postMessage(msg: ThreadsMade, transfer: Transferable[]): void };
const hand = threadsHand();
scope.onmessage = (e) => {
  const made = hand(e.data);
  scope.postMessage(made, threadsParcels(made));
};
