/**
 * How a dial of THE DISC turns (docs/disc.md, the laws of motion). Pure: time goes in, an angle comes out, so a check can
 * hold it without a browser.
 *
 * Held, the angle is the finger's own. Let go, it runs on against friction; once slow it is caught by the notch nearest to
 * where it was going and drops into it, a hair past and back. Notch `i` is at the top when the angle is `-i * step`.
 */
export const RECORD_FRICTION = 3.4;
export const DIAL_FRICTION = 7;
export const CAUGHT_BELOW = 2.4;
export const LOOK_AHEAD = 0.2;
/** So much of the way to the next record (with what the hand's speed adds) and it comes. */
const ONE_AFTER = 0.2;
const SPRING = 17;
const DAMPING = 0.72;
/** A turn asked for by a tap or a key, over several notches, goes a little slower so the eye can follow. */
const SENT_SPRING = 12;
const SENT_DAMPING = 0.86;
const SUBSTEP = 1 / 240;
/** The hand's speed is the last this many milliseconds of it. */
const SPEED_WINDOW = 80;
const MAX_SPEED = 26;

export type SpinEvent = 'tick' | 'land';

export class Spin {
  angle: number;
  speed = 0;
  mode: 'rest' | 'held' | 'free' | 'caught' = 'rest';
  /** The notch it is resting on, or going to. */
  target: number;
  private sent = false;
  private passed: number;
  private landed = true;
  private trail: { at: number; angle: number }[] = [];
  private grip = 0;
  private rawHeld = 0;

  constructor(
    readonly step: number,
    /** How hard it is braked once let go. The small dial is braked more: one swipe, one part. */
    private friction: number,
    /** How many notches, or null for a full ring that has no end. */
    public ends: number | null,
    start = 0,
  ) {
    this.target = start;
    this.angle = -start * step;
    this.passed = start;
  }

  /** The notch at the top now. */
  get notch(): number {
    const at = Math.round(-this.angle / this.step);
    return this.ends === null ? at : Math.min(this.ends - 1, Math.max(0, at));
  }

  /** Puts it on a notch at once, silently. */
  set(notch: number) {
    this.target = notch;
    this.angle = -notch * this.step;
    this.speed = 0;
    this.mode = 'rest';
    this.passed = notch;
    this.landed = true;
  }

  hold(finger: number, now: number) {
    this.mode = 'held';
    this.speed = 0;
    this.grip = this.angle - finger;
    this.rawHeld = this.angle;
    this.trail = [{ at: now, angle: this.angle }];
  }

  /** `finger` is the finger's own angle, unwound by the caller so that it never jumps by a full turn. */
  move(finger: number, now: number) {
    if (this.mode !== 'held') return;
    this.rawHeld = finger + this.grip;
    this.angle = this.atTheEnds(this.rawHeld);
    this.trail.push({ at: now, angle: this.angle });
    while (this.trail.length > 2 && now - this.trail[0].at > SPEED_WINDOW) this.trail.shift();
  }

  /** Past the first or the last notch a dial gives a third of the way. */
  private atTheEnds(angle: number): number {
    if (this.ends === null) return angle;
    const last = -(this.ends - 1) * this.step;
    if (angle > 0) return angle / 3;
    if (angle < last) return last + (angle - last) / 3;
    return angle;
  }

  release(now: number, still: boolean) {
    if (this.mode !== 'held') return;
    const first = this.trail[0];
    const last = this.trail[this.trail.length - 1];
    const ms = last.at - first.at;
    const resting = now - last.at > SPEED_WINDOW;
    this.speed = resting || ms < 8 ? 0 : Math.max(-MAX_SPEED, Math.min(MAX_SPEED, ((last.angle - first.angle) / ms) * 1000));
    if (still) {
      this.set(this.within(Math.round(-this.angle / this.step + Math.sign(-this.speed) * (Math.abs(this.speed) > 1 ? 0.5 : 0))));
      return;
    }
    this.mode = 'free';
  }

  /** Let go of among records in a crate: on to the next, back to the last, or not far enough and it stays. Never more than one. */
  releaseOne(now: number, still: boolean) {
    if (this.mode !== 'held') return;
    const from = this.target;
    this.release(now, false);
    const along = -(this.angle + this.speed * LOOK_AHEAD) / this.step - from;
    this.target = from + (Math.abs(along) < ONE_AFTER ? 0 : Math.sign(along));
    if (still) {
      this.set(this.target);
      return;
    }
    this.mode = 'caught';
    this.sent = false;
    this.landed = false;
  }

  /** Sent to a notch by a tap, a key or an address. */
  go(notch: number) {
    this.target = this.within(notch);
    this.mode = 'caught';
    this.sent = true;
    this.landed = false;
  }

  /** A small push that comes straight back to the same notch: how the record shows that it turns. */
  nudge(speed: number) {
    if (this.mode !== 'rest') return;
    this.speed = speed;
    this.mode = 'caught';
    this.sent = true;
    this.landed = true;
  }

  private within(notch: number): number {
    return this.ends === null ? notch : Math.min(this.ends - 1, Math.max(0, notch));
  }

  /** As good as at rest: the last hair of settling, which a press need not wait for. Puts it there. */
  settle(): boolean {
    if (this.mode !== 'caught' || Math.abs(this.angle + this.target * this.step) > 0.03 || Math.abs(this.speed) > 0.9) return false;
    this.set(this.target);
    return true;
  }

  /** On its way still: held, running on, or not yet dropped into its notch (the last wobble in the notch no longer counts). */
  get underWay(): boolean {
    return this.mode === 'held' || this.mode === 'free' || (this.mode === 'caught' && !this.landed);
  }

  get moving(): boolean {
    return this.mode !== 'rest';
  }

  /** Lets `seconds` pass. Returns what was felt on the way. */
  pass(seconds: number, felt: (event: SpinEvent, speed: number) => void) {
    let left = Math.min(seconds, 0.3);
    while (left > 0 && (this.mode === 'free' || this.mode === 'caught')) {
      const dt = Math.min(SUBSTEP, left);
      left -= dt;
      if (this.mode === 'free') {
        this.speed *= Math.exp(-this.friction * dt);
        this.angle += this.speed * dt;
        const beyond = this.ends !== null && (this.angle > 0 || this.angle < -(this.ends - 1) * this.step);
        if (beyond || Math.abs(this.speed) < CAUGHT_BELOW) {
          this.target = this.within(Math.round(-(this.angle + this.speed * LOOK_AHEAD) / this.step));
          this.mode = 'caught';
          this.sent = false;
          this.landed = false;
        }
      } else {
        const spring = this.sent ? SENT_SPRING : SPRING;
        const damping = this.sent ? SENT_DAMPING : DAMPING;
        const off = this.angle + this.target * this.step;
        this.speed += (-spring * spring * off - 2 * damping * spring * this.speed) * dt;
        this.angle += this.speed * dt;
        const nowOff = this.angle + this.target * this.step;
        if (!this.landed && (Math.abs(nowOff) < 0.02 || nowOff * off < 0)) {
          this.landed = true;
          this.passed = this.target;
          felt('land', this.speed);
        }
        if (Math.abs(nowOff) < 0.0006 && Math.abs(this.speed) < 0.01) {
          this.angle = -this.target * this.step;
          this.speed = 0;
          this.mode = 'rest';
        }
      }
    }
    const at = this.notch;
    if (at !== this.passed) {
      this.passed = at;
      felt('tick', this.speed);
    }
  }
}
