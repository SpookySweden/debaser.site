/** THE HAND: one step of the awake land, every law in its turn. The water, what slides, and the slow ones take turns, a step each. */
import { burn } from './fire';
import { sleep, type Land } from './land';
import { runLava } from './lava';
import { slide } from './slides';
import { flowWater } from './water';
import { weather } from './weather';

export function step(L: Land): void {
  L.t += 1;
  const turn = L.t % 3;
  if (turn === 0) flowWater(L);
  else if (turn === 1) slide(L);
  else {
    runLava(L);
    if ((((L.t / 3) | 0) & 1) === 0) burn(L);
    weather(L);
    if (L.t % 63 === 2) sleep(L);
  }
}
