import { gasHand, type GasAsked, type GasMade } from './hearth-helper';

/** HEARTH's helper thread (see `./hearth-helper.ts`): takes what is asked at once, and goes on with the gas in between. */
const scope = self as unknown as { onmessage: ((e: MessageEvent<GasAsked>) => void) | null; postMessage(msg: GasMade, transfer: Transferable[]): void };
const hand = gasHand((made) => scope.postMessage(made, made.map === null ? [] : [made.map.buffer as ArrayBuffer]));
let going = false;
const goOn = (): void => {
  try {
    going = hand.goOn();
  } catch {
    going = false;
    scope.postMessage({ seed: -1, map: null }, []);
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
