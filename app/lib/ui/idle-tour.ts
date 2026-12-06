/*
 * IDLE TOUR (R1201-14 step 6, SPEC-backgrounds.md "Step 6"; Luke, 2026-12-01: "Yes, after 3 minutes (Recommended)"): after
 * 3 minutes untouched, STARFIELDPLUS pulls back and travels on to another star system, and on to the next every 60 s while
 * still untouched (the coordinator's default, 2026-12-06). Any touch, key, wheel or mouse move stops it. The rules are here,
 * pure; `app/components/IdleTour.tsx` watches the page and sends the sky only what it already understands ('zoom-out',
 * then 'next': "ON TO THE NEAREST SUN NOT YET SEEN").
 */

/** Untouched this long, the first tour. */
export const IDLE_MS = 180_000;
/** Still untouched, the next one after this long. */
export const IDLE_AGAIN_MS = 60_000;
/** How far it pulls back first: this many 'zoom-out' steps... */
export const IDLE_PULL_STEPS = 4;
/** ...this far apart. */
export const IDLE_PULL_GAP_MS = 450;
/** A test browser tours only when this is set; a number in it (ms, 1000 or more) is its wait, first and again. */
export const IDLE_DRIVE_KEY = 'debaser.idle.drive';
/** On `<html>`: how many tours have been sent on this page (for the drive). */
export const IDLE_MARK = 'data-idle-tour';

/** The waits: Luke's 3 minutes and the 60 s, or a drive's own shorter one. */
export function idleWaits(drive: string | null): { first: number; again: number } {
  const asked = drive === null ? Number.NaN : Number(drive);
  return Number.isFinite(asked) && asked >= 1000 ? { first: asked, again: asked } : { first: IDLE_MS, again: IDLE_AGAIN_MS };
}

export type IdleScene = {
  /** The tab is out of sight. */
  hidden: boolean;
  /** THE LOADING SCREEN is up (`./gate.ts`). */
  gate: boolean;
  /** The reader asked for less motion. */
  reduced: boolean;
  /** The background drawn is not STARFIELDPLUS. */
  otherSky: boolean;
  /** A room, the player, a video or any sound is playing (or a room's window is open). */
  playing: boolean;
};

/** Whether nothing may be sent now. While so, the wait starts again: the 3 minutes count from when it ends. */
export const idleHeld = (scene: IdleScene): boolean => scene.hidden || scene.gate || scene.reduced || scene.otherSky || scene.playing;

/** Whether a tour is due: untouched for the wait (the first, or again after one already sent since the last touch). */
export function idleDue(input: { now: number; touched: number; lastTour: number | null; first: number; again: number }): boolean {
  if (input.lastTour !== null && input.lastTour >= input.touched) return input.now - input.lastTour >= input.again;
  return input.now - input.touched >= input.first;
}
