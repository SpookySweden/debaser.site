import { pixel, type Engine } from '../engine';
import type { OmegaState } from './dive';
import { THROUGH } from './through-switch';
import { wholeDoor } from './whole-door';
import { WHOLE } from './whole-words';

/** The way in to THE CROSSING (`through-journey.ts`). The page and the backdrop's thread run this one: OMEGA as it was, and nothing of the crossing, not even its file, unless the tab is in another line (`?through=1`) or on THE WHOLE's road (`?whole=1`), whose last stop is where the way there begins. */
type Its = typeof import('./through-journey');
let its: Its | null = null;
let coming = false;
let wanted = false;
function now(): Engine<OmegaState> {
  if (its !== null) return its.throughEngine;
  if ((THROUGH.line !== 0 || wanted) && !coming) {
    coming = true;
    void import('./through-journey').then((file) => void (its = file)).catch(() => void (THROUGH.black = false));
  }
  return wholeDoor;
}
/** In the black nothing goes on, and nothing of OMEGA is shown, while the file is on its way. */
const held = (): boolean => its === null && THROUGH.line !== 0 && THROUGH.black;

/** OMEGA as the page runs it. */
export const throughDoor: Engine<OmegaState> = {
  ...wholeDoor,
  step: (state, values, env) => {
    const engine = now();
    if (!held()) engine.step(state, values, env);
  },
  render: (state, values, pixels, palette, env) => {
    const engine = now();
    if (held()) pixels.fill(pixel(0, 0, 0));
    else engine.render(state, values, pixels, palette, env);
  },
  action: (state, name, values, env) => {
    wanted ||= name === WHOLE.on;
    now().action?.(state, name, values, env);
  },
  press: (state, x, y, values, env, move) => now().press?.(state, x, y, values, env, move),
  probe: (state, x, y, values, env) => now().probe?.(state, x, y, values, env) ?? null,
  meters: (state, values, env) => now().meters?.(state, values, env) ?? [],
  marks: (state, values, env) => now().marks?.(state, values, env),
};
