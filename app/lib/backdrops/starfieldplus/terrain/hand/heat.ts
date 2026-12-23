/** THE HAND: how warm a place is, in sixteenths of a degree: as it was before any hand, what fire, lava and frost added, and 1.4 degrees less for every unit sheet it was raised. (`used`: the height the air has grown used to: a heap just poured wears no snow.) */
import type { Land } from './land';

export const heatAt = (L: Land, i: number): number => L.cold0[i] + L.warm[i] - (((L.used[i] - L.bed0[i]) * 22) >> 10);
/** Water boils off. */
export const BOILS = 1600;
