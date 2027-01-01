'use client';

import { registerBackdropThreads } from './lib/backdrops/threads';
import { measureScreen } from './lib/backdrops/in-hand';
// TERRAIN BAKE2: the page's own engine (where there is no worker) bakes its ground on two helper threads too.
import './lib/backdrops/starfieldplus/terrain/bake-boot';
import { GROWN_FIRE } from './lib/backdrops/starfieldplus/terrain/grown/fire';

// FIRE AND TIME: its helper too, only with its switch on.
if (GROWN_FIRE.on && typeof window !== 'undefined') void import('./lib/backdrops/starfieldplus/terrain/grown/fire-boot').catch(() => {});

// FLUID's world on a thread of its own (PERF 1b), and STARFIELDPLUS's (STARFIELD DESCENT push 2; Luke, 2026-12-04: "Move all
// to a worker first"). Kept out of the backgrounds' own files so the checks that compile them for Node never meet
// `import.meta` (see `./lib/backdrops/threads.ts`). One file, one worker each.
const backdropWorker = () => new Worker(new URL('./lib/backdrops/backdrop.worker.ts', import.meta.url));
registerBackdropThreads({ fluid: backdropWorker, starfieldplus: backdropWorker, cyclical: backdropWorker, 'in-hand': () => new Worker(new URL('./lib/backdrops/backdrop-shower.worker.ts', import.meta.url)) });

// ONE PICTURE IN HAND asks how many beats this screen has, before the first sky is there.
if (typeof window !== 'undefined') measureScreen();

/** Draws nothing: it is here so the line above is in every page's code before a background starts. */
export default function BackdropThreads() {
  return null;
}
