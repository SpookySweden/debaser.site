import type { Engine } from '../engine';
import { omegaDoor } from './block-door';
import type { OmegaState } from './dive';
import { charted } from './survey';
import { towardSaid } from './toward-door';
import { underSaid, underStep, underWide, wideAsked } from './under-door';
import { widthSaid } from './map-width';
import { HOUR, ROLL, WEB, type WebSays } from './web-words';

/**
 * The way in to THE WEB IN DEPTH (`web-journey.ts`): today's OMEGA (`block-door.ts`), and not even a file of the web until the page says that it is wanted
 * (`JOURNEY.on`, or `?journey=1`). With it off every call goes straight through.
 *
 * And the way on PAST THE WHOLE MAP (`out-journey.ts`, `JOURNEY.out`): wanted, its files are fetched once the chart has stood for a second, or at the roll itself; never before, and never for whoever has it off.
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
type Outs = typeof import('./out-far');
let outs: Outs | null = null;
/** Whether the way out is wanted; steps the chart has stood; and whether one rolled on before its files were there. */
const OUT = { wanted: false, coming: false, stood: 0, rolled: false };
/** The chart has stood this long (steps) before its files are fetched; and before a roll goes on past it: so a hand that rolled out to the map in one go stops there. */
const STOOD = { fetch: 60, roll: 24 };
function fetchOut(): void {
  if (OUT.coming || outs !== null) return;
  OUT.coming = true;
  const boot = typeof Worker === 'undefined' ? null : import('./web-boot').catch(() => null);
  void Promise.all([import('./out-far'), boot])
    .then(([its]) => {
      outs = its;
    })
    .catch(() => undefined)
    .finally(() => {
      OUT.coming = false;
    });
}
/** The part of the hour there is a web in. */
const inHour = (state: OmegaState): boolean => state.cosmos.rails.f * 60 >= HOUR.from && state.cosmos.rails.f * 60 <= HOUR.to;
const isRoll = (name: string): boolean => name === 'wheel-out' || name === 'zoom-out';

const now = (): Engine<OmegaState> => far?.webEngine ?? (OUT.wanted ? outs?.outEngine : undefined) ?? omegaDoor;

/** OMEGA as the page runs it. */
export const webDoor: Engine<OmegaState> = {
  ...omegaDoor,
  step: (state, values, env) => {
    underStep();
    if (OUT.wanted) {
      OUT.stood = charted(state) ? OUT.stood + 1 : 0;
      // (One cloth: what lies outside is made before anybody rolls out, and so are its files there.)
      if ((OUT.stood >= STOOD.fetch || wideAsked()) && inHour(state)) fetchOut();
      if (OUT.rolled && outs !== null) {
        OUT.rolled = false;
        if (charted(state)) now().action?.(state, 'zoom-out', values, env);
      }
    }
    now().step(state, values, env);
  },
  render: (state, values, pixels, palette, env) => now().render(state, values, pixels, palette, env),
  action: (state, name, values, env) => {
    widthSaid(name);
    if (underSaid(name) || towardSaid(name)) return;
    if (name === ROLL.on) {
      OUT.wanted = true;
      underWide(true);
      if (outs === null) return;
    }
    if (OUT.wanted && far === null && isRoll(name) && charted(state)) {
      if (OUT.stood < STOOD.roll && env.still !== true && webHere() === null) return;
      if (outs === null) {
        // (Not there yet: the roll is kept, and done as soon as it is.)
        OUT.rolled = inHour(state);
        if (OUT.rolled) fetchOut();
        return;
      }
    }
    if (name === ROLL.off) {
      underWide(false);
      outs?.outEngine.action?.(state, name, values, env);
      Object.assign(OUT, { wanted: false, rolled: false, stood: 0 });
      return;
    }
    if (far === null && (outs === null || !OUT.wanted) && name.startsWith('journey-')) {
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
export const webHere = (): WebSays | null => far?.webHere() ?? outs?.outHere() ?? null;
export const endWebHere = (): void => {
  far?.endWebHere();
  outs?.endOutHere();
};
