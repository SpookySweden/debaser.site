import { heavy, makeWebHelper, rested, type ToWebThread } from './web-thread';

/**
 * The web's helper thread: `web-thread.ts`'s own handler, a message in and a message out. After a heavy one it lets go of all it needed for that, and WAITS A MOMENT before the next: only between two pieces of work can the browser clear up, and one that goes from
 * piece to piece holds the last one's kernel and lists beside its own (300 MB in Chrome). Such a piece takes seconds, the moment nobody sees.
 */
const BREATH = 50;
const handle = makeWebHelper(true);
const scope = self as unknown as { onmessage: ((event: MessageEvent<ToWebThread>) => void) | null; postMessage(message: unknown, transfer: Transferable[]): void };
const waits: ToWebThread[] = [];
let breathes = false;
function next(): void {
  while (!breathes && waits.length > 0) {
    const asked = waits.shift() as ToWebThread;
    const { reply, transfer } = handle(asked);
    scope.postMessage(reply, transfer);
    if (heavy(asked)) {
      breathes = true;
      setTimeout(() => {
        breathes = false;
        next();
      }, BREATH);
    }
    if (heavy(asked) || asked.still?.leaf !== undefined || asked.still?.goes !== undefined) rested(asked);
  }
}
scope.onmessage = (event) => {
  waits.push(event.data);
  next();
};
