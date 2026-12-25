import { type RowsAsked, type RowsMade, type RowsWorld, rowsHand } from './rows-hand';

/** The helper thread of a gas world's windows (see `./rows-hand.ts`). */
const scope = self as unknown as { onmessage: ((e: MessageEvent<RowsWorld | RowsAsked>) => void) | null; postMessage(msg: RowsMade, transfer: Transferable[]): void };
const take = rowsHand((made) => scope.postMessage(made, made.room === null ? [] : [made.room]));
scope.onmessage = (e) => take(e.data);
