import { mix, type EngineEnv, type Palette } from '../engine';
import type { OmegaState } from './dive';
import type { Way } from './toward-way';

/** FROM THE ROPE TO ONE GALAXY, what lies between the map and the galaxy, laid into the picture. NOTHING YET BUT A PLAIN MARK: four cells about the galaxy, that this is where it goes (`PANE.mark`). */
export const PANE = { mark: true };
export function towardPane(pixels: Uint32Array, state: OmegaState, env: EngineEnv, palette: Palette, way: Way): void {
  if (!PANE.mark) return;
  const { w, h } = env;
  const r = Math.round(way.cells) + 4;
  const ground = state.cosmos.ground === 0 ? 0xff000000 : state.cosmos.ground;
  const ink = mix(ground, palette['moon-ink'], 0.6);
  for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
    const [x, y] = [Math.round(way.centre.x) + dx, Math.round(way.centre.y) + dy];
    if (x >= 0 && y >= 0 && x < w && y < h) pixels[y * w + x] = ink;
  }
}
