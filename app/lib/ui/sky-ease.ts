/*
 * PRESENTABLE (R1201-14 step 5a, SPEC-backgrounds.md "Step 5"): a machine that cannot keep STARFIELDPLUS at 50 steps a second
 * steps down once, quietly: first fewer systems, then a bigger dot. For this page only, never saved
 * (`../backdrops/store.ts`, "EASED, NOT SAVED"). The decision is here, pure, read off the sky's own STEPS A SECOND meter;
 * `app/components/SkyEase.tsx` feeds it and puts the knobs on.
 */

/** Below this many steps a second (or the sky's own rate, if lower, less a sixth) counts as slow. */
export const EASE_FLOOR = 50;
/** How long it must stay slow, running, before a step down. */
export const EASE_SLOW_MS = 3000;
/** How long the sky has after it starts (or starts again) before anything counts. */
export const EASE_WARM_MS = 5000;
/** The fewest systems the first step leaves. */
export const EASE_FEWEST = 60;
/** The biggest dot the second step makes. */
export const EASE_BIGGEST_CELL = 8;
/** Tells a test browser to ease (it never does unless it asks, so other drives keep the sky they expect). */
export const EASE_DRIVE_KEY = 'debaser.sky.ease.drive';
/** On `<html>` once a step is taken: `1` fewer systems, `2` a bigger dot too. */
export const EASE_MARK = 'data-sky-eased';

export type EaseStage = 0 | 1 | 2;
export type EaseState = { stage: EaseStage; warmFrom: number | null; slowFrom: number | null };
export type EaseReading = {
  at: number;
  steps: number;
  most: number;
  hidden: boolean;
  /** The sky rested since the last reading (the tab hidden, or the background covered), so it starts again. */
  rested: boolean;
};

export const EASE_START: EaseState = { stage: 0, warmFrom: null, slowFrom: null };

/**
 * One reading of the meter: the next state, and whether to step down now (to the stage given). Only a real rest starts the
 * warm-up again: a reading that comes late because the page is slow is a slow reading, not a rest (the first build took any
 * gap over 1.5 s for one, so the slowest machines, a frame every second or two, never stepped down; drive part E, 2026-12-06).
 */
export function easeStep(state: EaseState, reading: EaseReading): { state: EaseState; step: EaseStage | null } {
  if (state.stage === 2) return { state, step: null };
  if (reading.hidden) return { state: { ...state, warmFrom: null, slowFrom: null }, step: null };
  const fresh = reading.rested || state.warmFrom === null;
  // After a rest the sky warms up again (its first steps back are uneven, and the first reading counts the rest in).
  const warmFrom = fresh || state.warmFrom === null ? reading.at : state.warmFrom;
  const floor = Math.min(EASE_FLOOR, reading.most * (5 / 6));
  const warm = reading.at - warmFrom >= EASE_WARM_MS;
  const slow = warm && reading.steps < floor;
  const slowFrom = !slow ? null : state.slowFrom ?? reading.at;
  if (slowFrom !== null && reading.at - slowFrom >= EASE_SLOW_MS) {
    const stage = (state.stage + 1) as EaseStage;
    // A step restarts the warm-up: fewer systems settle, and a new dot starts the sky again.
    return { state: { stage, warmFrom: reading.at, slowFrom: null }, step: stage };
  }
  return { state: { ...state, warmFrom, slowFrom }, step: null };
}

/** The knobs a stage wears, from the reader's own. */
export function easedKnobs(stage: EaseStage, own: { systems: number; cell: number }): { systems?: number; cell?: number } {
  if (stage === 0) return {};
  // Half, to tens, never under the fewest, and never more than the reader already has.
  const systems = Math.min(own.systems, Math.max(EASE_FEWEST, Math.round(own.systems / 20) * 10));
  return stage === 1 ? { systems } : { systems, cell: Math.min(EASE_BIGGEST_CELL, own.cell + 1) };
}
