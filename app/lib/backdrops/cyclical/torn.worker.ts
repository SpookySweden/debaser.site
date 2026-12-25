import type { TornAsk } from './torn';
import { tornHand, type TornMade } from './torn-hand';

/** The helper thread of A GALAXY TORN BY A HOLE (see `./torn-hand.ts`): takes what is asked at once, and goes on with the making in between. */
const scope = self as unknown as { onmessage: ((e: MessageEvent<TornAsk>) => void) | null; postMessage(msg: TornMade, transfer: Transferable[]): void };
const hand = tornHand((made) => {
  const t = made.torn;
  scope.postMessage(made, t === null ? [] : [t.rho, t.turn, t.z, t.age, t.gas, t.gone, t.beside].map((list) => list.buffer as ArrayBuffer));
});
let going = false;
const goOn = (): void => {
  try {
    going = hand.goOn();
  } catch {
    going = false;
    scope.postMessage({ seed: -1, torn: null }, []);
    return;
  }
  if (going) setTimeout(goOn, 0);
};
scope.onmessage = (e) => {
  hand.take(e.data);
  if (going) return;
  going = true;
  setTimeout(goOn, 0);
};
