/**
 * THE APPROACH, the pace: sixty webs a second where the card can hold that, and an even thirty where it can't. Uneven is what
 * jerks (one picture after 17 ms, the next after 33), so a card that misses now and then is given the slower, even pace, and keeps
 * it: it goes back only once it has long been quick enough with room to spare. The hand is heavy by time, not by pictures, so it
 * moves the same at both.
 */
export const QUICK = 1000 / 60;
export const EVEN = 1000 / 30;
/** Judged over so many pictures; back to the quick pace after so many, all but one in twenty of them under `ROOM` ms on the card. */
const JUDGED = 24;
const LONG = 150;
const ROOM = 9.5;
/** More than one in eight late, or the card over this one time in eight: too much for sixty. */
const OVER = 14.5;

export class ClothPace {
  /** ms from one web to the next. */
  goal = QUICK;
  /** The screen's own beat, in ms: the shortest the ticks come after one another as a rule. */
  private beat = QUICK;
  private readonly beats: number[] = [];
  private late: boolean[] = [];
  private card: number[] = [];

  /** The screen beat `since` ms after the one before. */
  tick(since: number): void {
    if (!(since > 2 && since < 100)) return;
    this.beats.push(since);
    if (this.beats.length < 30) return;
    const sorted = [...this.beats].sort((a, b) => a - b);
    this.beat = Math.max(4, Math.min(34, sorted[6]));
    this.beats.length = 0;
  }

  /** Whether a web is due, so many ms after the last one. */
  due(since: number): boolean { return since >= this.goal - Math.min(this.beat, this.goal) / 2; }

  /** A web came so many ms after the last, while it moved. */
  came(since: number): void {
    if (this.goal !== QUICK) return;
    this.late.push(since > Math.max(QUICK, this.beat) * 1.4);
    if (this.late.length > JUDGED) this.late.shift();
    if (this.late.length === JUDGED && this.late.filter(Boolean).length > JUDGED / 8) this.slower();
  }

  /** What webs took the card, in ms, where the browser tells. */
  took(ms: readonly number[]): void {
    for (const one of ms) {
      this.card.push(one);
      if (this.card.length > LONG) this.card.shift();
      if (this.goal === QUICK) { const now = this.card.slice(-JUDGED); if (now.length === JUDGED && now.filter((v) => v > OVER).length > JUDGED / 8) this.slower(); }
      else if (this.card.length === LONG && this.card.filter((v) => v > ROOM).length <= LONG / 20) { this.goal = QUICK; this.card = []; this.late = []; }
    }
  }

  private slower(): void { this.goal = EVEN; this.card = []; this.late = []; }
}
