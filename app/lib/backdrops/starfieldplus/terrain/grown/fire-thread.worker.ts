import { readGrownLand } from './fire-grown';
import { makePastHelper, type ToPast } from './fire-thread';

readGrownLand();

/** FIRE AND TIME's helper thread: the land's past (see `./fire-thread.ts`). */
const scope = self as unknown as { onmessage: ((e: MessageEvent<ToPast>) => void) | null; postMessage(msg: unknown, transfer: Transferable[]): void };
const handle = makePastHelper((msg, transfer) => scope.postMessage(msg, transfer));
scope.onmessage = (e) => handle(e.data);
