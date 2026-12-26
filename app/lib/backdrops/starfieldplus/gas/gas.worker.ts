import { gasHand, type GasAsked, type GasHeld, type GasMade, movesOf } from './hand';

/** The gas worlds' helper thread (see `./hand.ts`): takes what is asked at once, and goes on growing in between. */
const scope = self as unknown as { onmessage: ((e: MessageEvent<GasAsked | GasHeld | null>) => void) | null; postMessage(msg: GasMade, transfer: Transferable[]): void };
const say = (made: GasMade): void => scope.postMessage(made, movesOf(made)), hand = gasHand(say, say);
let going = false;
/** How long it works between two looks at what is asked (ms): each look costs it some four of standing still. */
const STRETCH = 40;
const goOn = (): void => {
  try {
    const till = performance.now() + STRETCH;
    do going = hand.goOn(); while (going && performance.now() < till);
  } catch {
    going = false;
    scope.postMessage({ key: '', air: null, whole: null }, []);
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
