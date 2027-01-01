/**
 * ONE PICTURE IN HAND (1 January 2027): while nobody touches anything, OMEGA's next picture is begun a beat early and waits, finished, for its own beat: a long one then has nearly two beats, and nobody sees that it was long.
 *
 * Every picture has a SLOT, from one beat to the next, and is of that beat's moment (`due`, which is also the clock it is worked out by). It is shown in its slot, at the beat or, if it comes later, as soon as it comes.
 * Today it is also begun in it. At rest it is begun one slot earlier, and no more: so when the hand acts the thread is as free as it is today, and the first answer comes no later.
 * THE HAND (a drag, a press, a roll, a key, a pointer that moves): each picture is begun in its own slot, so it is shown the moment it is made, and nothing older after it. The first takes the place of the one in hand, of the same moment: nothing jumps.
 *
 * The thread that works pictures out hears nothing while it does, so it can't show one in time: a third, tiny one holds the canvas and only shows (`backdrop-shower.worker.ts`). What is told with a picture (marks, words, meters)
 * reaches the page when that picture is shown.
 *
 * Here are the rules alone, with no thread and no page in them (`Temp/check-omega-in-hand.cjs`). All times are ms of the wall clock.
 */

/** Off: everything as it was. An address with `?hand=1` turns it on for that tab, for OMEGA behind the page alone. */
export const IN_HAND = { on: false as boolean };
export const inHandAsked = (search: string): boolean => new URLSearchParams(search).get('hand') === '1';
/**
 * THE BEAT, by itself: a step is owed every 16.667 ms, and a beat of a screen of sixty is now a hair more, now a hair less: by a hair less none was owed, and that beat had nothing new (on a quick computer one in ten, 1 January 2027). So much (ms) may be wanting to it; what is
 * taken too early is owed back, so the world goes no faster. Off: 0. An address with `?hand=beat` turns it on for that tab.
 */
export const EVEN_BEAT = { wanting: 0 };
export const evenBeatAsked = (search: string): boolean => new URLSearchParams(search).get('hand') === 'beat';
export const WANTING = 2;

/**
 * WHICH SCREENS: those of up to some 75 beats a second. On quicker ones a beat is shorter than a picture, and the handing over (a fraction of a ms) would now and then cost an answer one: there it is not there at all, and no third thread.
 * The screen is measured as the page opens and remembered, for a canvas can be handed over once only, before the first picture. Not measured and nothing remembered (the first visit of all): not there.
 */
const QUICKEST = 1000 / 76;
const KEPT = 'debaser.site.screen-beat';
let screen: number | null = null;
export function measureScreen(): void {
  const gaps: number[] = [];
  let was = 0;
  const one = (time: number): void => {
    if (was > 0 && !document.hidden) gaps.push(time - was);
    was = document.hidden ? 0 : time;
    if (gaps.length < 24) return void requestAnimationFrame(one);
    // (A page that opens has long gaps among them: a beat is what the short ones are.)
    screen = gaps.sort((a, b) => a - b)[6];
    try {
      localStorage.setItem(KEPT, screen.toFixed(2));
    } catch { /* (not remembered, then) */ }
  };
  requestAnimationFrame(one);
}
export function screenTakesOne(): boolean {
  let beat = screen;
  try {
    beat ??= Number(localStorage.getItem(KEPT) ?? 'none');
  } catch { /* (nothing kept) */ }
  return beat !== null && beat >= QUICKEST && beat < 40;
}
/** The same of the beats heard since: a window carried to a quick screen. */
export const beatsTakeOne = (pace: Pace): boolean => pace.period >= QUICKEST;

/** A step of the world. */
const STEP = 1000 / 60;
/** Beats come a little early and late: so much is still the same beat. */
const SLACK = 4;
/** Nobody has touched anything for so long: at rest. */
export const REST_MS = 300;

/** What the page has asked for so far: the slot of the last picture, how far the world is by its own steps, and the beat it was last asked at; and how long a beat is. */
export type Pace = { slot: number; world: number; beat: number; period: number };
export const newPace = (): Pace => ({ slot: Number.NaN, world: Number.NaN, beat: Number.NaN, period: STEP });
/** What to ask the thread for: a picture of `due`, which is its slot, `steps` of the world on. */
export type Asked = { due: number; steps: number };

/** A beat of the screen: how long they are is learnt from them (a stall is none). */
export function beatAt(pace: Pace, before: number, beat: number): void {
  const long = beat - before;
  // (One that is far off the others hardly counts.)
  if (long > 3 && long < 40) pace.period += (long - pace.period) * (Math.abs(long - pace.period) > 3 ? 0.02 : 0.1);
}

/**
 * What the thread, free now, is to make; null: nothing yet. `beat`: the last beat of the screen. Asked at each beat, and, at rest, as soon as the thread is done with one.
 */
export function nextPicture(pace: Pace, beat: number, rest: boolean): Asked | null {
  // (The first; or a clock that was set back.)
  if (Number.isNaN(pace.slot) || pace.slot > beat + 1000) {
    Object.assign(pace, { slot: beat, world: beat, beat });
    return { due: beat, steps: 1 };
  }
  // (Steps by the world's own count, so that it goes by the clock whatever the screen's beats. With some play: from a quarter of a step on it is one, and two only from one and three quarters, or beats that come a little early and late would give none and two by turns. Long behind, it is not caught up on.)
  const on = (slot: number): number => (slot - pace.world) / STEP;
  const ask = (slot: number, steps: number): Asked => {
    Object.assign(pace, { slot, beat, world: on(slot) > 3.75 ? slot : pace.world + (on(slot) < 0.25 ? 0 : steps * STEP) });
    return { due: slot, steps: Math.min(3, steps) };
  };
  const stepsTo = (slot: number): number => (on(slot) < 0.25 ? 0 : Math.max(1, Math.round(on(slot) - 0.25)));
  if (!rest) {
    // THE HAND: one a beat. The one in hand is of this very slot, and knows nothing of the hand: the answer takes its place, of the same moment, so nothing jumps; the world is moved one step for it, which shows only as the hand's own doing.
    if (pace.beat === beat) return null;
    const slot = Math.max(beat, pace.slot);
    return ask(slot, Math.max(1, stepsTo(slot)));
  }
  // AT REST: the next slot the world has a step to go to, this one or the one after it, not later.
  for (let slot = beat; slot <= beat + STEP + SLACK; slot += pace.period) {
    // (A beat foretold and the beat itself are a hair apart: the same one.)
    if (slot - pace.slot < Math.min(pace.period, STEP) / 2) continue;
    const steps = stepsTo(slot);
    if (steps > 0) return ask(slot, steps);
  }
  return null;
}

/** The sky's clock, `told` its last moment: it never runs back behind that (one in hand is a beat in front of the wall's), but goes with the computer's where that is set back. */
export const onward = (told: number, now: number): number => (told > now + 1000 ? now : Math.max(told, now));

/** A finished picture on its way to the screen. */
export type Finished = { readonly due: number };
/**
 * The one who shows. `show`: put it on the screen, and tell what goes with it; `drop`: it never will be (its room can be used again).
 */
export function makeShower<P extends Finished>(show: (picture: P) => void, drop: (picture: P) => void): { came(picture: P, now: number): void; beat(now: number): void; clear(): void; readonly waiting: number } {
  let waiting: P[] = [];
  let heard = Number.NEGATIVE_INFINITY;
  const clear = (): void => {
    for (const picture of waiting) drop(picture);
    waiting = [];
  };
  return {
    came(picture, now) {
      // (Its slot has begun, as it always has for one that answers a hand: at once, and whatever waited is older. Not a hair before its beat: it would be seen with the one before it, and its own beat have nothing new. A beat is foretold, and may have come a little sooner.)
      if (picture.due <= now || picture.due <= heard + SLACK) {
        clear();
        return show(picture);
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
      if (next !== null) show(next);
    },
    clear,
    get waiting() {
      return waiting.length;
    },
  };
}
