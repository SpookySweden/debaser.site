import { gulfHand, type AskGulf } from './last-gulf-gas';

/** THE LAST GULF's helper thread: a galaxy's gas is made here, once, and handed to the page in two parts (see `last-gulf-help.ts`; which this file must never import). */
const scope = self as unknown as { onmessage: ((e: MessageEvent<AskGulf>) => void) | null; postMessage(msg: unknown, transfer: Transferable[]): void };
scope.onmessage = (e) => {
  const work = gulfHand(e.data, (part) => scope.postMessage(part, [...part.surfaces.map((s) => s.dots.buffer as ArrayBuffer), ...part.knots.map((k) => k.folds.buffer as ArrayBuffer)]));
  while (work.next().done !== true);
};
