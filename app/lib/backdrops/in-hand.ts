/**
 * ONE PICTURE IN HAND (1 January 2027): while nobody touches anything, OMEGA's next picture is begun a beat early and waits, finished, for its own beat: a long one then has nearly two beats, and nobody sees that it was long.
 *
 * Every picture has a SLOT, from one beat to the next, and is of that beat's moment (`due`, which is also the clock it is worked out by). It is shown in its slot, at the beat or, if it comes later, as soon as it comes.
 * Today it is also begun in it. At rest it is begun one slot earlier, and no more: so when the hand acts the thread is as free as it is today, and the first answer comes no later.
 * THE HAND (a drag, a press, a roll, a key, a pointer that moves): each picture is shown the moment it is made, and nothing older after it.
 *
 * The thread that works pictures out hears nothing while it does, so it can't show one in time: a third, tiny one holds the canvas and only shows (`backdrop-shower.worker.ts`). What is told with a picture (marks, words, meters)
 * reaches the page when that picture is shown.
 *
 * Here are the rules alone, with no thread and no page in them (`Temp/check-omega-in-hand.cjs`). All times are ms of the wall clock.
 */

/** Off: everything as it was. An address with `?hand=1` turns it on for that tab, for OMEGA behind the page alone. */
export const IN_HAND = { on: false as boolean };
export const inHandAsked = (search: string): boolean => new URLSearchParams(search).get('hand') === '1';

/** A step of the world. */
const STEP = 1000 / 60;
/** Beats come a little early and late: so much is still the same beat. */
const SLACK = 4;
/** A screen whose beats are shorter than this (ms) is a quick one: nothing is begun ahead on it, for the thread would not be free again at the next. */
const QUICK = 12;
/** Nobody has touched anything for so long: at rest. */
export const REST_MS = 300;

/** What the page has asked for so far: the moment of the last picture, how far the world is by its own steps, and the beat it was last asked at; and how long a beat is. */
export type Pace = { last: number; world: number; beat: number; period: number; beats: number };
export const newPace = (): Pace => ({ last: Number.NaN, world: Number.NaN, beat: Number.NaN, period: STEP, beats: 0 });
/** What to ask the thread for: a picture of `due`, `steps` of the world on, `direct`: to be shown the moment it is made. */
export type Asked = { due: number; steps: number; direct: boolean };

/** A beat of the screen: how long they are is learnt from them (a stall is none). */
export function beatAt(pace: Pace, before: number, beat: number): void {
  const long = beat - before;
  if (long <= 3 || long >= 40) return;
  pace.beats += 1;
  // (The first few say at once what kind of screen it is; later on one that is far off hardly counts.)
  pace.period += (long - pace.period) * (pace.beats < 10 ? 1 / pace.beats : Math.abs(long - pace.period) > 3 ? 0.02 : 0.1);
}

/**
 * What the thread, free now, is to make; null: nothing yet. `beat`: the last beat of the screen. Asked at each beat, and, at rest, as soon as the thread is done with one. `news`: the hand has done something since it was last asked.
 */
export function nextPicture(pace: Pace, beat: number, rest: boolean, news = false): Asked | null {
  // (The steps are of the world's own count, so that it goes by the clock on a screen of any number of beats. With some play: from a quarter of a step on it is one, and two only from one and three quarters, or beats that come a little early and late would give none and two by turns.)
  const ask = (due: number, direct: boolean): Asked | null => {
    const on = (due - pace.world) / STEP;
    const steps = direct ? Math.max(1, Math.round(on - 0.25)) : on < 0.25 ? 0 : Math.max(1, Math.round(on - 0.25));
    // (A beat's foretold moment and its own are a hair apart: the same beat.)
    if (steps < 1 || due - pace.last < Math.min(pace.period, STEP) / 2) return null;
    // (Long behind, it is not caught up on.)
    pace.world = steps > 3 ? due : pace.world + steps * STEP;
    pace.last = due;
    pace.beat = beat;
    return { due, steps: Math.min(3, steps), direct };
  };
  // (The first; or a clock that was set back.)
  if (Number.isNaN(pace.last) || pace.last > beat + 1000) {
    Object.assign(pace, { last: beat, world: beat, beat });
    return { due: beat, steps: 1, direct: true };
  }
  // (A quick screen: as it is without one in hand, a picture whenever a whole step is owed.)
  if (pace.period < QUICK) {
    const owed = (beat - pace.world) / STEP;
    if (owed < 1) return null;
    const steps = Math.floor(owed);
    Object.assign(pace, { last: beat, beat, world: steps > 3 ? beat : pace.world + steps * STEP });
    return { due: beat, steps: Math.min(3, steps), direct: true };
  }
  // The hand: one a beat, by when it was last asked and not by the moment asked for: the one in hand is of this very beat, and knows nothing of the hand. And never an older moment than that one's.
  // (A step each time, though the world be a little ahead for it, two steps at the most: it is not to wait till the clock has come to the picture in hand.)
  if (!rest) return (!news && beat - pace.beat < STEP - pace.period * 0.6) || pace.world - beat > 2 * STEP ? null : ask(Math.max(beat, pace.last + Math.min(pace.period, STEP)), true);
  // At rest: the first beat the world has a step to go to, this one or the one after it, not later.
  for (let due = beat; due <= beat + STEP + SLACK; due += pace.period) {
    const asked = ask(due, false);
    if (asked !== null) return asked;
  }
  return null;
}

/** A finished picture on its way to the screen. */
export type Finished = { readonly due: number; readonly direct: boolean };
/**
 * The one who shows. `show`: put it on the screen, and tell what goes with it; `drop`: it never will be (its room can be used again).
 */
export function makeShower<P extends Finished>(show: (picture: P) => void, drop: (picture: P) => void): { came(picture: P, now: number): void; beat(now: number): void; clear(): void; readonly waiting: number } {
  let waiting: P[] = [];
  let shown = Number.NEGATIVE_INFINITY;
  let heard = Number.NEGATIVE_INFINITY;
  const put = (picture: P): void => {
    shown = picture.due;
    show(picture);
  };
  const clear = (): void => {
    for (const picture of waiting) drop(picture);
    waiting = [];
  };
  return {
    came(picture, now) {
      if (picture.due < shown) return drop(picture);
      // (Made for the hand, or its slot has begun: at once, and whatever waited is older. Not a hair before its beat: it would be seen with the one before it, and its own beat have nothing new. A beat is foretold, and may have come a little sooner.)
      if (picture.direct || picture.due <= now || picture.due <= heard + SLACK) {
        clear();
        return put(picture);
      }
      waiting.push(picture);
    },
    beat(now) {
      heard = now;
      // One a beat: of several whose slot has come, the last.
      let next: P | null = null;
      while (waiting.length > 0 && waiting[0].due <= now + SLACK) {
        if (next !== null) drop(next);
        next = waiting.shift() as P;
      }
      if (next !== null) put(next);
    },
    clear() {
      clear();
      shown = Number.NEGATIVE_INFINITY;
    },
    get waiting() {
      return waiting.length;
    },
  };
}
