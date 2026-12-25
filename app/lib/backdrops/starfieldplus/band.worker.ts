import { type SkyAsked, type SkyMade, skyHand } from './band-hand';

/** The band's helper thread (see `./band-hand.ts`): takes what is asked at once, and goes on with it in between. */
const scope = self as unknown as { onmessage: ((e: MessageEvent<SkyAsked>) => void) | null; postMessage(msg: SkyMade, transfer: Transferable[]): void };
const hand = skyHand((made) => scope.postMessage(made, made.sky === null ? [] : [made.sky.old, made.sky.young, made.sky.veil, ...made.sky.grains].map((one) => one.buffer as ArrayBuffer)), () => performance.now());
let [going, last] = [false, -1];
const goOn = (): void => {
  try {
    going = hand.goOn();
  } catch {
    going = false;
    scope.postMessage({ id: last, sky: null }, []);
    return;
  }
  if (going) setTimeout(goOn, 0);
};
scope.onmessage = (e) => {
  last = e.data.id;
  hand.take(e.data);
  if (going) return;
  going = true;
  setTimeout(goOn, 0);
};
