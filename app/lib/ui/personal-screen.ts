import { createWindowSlot } from './window-slot';

/**
 * The PERSONAL SCREEN's open-or-shut (SPEC-player-bars.md, step 5; Luke, 2026-12-17: "if clicked on a small icon in the personal bar, you
 * can see the video too in a unique window"). Module state like the other windows: opening it redraws that window and nothing behind it.
 */
export type PersonalScreenState = { open: boolean };

const SHUT: PersonalScreenState = { open: false };
const slot = createWindowSlot<PersonalScreenState>(SHUT);

export const personalScreenState = slot.state;
export const personalScreenServerState = (): PersonalScreenState => SHUT;
export const subscribeToPersonalScreen = slot.subscribe;

export function openPersonalScreen(): void {
  if (!slot.state().open) slot.set({ open: true });
}

export function closePersonalScreen(): void {
  if (slot.state().open) slot.set({ open: false });
}
