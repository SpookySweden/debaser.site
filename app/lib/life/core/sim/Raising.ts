import type { Npc } from '../world/Npc';
import type { Stage } from '../Stage';
import { can, isBaby, isSmall } from './ages';
import type { Causes } from './Causes';
import type { DayClock } from './DayClock';
import { hypot } from './steady';
import type { Values } from './Values';

const HOUR_MS = 3_600_000;
/** How much somebody who isn't family must care before they pick a child up. */
const WILLING = 0.35;
/** Below this share of a full heart, nobody takes on a child that isn't their own. */
const TOO_HUNGRY = 0.3;
/** On the road, how near (px) somebody must be to a child to take it on. */
const BESIDE = 128;

/** Is `n` where the child is: in its settlement, or beside it on the road? (Nobody takes a child from another village.) */
const here = (n: Npc, child: Npc): boolean => (child.settlement === null ? hypot(n.x - child.x, n.y - child.y) <= BESIDE : n.settlement === child.settlement);

/** Why somebody would pick a child up, or wouldn't: how much (0-1), and the thing in them that weighed most. */
export type Willing = { npc: Npc; much: number; why: string };

// WHO RAISES A SMALL CHILD. One under five belongs to somebody (Npc.carer): whoever gave birth to it, at first. A baby is
// carried, so it is wherever they are (from five to 13 they only still feed it); a small child keeps beside them and sleeps where they sleep. When that one dies or
// goes, the others are asked at once, and every hour after: its own family first, then whoever has it in them, by what they
// thought of the child and of the one who died, and by how they hold life and sharing. No roll: the same people decide the
// same. If nobody will, it lies where it was left. Both are in the event log with their reasons ('took-in', 'left-alone').
export class Raising {
  causes: Causes | null = null;
  private nextAsk = 0;
  private untold: ((death: number | null) => void)[] = []; // what was decided as somebody went, until their going is on record

  constructor(
    private clock: DayClock,
    private main: Stage,
    private values: (npc: Npc) => Values,
  ) {
    // (Heard before anybody forgets the one who has gone: what they thought of them counts.)
    main.worldEvents.on('npc-removed', (gone: Npc, left: boolean) => {
      for (const child of main.everyone) {
        if (child.carer !== gone) continue;
        child.carer = null;
        if (isSmall(child)) this.findCarer(child, gone, left);
      }
    });
  }

  // The going is on record (`death` = its event): what became of the children comes after it, caused by it.
  told(death: number | null): void {
    for (const tell of this.untold.splice(0)) tell(death);
  }

  // Call every step, once everybody has walked.
  update(): void {
    const ask = this.clock.elapsed >= this.nextAsk;
    if (ask) this.nextAsk = this.clock.elapsed + HOUR_MS;
    for (const child of this.main.everyone) {
      if (!isSmall(child)) {
        if (can(child, 'fend')) child.carer = null; // (till then whoever raised it still feeds it: Population.youngOf)
        continue;
      }
      if (!child.carer && ask) this.findCarer(child, null, false);
      const by = child.carer;
      if (!by || child.journey) continue;
      [child.data.x, child.data.y] = [by.data.x, by.data.y];
      if (isBaby(child)) child.place(by.x, by.y);
    }
  }

  // The ones who could take `child`, the most willing first. `gone` = the one who had it.
  asked(child: Npc, gone: Npc | null): Willing[] {
    return this.main.everyone
      .filter((n) => n !== child && n !== gone && can(n, 'care') && here(n, child))
      .map((n) => this.willing(n, child, gone))
      .sort((a, b) => b.much - a.much || (a.npc.id < b.npc.id ? -1 : 1));
  }

  /**
   * How close `npc` is to a child, 0-1: its own or its own blood; else what it has come to think of it, and how it holds life and sharing,
   * as when it was asked to take it in. (How far a child's hunger is its own: HardTimes.ts.)
   */
  bond(npc: Npc, child: Npc): number {
    return this.blood(npc, child, null)?.much ?? Math.min(1, Math.max(0, this.heartFor(npc, child, null).reduce((a, [, n]) => a + n, 0)));
  }

  private blood(npc: Npc, child: Npc, gone: Npc | null): Willing | null {
    if (child.parents.includes(npc.data.name)) return { npc, much: 1, why: 'MY CHILD' };
    if (npc.parents.some((p) => child.parents.includes(p))) return { npc, much: 0.95, why: 'MY OWN BLOOD' };
    const parents = this.main.everyone.filter((p) => child.parents.includes(p.data.name));
    if (gone && child.parents.includes(gone.data.name)) parents.push(gone);
    if (parents.some((p) => p.parents.includes(npc.data.name))) return { npc, much: 0.9, why: 'MY OWN BLOOD' };
    return null;
  }

  private heartFor(npc: Npc, child: Npc, gone: Npc | null): [string, number][] {
    const v = this.values(npc);
    return [
      ['FOND OF THE CHILD', (0.6 * npc.impressionOf(child)) / 10],
      [gone && npc.impressionOf(gone) < 0 ? 'NO LOVE FOR THE PARENT' : 'FOR THE PARENT', gone ? (0.4 * npc.impressionOf(gone)) / 10 : 0],
      [v.LIFE > 0 ? 'A LIFE IS A LIFE' : 'ONE LIFE LESS IS NOTHING', (0.4 * v.LIFE) / 100],
      [v.SHARING > 0 ? 'THERE IS ENOUGH TO SHARE' : 'ONE MORE MOUTH', (0.3 * v.SHARING) / 100],
    ];
  }

  private willing(npc: Npc, child: Npc, gone: Npc | null): Willing {
    const blood = this.blood(npc, child, gone);
    if (blood) return blood;
    if (npc.life.value < npc.life.max * TOO_HUNGRY) return { npc, much: 0, why: 'STARVING' };
    const parts: [string, number][] = [
      ...this.heartFor(npc, child, gone),
      ['HANDS FULL', this.main.everyone.some((c) => c.carer === npc && isBaby(c)) ? -0.5 : 0],
    ];
    const much = parts.reduce((a, [, n]) => a + n, 0);
    const way = much >= WILLING ? 1 : -1;
    const [why, by] = parts.reduce((a, b) => (b[1] * way > a[1] * way ? b : a));
    return { npc, much, why: by * way > 0 ? why : 'IT WAS NOTHING TO THEM' };
  }

  private findCarer(child: Npc, gone: Npc | null, left: boolean): void {
    const asked = this.asked(child, gone);
    const best = asked[0];
    if (best && best.much >= WILLING) {
      child.carer = best.npc;
      if (isBaby(child)) child.place(best.npc.x, best.npc.y);
      this.record(gone, (causedBy) => this.causes?.event('took-in', best.npc.id, best.why, { target: child.id, causedBy, detail: { from: gone?.data.name ?? '', left } }));
      return;
    }
    child.carer = null;
    // (Said once, when it's left: not again every hour nobody comes.)
    const why = asked.slice(0, 3).map((w) => `${w.npc.data.name}: ${w.why}`).join('; ');
    if (gone) this.record(gone, (causedBy) => this.causes?.event('left-alone', child.id, 'NOBODY TOOK IT', { causedBy, detail: { from: gone.data.name, left, why } }));
  }

  private record(gone: Npc | null, tell: (causedBy: number | null) => void): void {
    if (gone) this.untold.push(tell);
    else tell(null);
  }
}
