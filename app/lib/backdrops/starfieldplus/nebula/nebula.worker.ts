import { makeHelper, type ToHelper } from './helper';

/** NEBULAE's helper thread (see `./helper.ts`): takes what is asked at once, and goes on with a cloud's making in between. */
const scope = self as unknown as { onmessage: ((e: MessageEvent<ToHelper>) => void) | null; postMessage(msg: unknown, transfer: Transferable[]): void };
const helper = makeHelper((msg, transfer) => scope.postMessage(msg, transfer), () => performance.now());
let going = false;
const guard = (work: () => void): void => {
  try {
    work();
  } catch (e) {
    scope.postMessage({ type: 'failed', why: e instanceof Error ? `${e.message} ${e.stack?.split('\n')[1]?.trim() ?? ''}` : String(e) }, []);
  }
};
const goOn = (): void => {
  going = helper.more();
  if (!going) return;
  guard(() => helper.goOn());
  // (A breath between pieces: the page draws more slowly while this works.)
  setTimeout(goOn, 8);
};
scope.onmessage = (e) => {
  guard(() => helper.take(e.data));
  if (!going) goOn();
};
