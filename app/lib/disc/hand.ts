/**
 * What a hand on the record does to the song (docs/disc.md, "The scratch"). Pure: angles and times go in, seconds of the song
 * come out, so a check can hold it without a browser or a sound.
 *
 * On the whole record a turn is mostly a choice, so the song is only bent while the hand is calm: a little faster the way the
 * record turns, a little slower against it. A quick hand, or one that goes back and forth, takes hold of the song (`gripped`)
 * and has it until it lets go: from there the sound is the finger's own. On the song's own record (MUSIC) the hand has it at once.
 */
const TURN = Math.PI * 2;
/** 33 and a third turns a minute: one turn of the record is this much of the song, and turned at this speed it sounds as it should. */
export const TURN_SECONDS = 1.8;
export const PLATTER_SPEED = TURN / TURN_SECONDS;
/** Over this (radians a second), for at least so far, a hand on the whole record is scratching, not choosing. */
export const QUICK = 5.2;
const QUICK_FOR = 0.16;
/** Back and forth: at least this far one way and then this far the other, the turn round no longer ago than this. */
const WAY = 0.07;
const WAY_BACK_MS = 420;
/** And at least this quick on the way: setting a turn right by a hair, slowly, is still choosing. */
const WAY_SPEED = 2;
/** How much a calm hand bends the song: by this share of its own speed at `QUICK`. */
const BEND = 0.5;
/** On the song's own record, going on the same way for more than this runs through the song, up to so many times quicker. */
const RUN_AFTER = TURN * 0.8;
const RUN_FULL = TURN * 1.6;
const RUN_TIMES = 15 / TURN_SECONDS;
const SPEED_WINDOW = 60;

export type HandOn = 'deck' | 'song';

export class Hand {
  gripped: boolean;
  /** Seconds of the song the hand has moved since it took hold of it (or since it came down, for the song's own record). */
  by = 0;
  /** Radians a second, over the last moments. */
  speed = 0;
  /** How often it has turned round, for the small buzz at each. */
  turns = 0;
  private last: number;
  private trail: { at: number; angle: number }[];
  /** All it has moved, which way it goes, where that way began, and the farthest it has come on it. */
  private gone = 0;
  private way = 0;
  private from = 0;
  private edge = 0;
  private edgeAt: number;
  private best = 0;
  private quick = 0;

  constructor(
    private on: HandOn,
    angle: number,
    at: number,
  ) {
    this.gripped = on === 'song';
    this.last = angle;
    this.trail = [{ at, angle }];
    this.edgeAt = at;
  }

  /** The hand's angle now, unwound. True when it has just taken hold of the song. */
  move(angle: number, at: number): boolean {
    const by = angle - this.last;
    this.last = angle;
    this.trail.push({ at, angle });
    while (this.trail.length > 2 && at - this.trail[0].at > SPEED_WINDOW) this.trail.shift();
    const first = this.trail[0];
    this.speed = at - first.at < 4 ? 0 : ((angle - first.angle) / (at - first.at)) * 1000;
    if (by === 0) return false;

    this.best = Math.max(this.best, Math.abs(this.speed));
    const round = this.follow(by, at);
    if (this.gripped) {
      this.by += (by / TURN) * TURN_SECONDS * this.times();
      return false;
    }
    this.quick = Math.abs(this.speed) >= QUICK ? this.quick + Math.abs(by) : 0;
    if (!round && this.quick < QUICK_FOR) return false;
    this.gripped = true;
    return true;
  }

  /** True when the hand has just turned round. A shaking finger turns round by a hair all the time: only a way of some length counts. */
  private follow(by: number, at: number): boolean {
    this.gone += by;
    const on = (this.gone - this.edge) * (this.way || Math.sign(this.gone));
    if (on > 0) {
      this.edge = this.gone;
      this.edgeAt = at;
      if (this.way === 0 && Math.abs(this.gone) >= WAY) this.way = Math.sign(this.gone);
      return false;
    }
    if (this.way === 0 || on > -WAY) return false;
    const soon = at - this.edgeAt < WAY_BACK_MS && this.best >= WAY_SPEED;
    this.best = Math.abs(this.speed);
    this.way = -this.way;
    this.from = this.edge;
    this.edge = this.gone;
    this.edgeAt = at;
    if (soon) this.turns += 1;
    return soon;
  }

  /** How far it has gone on the way it is going. */
  private get far(): number {
    return Math.abs(this.edge - this.from);
  }

  /** Runs through the song when the song's own record is turned on and on the same way; never on the whole record. */
  private times(): number {
    if (this.on !== 'song' || this.far <= RUN_AFTER) return 1;
    return 1 + (RUN_TIMES - 1) * Math.min(1, (this.far - RUN_AFTER) / (RUN_FULL - RUN_AFTER));
  }

  /** The hand lies still: no move has come for a moment. */
  rest() {
    this.speed = 0;
    const last = this.trail[this.trail.length - 1];
    this.trail = [last];
  }

  /** How fast the song goes under a calm hand: 1 is its own speed. */
  get bend(): number {
    return 1 + BEND * Math.max(-1, Math.min(1, this.speed / QUICK));
  }

  /** How fast the song goes as the hand leaves it. */
  get rate(): number {
    return this.gripped ? (this.speed / PLATTER_SPEED) * this.times() : this.bend;
  }
}

/** Where the song goes on from: never before its start, never so near its end that it is over at once. */
export function songPlace(from: number, by: number, length: number): number {
  const last = Number.isFinite(length) && length > 0 ? Math.max(0, length - 0.5) : Infinity;
  return Math.max(0, Math.min(last, from + by));
}
