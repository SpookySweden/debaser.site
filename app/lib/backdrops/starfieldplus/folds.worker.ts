import { foldsTable } from './nebula/folds';

/** The folds' helper thread (see `./folds-helper.ts`): asked once, it makes the block, hands it over and is ended. */
const scope = self as unknown as { onmessage: (() => void) | null; postMessage(msg: Uint8Array, transfer: Transferable[]): void };
scope.onmessage = () => {
  const folds = foldsTable();
  scope.postMessage(folds, [folds.buffer as ArrayBuffer]);
};
