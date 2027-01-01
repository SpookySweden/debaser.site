/**
 * THE APPROACH, the pace: sixty webs a second where the computer can hold that, and an even thirty where it can't. Uneven is what
 * jerks (one picture after 17 ms, the next after 33), so one that is late now and then is given the slower, even pace. Only late
 * webs are counted, never the card's own milliseconds: at thirty a small chip slows its clock down and looks too slow for sixty
 * though it is not. Sixty is tried again when the eye has come to rest, never in the middle of a move; each time that fails, for a
 * picture of this size, it waits longer before the next. The hand is heavy by time, not by pictures, so it moves the same at both.
 * (A try lost while the web's tiles were still coming in isn't held against it, once.)
 *
 * Where even the thirty isn't held at this size, `tooFine` says so: the page then takes larger dots, once.
 */
export const QUICK = 1000 / 60;
export const EVEN = 1000 / 30;
/** Judged over so many webs, and over so many when sixty is tried again: more than one in eight late is too many. */
const JUDGED = 24;
const AGAIN = 12;
/** At rest so long before sixty is tried again, and first after so long, then each time so many times longer (ms). */
const REST = 400;
const WAIT = 10000;
const LONGER = 6;

/** At thirty: a late web weighs one, and every so many that came in time take one away; with so many it isn't held. (One late in two hundred is borne.) */
const FORGIVES = 100;
const BORNE = 4;

type Verdict = { slow: boolean; failed: number; since: number; /** A try was lost while tiles came, and forgiven. */ spared: boolean };
const fresh = (): Verdict => ({ slow: false, failed: 0, since: 0, spared: false });

export class ClothPace {
  /** ms from one web to the next. */
  goal = QUICK;
  /** The screen's own beat, in ms: the shortest the ticks come after one another as a rule. */
  private beat = QUICK;
  private readonly beats: number[] = [];
  private readonly late: boolean[] = [];
  /** The webs judged so far had tiles coming in beside them. */
  private beside = 0;
  private weight = 0;
  /** An even thirty is not held at this size. */
  tooFine = false;
  private restsFrom = -1;
  /** What was found for each size of the picture. */
  private readonly verdicts = new Map<string, Verdict>();
  private verdict: Verdict = fresh();

  /** The picture's size from now on. */
  size(cells: number, high: number): void {
    const key = `${cells}x${high}`;
    const known = this.verdicts.get(key) ?? fresh();
    this.verdicts.set(key, known);
    this.verdict = known;
    this.goal = known.slow ? EVEN : QUICK;
    this.late.length = 0;
    this.beside = 0;
    this.weight = 0;
    this.tooFine = false;
  }

  /** The screen beat `since` ms after the one before. */
  tick(since: number): void {
    if (!(since > 2 && since < 100)) return;
    this.beats.push(since);
    if (this.beats.length < 30) return;
    this.beats.sort((a, b) => a - b);
    this.beat = Math.max(4, Math.min(34, this.beats[6]));
    this.beats.length = 0;
  }

  /** Whether a web is due, so many ms after the last one. */
  due(since: number): boolean { return since >= this.goal - Math.min(this.beat, this.goal) / 2; }

  /** A web came now, so many ms after the last, while it moved. `held`: the card still had the one before when it was due; `coming`: tiles are still on their way. */
  came(now: number, since: number, held = false, coming = false): void {
    this.restsFrom = -1;
    if (this.goal !== QUICK) {
      // (Held at thirty: the one before took the card longer than an even thirty has.)
      this.weight = held || since > Math.max(EVEN, this.beat) * 1.4 ? this.weight + 1 : Math.max(0, this.weight - 1 / FORGIVES);
      if (this.weight >= BORNE) this.tooFine = true;
      return;
    }
    if (coming) this.beside += 1;
    const over = this.verdict.failed > 0 ? AGAIN : JUDGED;
    this.late.push(since > Math.max(QUICK, this.beat) * 1.4);
    while (this.late.length > over) this.late.shift();
    if (this.late.length < over) return;
    let many = 0;
    for (const one of this.late) if (one) many += 1;
    if (many <= over / 8) return;
    this.goal = EVEN;
    this.late.length = 0;
    this.verdict.slow = true;
    if (this.beside > 0 && !this.verdict.spared) this.verdict.spared = true; else this.verdict.failed += 1;
    this.beside = 0;
    this.verdict.since = now;
  }

  /** Nothing moves now. */
  still(now: number): void {
    if (this.restsFrom < 0) this.restsFrom = now;
    const v = this.verdict;
    if (!v.slow || now - this.restsFrom < REST || now - v.since < WAIT * LONGER ** (v.failed - 1)) return;
    v.slow = false;
    this.beside = 0;
    this.goal = QUICK;
  }
}
