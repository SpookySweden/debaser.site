'use client';

import { modulesState, setModuleChoices, subscribeToModules } from './modules-slot';
import { sameBarChoices } from './bar-choices';
import { setBarStore, type BarStore } from './bar-float';

/**
 * The bars' places kept the way the dock's choices are (SPEC-dock.md; SPEC-player-bars.md rules: "prefer the existing `user_modules.choices`
 * pattern the dock used"): a `bars` part of the saved module choices. The browser's copy of those choices draws the first frame and is all a
 * signed-out visitor has; a signed-in person's go to their account (an existing column, no schema change), so the bars stand where they were
 * left on any machine, and an account's choices arriving replace the browser's (`bar-float.ts` follows).
 */
export const modulesBarStore: BarStore = {
  read: () => modulesState().bars ?? {},
  save: (bars) => {
    const now = modulesState();
    if (sameBarChoices(now.bars, bars)) return;
    const next = { ...now };
    if (Object.keys(bars).length === 0) delete next.bars;
    else next.bars = bars;
    setModuleChoices(next);
  },
  subscribe: subscribeToModules,
};

let installed = false;

/** Called once from the foot: from then on the places are the account's (or the browser's copy of it). */
export function installModulesBarStore(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  setBarStore(modulesBarStore);
}
