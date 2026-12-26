/**
 * THE CLOUDS' HELPER: a thread of its own that makes their maps (`clouds.ts` makeMap) out of the very climate and the very pattern today's clouds are drawn from (`../globe.ts` cloudAt, detailOf), one map at a time. Here the thread's side; `clouds.worker.ts` is only its door,
 * `weather-hand.ts` the page's side.
 */
import { cloudAt, detailOf } from '../globe';
import type { World } from '../planet';
import { lumps, makeMap, type Broad, type CloudMap, type Sky } from './clouds';
import type { Three } from './squares';

/** What the thread is told: whose weather, once; then map after map. */
export type CloudsAsked = { world: World; broad: Broad } | { layer: number; middle: Three; sky: Omit<Sky, 'detail'> };
/** What it says: the lumps' picture first, then map after map. */
export type CloudsMade = { lumps: Uint8Array } | { map: CloudMap };

export class CloudsHand {
  private its: { seed: number; broad: Broad; detail: Float32Array; picture: Uint8Array } | null = null;
  constructor(private readonly say: (m: CloudsMade, give: Transferable[]) => void) {}
  take(m: CloudsAsked): void {
    if ('world' in m) { const picture = lumps(); this.its = { seed: m.world.seed, broad: m.broad, detail: detailOf(m.world), picture }; const own = picture.slice(); this.say({ lumps: own }, [own.buffer]); return; }
    const { its } = this; if (its === null) return;
    const map = makeMap(cloudAt, { layer: m.layer, middle: m.middle, sky: { ...m.sky, detail: its.detail }, seed: its.seed, broad: its.broad }, its.picture);
    this.say({ map }, [map.map.buffer, map.free.buffer]);
  }
}
