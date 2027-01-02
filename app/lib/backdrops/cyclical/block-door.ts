import type { Engine } from '../engine';
import { BLOCK, type BlockSays } from './block-words';
import type { OmegaState } from './dive';
import { surveyEngine } from './survey';
import { openAtSun } from '../starfieldplus/sun-face-open';
import { SUN_FACE, SUN_PLACES } from '../starfieldplus/sun-face-switch';
import { ONE_HOLE } from './one-hole-switch';
import { TORN } from './torn';
import { TORN_ON } from './torn-word';

/**
 * The way in to CYCLICAL OMEGA's block (`block.ts`). The page and the backdrop's thread run this one: WHOLE's engine, and nothing of the
 * block, not even its file, until the page says that the block is wanted (`BLOCK.on`, only with `?block=1`). Then its files are fetched,
 * and from there on the block's own engine is what runs. The page says it again until the sky answers (`OmegaBlock.tsx`), so the
 * word that came first need not be kept, and a file that did not come is asked for again.
 *
 * With nobody's block on, the block's engine is WHOLE's too (`check-omega-block.cjs`): the change from one to the other is never seen.
 */
type Block = typeof import('./block-far');
let block: Block | null = null;
let coming = false;

function fetchBlock(): void {
  if (coming || block !== null) return;
  coming = true;
  // (Where its helper thread is made. Where there are no threads to be had, as in the Node checks, there is none to make.)
  const boot = typeof Worker === 'undefined' ? null : import('./block-boot').catch(() => null);
  void Promise.all([import('./block-far'), boot])
    .then(([its]) => {
      block = its;
    })
    .catch(() => undefined)
    .finally(() => {
      coming = false;
    });
}

const OURS: ReadonlySet<string> = new Set(Object.values(BLOCK));
const now = (): Engine<OmegaState> => block?.blockEngine ?? surveyEngine;

/** OMEGA as the page runs it. */
export const omegaDoor: Engine<OmegaState> = {
  ...surveyEngine,
  // (SUNS UP CLOSE, `?faces=young`: the sky begins at one sun.)
  init: (env, values) => {
    const state = surveyEngine.init(env, values);
    if (SUN_FACE.opens !== null) openAtSun(state, SUN_PLACES[SUN_FACE.opens], values, env);
    return state;
  },
  step: (state, values, env) => now().step(state, values, env),
  render: (state, values, pixels, palette, env) => now().render(state, values, pixels, palette, env),
  action: (state, name, values, env) => {
    // (`?torn=1`, for one tab: `OmegaTorn.tsx`. It is drawn at the holes as they were: the new ones have a law of their own for what falls in, so that tab is without them.)
    if (name === TORN_ON) {
      TORN.on = true;
      ONE_HOLE.on = false;
      return;
    }
    if (block === null && OURS.has(name)) {
      if (name === BLOCK.on) fetchBlock();
      return;
    }
    now().action?.(state, name, values, env);
  },
  press: (state, x, y, values, env, move) => now().press?.(state, x, y, values, env, move),
  probe: (state, x, y, values, env) => now().probe?.(state, x, y, values, env) ?? null,
  marks: (state, values, env) => now().marks?.(state, values, env),
};

/** What the block run on this thread says, and its end (`block.ts`): nothing while there is none. */
export const blockHere = (): BlockSays | null => block?.blockHere() ?? null;
export const endBlockHere = (): void => block?.endBlockHere();
