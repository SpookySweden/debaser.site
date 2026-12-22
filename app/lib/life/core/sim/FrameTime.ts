// The most real time one frame may count for, in ms: after the browser tab was hidden, the world doesn't jump ahead
// (it rests instead: see DayClock.catchUp).
export const MAX_FRAME_MS = 100;

// The most world time one step of the world may count for, in ms. A frame that counts for more (the 100x button:
// one 16 ms frame is 1.6 s of world time) is split into steps this big, so walking, fights, eating and hunts behave
// just as they do at normal speed.
export const MAX_STEP_MS = 100;

// How fast the world runs. 1 = normal (the real clock's pace). The on-screen speed button switches between 1 and
// its fast speed (time.json speedButton); Dev Tools can pause it or pick any of its speeds. Everything in the world
// follows it (walking, hunger, days, timers, animations); the screen layout doesn't (monitors, menus, toasts and the
// camera stay in real time).
// While Dev Tools skips ahead (or the balance report runs) the world runs flat out instead: every frame counts for
// exactly `fixedMs` of world time, in steps of up to `stepMs` (bigger than usual, so it gets there in good time).
// Before every step the world is asked how big a step it can take right now (`stepFor`, set by the HUD): while
// something quick is going on (a fight, a hunt, a black hole...) it takes small steps, however big stepMs is.
// The year simulator runs `unwatched`: nobody is looking, so nothing is drawn (no screen, no windows, no speech
// bubbles), and while nothing quick is going on its steps are a minute long (see src/dev/YearSim.ts).
export const worldSpeed = {
  speed: 1,
  paused: false,
  fixedMs: 0, // > 0 while running flat out: each frame counts for this much world time
  stepMs: MAX_STEP_MS, // the biggest step the world takes
  stepFor: null as ((biggest: number) => number) | null, // how big the next step may be right now (at most `biggest`)
  unwatched: false, // nobody is watching (the year simulator): nothing is drawn or shown
  get factor(): number {
    return this.paused ? 0 : this.speed;
  },
  // The world runs at the real clock's pace (normal speed, not paused, not running flat out).
  get normal(): boolean {
    return !this.paused && this.speed === 1 && this.fixedMs === 0;
  },
};

// How much world time one frame counts for: its real length, capped, times the world's speed (or, running flat
// out, exactly fixedMs).
export function worldDelta(delta: number): number {
  if (worldSpeed.fixedMs > 0) return worldSpeed.fixedMs;
  return Math.min(delta, MAX_FRAME_MS) * worldSpeed.factor;
}

// Splits a frame's world time into steps of at most stepMs (running flat out: smaller while something quick is going
// on: stepFor) and runs `step` for each (at least one step, even of 0 ms while paused, so the world still sees orders
// given meanwhile).
export function inSteps(delta: number, step: (ms: number) => void): void {
  let left = delta;
  do {
    const biggest = worldSpeed.stepMs;
    const now = biggest > MAX_STEP_MS && worldSpeed.stepFor ? Math.max(MAX_STEP_MS, Math.min(biggest, worldSpeed.stepFor(biggest))) : biggest;
    const d = Math.min(left, now);
    step(d);
    left -= d;
  } while (left > 0);
}

// The browser's side of this (a scene's clock and tweens following the world's speed, `applyWorldSpeed`, and running
// the game flat out without the browser's frame loop, `runFlatOut`) is the screen's, not the rules': it lives in
// src/scenes/frameLoop.ts, so nothing here touches Phaser (the rules keep their own time: src/sim/Countdowns.ts for
// their waits, src/engine/Emitter.ts for their events).
