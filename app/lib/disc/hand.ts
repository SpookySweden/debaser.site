/**
 * What a hand on the record does to what is playing (docs/disc.md, "The scratch"). Pure: angles and times go in, seconds of the song
 * come out, so a check can hold it without a browser or a sound.
 *
 * The record is only for what is playing, so the hand has the song from its first move. It stays on the record: a scratch. It is off
 * again at once, quick and one way: a flick, on to the next or back to the one before.
 */
const TURN = Math.PI * 2;

// What is a flick and what a scratch. These four numbers are the feel of it.
/** A flick is over this soon after the finger came down (milliseconds). */
export const FLICK_WITHIN = 320;
/** It leaves the record at least this quick (radians a second; 4.5 is about 1000 pixels a second near the edge). */
export const FLICK_SPEED = 4.5;
/** And has gone at least this far (radians; about 60 pixels near the edge). */
export const FLICK_FAR = 0.27;
/** To the left is on to the next, as on the words above and everywhere else on a phone: 1. Turned round, -1. */
export const FLICK_LEFT = 1;

/** 33 and a third turns a minute: one turn of the record is this much of the song, and turned at this speed it sounds as it should. */
export const TURN_SECONDS = 1.8;
export const PLATTER_SPEED = TURN / TURN_SECONDS;
/** Going on the same way for more than this runs through the song, up to so many times quicker. */
const RUN_AFTER = TURN * 0.8;
const RUN_FULL = TURN * 1.6;
const RUN_TIMES = 15 / TURN_SECONDS;
/** A shaking finger turns round by a hair all the time: only a way of this length counts. */
const WAY = 0.07;
const SPEED_WINDOW = 60;

export type Flick = -1 | 0 | 1;

export class Hand {
  /** Seconds of the song the hand has moved since it came down. */
  by = 0;
  /** Radians a second, over the last moments. */
  speed = 0;
  /** How often it has turned round, for the small buzz at each. */
  turns = 0;
  /** Said once it has lifted: on to the next (1), back (-1), or neither. */
  flick: Flick = 0;
  private last: number;
  private trail: { at: number; angle: number }[];
  /** All it has moved, which way it goes, where that way began, and the farthest it has come on it. */
  private gone = 0;
  private way = 0;
  private from = 0;
  private edge = 0;

  constructor(
    angle: number,
    private downAt: number,
  ) {
    this.last = angle;
    this.trail = [{ at: downAt, angle }];
  }

  /** The hand's angle now, unwound. */
  move(angle: number, at: number) {
    const by = angle - this.last;
    this.last = angle;
    this.trail.push({ at, angle });
    while (this.trail.length > 2 && at - this.trail[0].at > SPEED_WINDOW) this.trail.shift();
    const first = this.trail[0];
    this.speed = at - first.at < 4 ? 0 : ((angle - first.angle) / (at - first.at)) * 1000;
    if (by === 0) return;
    this.follow(by);
    this.by += (by / TURN) * TURN_SECONDS * this.times();
  }

  private follow(by: number) {
    this.gone += by;
    const on = (this.gone - this.edge) * (this.way || Math.sign(this.gone));
    if (on > 0) {
      this.edge = this.gone;
      if (this.way === 0 && Math.abs(this.gone) >= WAY) this.way = Math.sign(this.gone);
    } else if (this.way !== 0 && on <= -WAY) {
      this.way = -this.way;
      this.from = this.edge;
      this.edge = this.gone;
      this.turns += 1;
    }
  }

  /** Turned on and on the same way it runs through the song. */
  private times(): number {
    const far = Math.abs(this.edge - this.from);
    if (far <= RUN_AFTER) return 1;
    return 1 + (RUN_TIMES - 1) * Math.min(1, (far - RUN_AFTER) / (RUN_FULL - RUN_AFTER));
  }

  /** The hand lies still: no move has come for a moment. */
  rest() {
    this.speed = 0;
    this.trail = [this.trail[this.trail.length - 1]];
  }

  /** The finger has left the record, so many pixels across and down from where it came. Flicked up or down at the record's side, it is the record's own way that counts. */
  lift(at: number, across: number, down: number) {
    if (at - this.trail[this.trail.length - 1].at > SPEED_WINDOW) this.rest();
    const flicked = this.turns === 0 && at - this.downAt <= FLICK_WITHIN && Math.abs(this.speed) >= FLICK_SPEED && Math.abs(this.gone) >= FLICK_FAR;
    const left = Math.abs(across) * 2 > Math.abs(down) ? -Math.sign(across) : -Math.sign(this.speed);
    this.flick = flicked ? ((left * FLICK_LEFT) as Flick) : 0;
  }

  /** How fast the song goes as the hand leaves it: 1 is its own speed. */
  get rate(): number {
    return (this.speed / PLATTER_SPEED) * this.times();
  }
}

/** Where the song goes on from: never before its start, never so near its end that it is over at once. */
export function songPlace(from: number, by: number, length: number): number {
  const last = Number.isFinite(length) && length > 0 ? Math.max(0, length - 0.5) : Infinity;
  return Math.max(0, Math.min(last, from + by));
}
