import type { Engine } from '../engine';
import { omegaDoor } from './block-door';
import type { OmegaState } from './dive';
import { WHOLE } from './whole-words';

/**
 * The way in to THE WHOLE (`whole-journey.ts`). The page and the backdrop's thread run this one: OMEGA as it was, and nothing of the whole, not even its file, until the page says that it is wanted (`WHOLE.on`, only with `?whole=1`).
 */
type Its = typeof import('./whole-journey');
let its: Its | null = null;
let coming = false;
function fetchWhole(): void {
  if (coming || its !== null) return;
  coming = true;
  // (Where its helper thread is made. Where there are no threads to be had, as in the Node checks, there is none to make.)
  const boot = typeof Worker === 'undefined' ? null : import('./whole-boot');
  void Promise.all([import('./whole-journey'), boot])
    .then(([file]) => void (its = file))
    .catch(() => undefined)
    .finally(() => void (coming = false));
}
const now = (): Engine<OmegaState> => its?.wholeEngine ?? omegaDoor;

/** OMEGA as the page runs it. */
export const wholeDoor: Engine<OmegaState> = {
  ...omegaDoor,
  step: (state, values, env) => now().step(state, values, env),
  render: (state, values, pixels, palette, env) => now().render(state, values, pixels, palette, env),
  action: (state, name, values, env) => {
    if (name === WHOLE.on) return fetchWhole();
    now().action?.(state, name, values, env);
  },
  press: (state, x, y, values, env, move) => now().press?.(state, x, y, values, env, move),
  probe: (state, x, y, values, env) => now().probe?.(state, x, y, values, env) ?? null,
  meters: (state, values, env) => now().meters?.(state, values, env) ?? [],
  marks: (state, values, env) => now().marks?.(state, values, env),
};
