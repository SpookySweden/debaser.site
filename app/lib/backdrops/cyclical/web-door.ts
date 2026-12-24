import type { Engine } from '../engine';
import { omegaDoor } from './block-door';
import type { OmegaState } from './dive';
import { WEB, type WebSays } from './web-words';

/**
 * The way in to THE WEB IN DEPTH (`web-journey.ts`): today's OMEGA (`block-door.ts`), and not even a file of the web until the page says that it is wanted
 * (`JOURNEY.on`, or `?journey=1`). With it off every call goes straight through.
 */
type Far = typeof import('./web-far');
let far: Far | null = null;
let coming = false;
function fetchWeb(): void {
  if (coming || far !== null) return;
  coming = true;
  const boot = typeof Worker === 'undefined' ? null : import('./web-boot').catch(() => null);
  void Promise.all([import('./web-far'), boot])
    .then(([its]) => {
      far = its;
    })
    .catch(() => undefined)
    .finally(() => {
      coming = false;
    });
}
const now = (): Engine<OmegaState> => far?.webEngine ?? omegaDoor;

/** OMEGA as the page runs it. */
export const webDoor: Engine<OmegaState> = {
  ...omegaDoor,
  step: (state, values, env) => now().step(state, values, env),
  render: (state, values, pixels, palette, env) => now().render(state, values, pixels, palette, env),
  action: (state, name, values, env) => {
    if (far === null && name.startsWith('journey-')) {
      if (name === WEB.on) fetchWeb();
      return;
    }
    now().action?.(state, name, values, env);
  },
  press: (state, x, y, values, env, move) => now().press?.(state, x, y, values, env, move),
  probe: (state, x, y, values, env) => now().probe?.(state, x, y, values, env) ?? null,
  marks: (state, values, env) => now().marks?.(state, values, env),
};
/** What the web run on this thread says, and its end: nothing while there is none. */
export const webHere = (): WebSays | null => far?.webHere() ?? null;
export const endWebHere = (): void => far?.endWebHere();
