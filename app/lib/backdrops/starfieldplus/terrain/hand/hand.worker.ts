import { makeHand, type FromHand, type ToHand } from './helper';
import { HAND_STORE } from './store';

/** The hand's helper thread (see `./helper.ts`). */
const scope = self as unknown as { onmessage: ((e: MessageEvent<ToHand>) => void) | null; postMessage(m: FromHand, transfer: Transferable[]): void };
const handle = makeHand((m, transfer) => scope.postMessage(m, transfer), {}, HAND_STORE.of());
scope.onmessage = (e) => {
  try {
    handle(e.data);
  } catch (failure) {
    scope.postMessage({ type: 'failed', message: failure instanceof Error ? failure.message : String(failure) }, []);
  }
};
