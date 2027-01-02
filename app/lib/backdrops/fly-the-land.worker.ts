import { things } from './fly-the-land-file';
import type { Things } from './starfieldplus/terrain/round/near';

/** FLY THE LAND: a thread that makes the near things ready, once, and ends. Only with the key. It is told the file's name (or given its bytes, `land-for-all-on.ts`); null comes back if it could not. */
const scope = self as unknown as { onmessage: ((e: MessageEvent<string | ArrayBuffer>) => void) | null; postMessage(m: Things | null, over: Transferable[]): void };
scope.onmessage = (e) => {
  things(e.data).then(
    (t) => scope.postMessage(t, [t.body, ...(t.water === undefined ? [] : [t.water.body]), ...Object.values(t.cut ?? {}).flatMap((v) => (ArrayBuffer.isView(v) ? [v.buffer as ArrayBuffer] : []))]),
    () => scope.postMessage(null, []),
  );
};
