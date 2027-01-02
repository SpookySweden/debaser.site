import { Emitter } from '../engine/Emitter';
import { realClock } from './realClock';

// Shape of /public/data/time.json.
export interface TimeData {
  clock: {
    newDayAt: number; // the hour a new day starts (0 = midnight)
    stepMinutes: number;
    yearDays: number; // days in a year, for ages (365)
    aheadToleranceMs: number; // ahead of the real clock by less than this: left as it is
  };
  speedButton: SpeedButtonData;
  night: NightData;
  sleep: SleepData;
}

// The on-screen speed button (time.json speedButton).
export interface SpeedButtonData {
  speed: number; // the fast speed (100 = a hundred times as fast)
  normal: string; // its words at normal speed
  fast: string; // its words while fast ({n} = the speed)
  paused: string; // its words while Dev Tools has paused the world
}

export interface NightData {
  colour: string;
  alpha: number; // see-through-ness of the night at its darkest
  dusk: [number, number]; // hours it gets darker between
  dawn: [number, number]; // hours it gets light again between
  steps: number;
}

export interface SleepData {
  bedHour: number;
  wakeHour: number;
  jitterMinutes: number;
  wakeIfBelow: number; // share of a full heart: hungrier than this, it gets up to look for food
  marker: string;
  lineChance: number;
  lines: { sleep: string[]; wake: string[] };
  home: SleepHomeData;
}

// Walking home to sleep (time.json sleep.home), and the words for your main character's home.
export interface SleepHomeData {
  walk: boolean; // false = everyone lies down where it is
  radius: number; // px: this close to home is home
  text: { setHere: string; set: string; kinds: Record<HomeKind, string> };
}

// What your main character's home is: a spot you set, your stash, or where it started in this stage.
export type HomeKind = 'set' | 'stash' | 'start';

// How dark the night is at `hour` (0 = day ... night.alpha = the middle of the night), in `steps` steps.
export function darknessAt(hour: number, night: NightData): number {
  const since = (from: number) => (((hour - from) % 24) + 24) % 24;
  const length = ([a, b]: [number, number]) => (((b - a) % 24) + 24) % 24 || 1;
  let f = 0;
  if (hourBetween(hour, night.dusk[1], night.dawn[0])) f = 1;
  else if (hourBetween(hour, night.dusk[0], night.dusk[1])) f = since(night.dusk[0]) / length(night.dusk);
  else if (hourBetween(hour, night.dawn[0], night.dawn[1])) f = 1 - since(night.dawn[0]) / length(night.dawn);
  const steps = Math.max(1, night.steps);
  return (Math.round(f * steps) / steps) * night.alpha;
}

export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS; /* REAL F10 */

// The world's calendar, as saved: when this world began (a real-life date and time, in ms like Date.now()), how
// long it has rested since (been closed, or waited for the real clock: see DayClock.rest), and how many whole days
// its date is ahead of the real one (`lead`, in ms: days it lived running fast, see catchUp; missing = 0).
export interface Calendar {
  began: number;
  rested: number;
  lead?: number;
}

// Game time, and the world's calendar. A day lasts 24 real hours and the clock shows the real local time: night in
// the game when it's night where you are.
// Two kinds of time:
// - `elapsed`: world time since this world began. It only moves on while the game runs (faster at 100x), and every
//   timer in the game counts in it (when a character next gets hungrier, the next generation...).
// - `now`: the world's date and time, as a real-life timestamp (like Date.now()): when the world began, plus
//   `elapsed`, plus the time it has rested. The clock, the day number, night and sleep go by it.
// The world rests while the game is closed (or the tab is hidden): when it runs again, `now` jumps to the real time
// but `elapsed` doesn't, so nothing is simulated for the time away and nothing has to catch up. (That's the same as
// moving every timer on by the time away.) Running fast puts the world ahead of the real clock; brought back, it
// keeps the time of day but may be whole days ahead of the real date (`lead`): from then on it keeps to the real time
// plus those days. A new day starts at `newDayAt` (0 = midnight): DAY 1 is the day the world began. Emits 'day'
// (with the new day number) when a day ends.
export class DayClock extends Emitter {
  private ms = 0; // elapsed
  private began: number;
  private rested = 0;
  private lead = 0; // whole days (in ms) the world's date is ahead of the real one
  private tz = 0; // the real local time zone's offset from UTC right now, in ms (looked up again as time goes by: summer time)
  private beganDay = 0; // the calendar day the world began on
  private shownDay = 1; // the day number last seen (for 'day')

  constructor(
    readonly newDayAt = 0,
    began = realClock.now(),
    readonly yearDays = 365, // days in a year, for ages (time.json clock.yearDays)
  ) {
    super();
    this.began = began;
    this.recount();
  }

  // World time since this world began, in ms (it doesn't count the time the world rested). Timers count in this.
  get elapsed(): number {
    return this.ms;
  }

  // The world's date and time, as a real-life timestamp in ms (like Date.now()).
  get now(): number {
    return this.began + this.ms + this.rested;
  }

  // When the world began, how long it has rested and how many days it's ahead, for saving.
  get calendar(): Calendar {
    return { began: this.began, rested: this.rested, lead: this.lead };
  }

  // How far the world's clock is ahead of the real time (plus the whole days it's ahead: `lead`), in ms (less than 0
  // = behind).
  get ahead(): number {
    return this.now - (realClock.now() + this.lead);
  }

  // How many whole days the world's date is ahead of the real one.
  get daysAhead(): number {
    return Math.round(this.lead / DAY_MS);
  }

  // Which day it is: 1 on the day the world began, 2 the day after...
  get day(): number {
    return 1 + this.calendarDay(this.now, this.tz) - this.beganDay;
  }

  // The date of day number `day` (DayClock.day) on the world's calendar, YYYY-MM-DD.
  dateOf(day: number): string {
    return new Date((this.beganDay + day - 1) * DAY_MS).toISOString().slice(0, 10);
  }

  // The hour on the clock, 0 to just under 24 (with fractions: 13.5 = half past one in the afternoon).
  get hour(): number {
    const local = this.now - this.tz;
    return (((local % DAY_MS) + DAY_MS) % DAY_MS) / HOUR_MS;
  }

  // The time on the clock as "HH:MM", in steps of `stepMinutes`.
  timeText(stepMinutes = 1): string {
    const minutes = Math.floor((this.hour * 60) / stepMinutes) * stepMinutes;
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  }

  // Game ms from now until the clock next shows `hour` (0-24).
  msUntilHour(hour: number): number {
    const hoursAhead = (((hour - this.hour) % 24) + 24) % 24;
    return hoursAhead * HOUR_MS;
  }

  // Whole days on the world's calendar since `at` (a time from `now`), e.g. how old someone born then is: one more
  // every 24 hours. (The time the world rested counts: the calendar moves on while the game is closed. For the time
  // actually lived, compare `elapsed` values instead.)
  daysSince(at: number): number {
    return Math.max(0, Math.floor((this.now - at) / DAY_MS));
  }

  // Whole years on the world's calendar since `at` (a time from `now`): a year is yearDays days (365), so one more
  // every 365 days.
  yearsSince(at: number): number {
    return Math.floor(this.daysSince(at) / this.yearDays);
  }

  // How old someone born at `at` (a time from `now`: a date of birth, Npc.birth) is: whole years, and the days since
  // its last birthday. One day older every 24 hours, like the real clock (the time the world rested counts).
  age(at: number): { years: number; days: number } {
    const days = this.daysSince(at);
    return { years: Math.floor(days / this.yearDays), days: days % this.yearDays };
  }

  // Call every step with how much world time passed (see worldDelta in FrameTime.ts).
  update(delta: number): void {
    this.ms += delta;
    this.moved();
  }

  // The world rests for `ms`: its calendar (the clock, the day) moves on, but nothing happens and no timer moves
  // (they count in `elapsed`), so nothing has to catch up.
  rest(ms: number): void {
    if (!(ms > 0)) return;
    this.rested += ms;
    this.moved();
  }

  // Brings the world's clock back to the real time `real` (Date.now(); plus the whole days it's ahead, `lead`).
  // Behind it (the game was closed, the tab hidden, slow frames): it rests until it has caught up. Ahead of it by
  // more than `tolerance` (after running fast) and `toTimeOfDay`: it rests until the real time of day comes round
  // again, so the clock jumps forward to it (into the next day, or later), and from then on it's that many whole days
  // ahead of the real date. Otherwise it's left ahead.
  catchUp(real: number, toTimeOfDay: boolean, tolerance = 0): void {
    const gap = real + this.lead - this.now;
    if (gap > 0) return this.rest(gap);
    if (!toTimeOfDay || -gap <= tolerance) return;
    const days = Math.ceil(-gap / DAY_MS) * DAY_MS;
    this.lead += days;
    this.rest(days + gap);
  }

  // Puts the clock at a saved time (when a saved world is loaded), on its own calendar. No 'day' events.
  restore(ms: number, calendar: Calendar): void {
    this.ms = Math.max(0, ms);
    this.began = calendar.began;
    this.rested = Math.max(0, calendar.rested);
    this.lead = Math.max(0, calendar.lead ?? 0);
    this.recount();
  }

  // The time zone is the real one as it is now (not as it will be on the world's date, which may be days ahead): the
  // clock shows what the player's own clock shows, summer time or not.
  private moved(): void {
    this.tz = realClock.zoneOffsetMs();
    const day = this.day;
    for (let d = this.shownDay + 1; d <= day; d++) this.emit('day', d); // one 'day' per day that ended
    this.shownDay = day;
  }

  private recount(): void {
    this.beganDay = this.calendarDay(this.began, realClock.zoneOffsetMs());
    this.tz = realClock.zoneOffsetMs();
    this.shownDay = this.day;
  }

  // The calendar day `t` falls on (a count of days; a day starts at newDayAt, local time).
  private calendarDay(t: number, tz: number): number {
    return Math.floor((t - tz - this.newDayAt * HOUR_MS) / DAY_MS);
  }
}

// How long `ms` is, in short words (for Dev Info): 42S, 12M 05S, 5H 03M, 2D 04H.
export function durationText(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const two = (n: number) => String(n).padStart(2, '0');
  if (s < 60) return `${s}S`;
  if (s < 3600) return `${Math.floor(s / 60)}M ${two(s % 60)}S`;
  if (s < 86400) return `${Math.floor(s / 3600)}H ${two(Math.floor(s / 60) % 60)}M`;
  return `${Math.floor(s / 86400)}D ${two(Math.floor(s / 3600) % 24)}H`;
}

// True if `hour` (0-24) falls between `from` and `to`, going round midnight if `to` is earlier than `from`.
export function hourBetween(hour: number, from: number, to: number): boolean {
  return from <= to ? hour >= from && hour < to : hour >= from || hour < to;
}
