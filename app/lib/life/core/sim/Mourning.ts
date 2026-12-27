import type { Stage } from '../Stage';
import type { GoneCause } from '../shapes';
import type { Npc } from '../world/Npc';
import { can } from './ages';
import type { Causes } from './Causes';
import { DAY_MS, type DayClock } from './DayClock';
import { DEATHS } from './Population';
import type { Values } from './Values';

// Somebody dead that one of the living is still bound to (Npc.dead): all it keeps of them, since Memories forgets the gone.
export interface Dead {
  id: string;
  name: string;
  at: number; // when they died (the clock's elapsed)
  day: number; // ...and on which day
  x: number; // where they lived
  y: number;
  tie: 'partner' | 'child' | 'parent' | 'friend';
  why: { kind: string; count: number }[]; // what bound them: its best memories of them, as they were when they died
  hold: number; // how strongly it holds on now, 0-1
  fades: number; // how much of that goes in a day (0 = it never lets go)
  visited: number | null; // when it last went where they lived
  visits: number;
  shares: number; // how many times it left them food
}

const TIE = { partner: 0.3, child: 0.3, parent: 0.2, friend: 0 } as const;
const LIKING = 0.7; // what thinking the world of them (10) is worth, on top of the tie
const BOUND_FROM = 0.45; // weaker than this, they are missed and forgotten like anybody
const FOR_EVER = 0.8; // from here on it never fades
const FADE = 0.012; // a day, for the weakest bond there is; in between, less the stronger it was
const LET_GO = 0.25;
const COUNTS = 0.4; // from here they're still one of the household: counted in, and nobody takes their place
const VISIT_DAYS = 2; // days between visits at a hold of 1; twice as many at a half
const CHECK_MS = 3_600_000;

// THE DEAD STAY, for some. Whoever was close to somebody who died may stay bound to them: by how well it liked them, what they
// were to it, and how it holds LOYALTY. Bound, it goes where they lived (Brain: VISIT THE DEAD) and leaves them food there,
// the hungrier the stronger it holds on; counts them in when it asks for food; and turns a living suitor down for a dead
// partner (Social.meet). It fades day by day until it lets go, or, for the deepest, never does. No rolls: it's in who they
// were to each other. Kept on the living one; the dead are cleared from everything else as before.
export class Mourning {
  causes: Causes | null = null;
  // Is the food on somebody wanted for a child of theirs (the village's)? Then none of it is left at a grave.
  kept: ((npc: Npc) => boolean) | null = null;
  readonly stats = { bound: 0, letGo: 0, visits: 0, shares: 0, turnedDown: 0 };
  private nextCheck = 0;
  private agedTo: number;
  private untold: ((death: number) => void)[] = [];
  private cared: { id: string; by: Npc[] } = { id: '', by: [] };

  constructor(
    private clock: DayClock,
    private main: Stage,
    private values: (npc: Npc) => Values,
    private alone: (npc: Npc) => number = () => 0, // how long without the living (Brain.alone)
  ) {
    this.agedTo = clock.elapsed;
    // (Heard before anybody's memories of the one who has gone are cleared.)
    main.worldEvents.on('npc-removed', (gone: Npc, left: boolean, cause: GoneCause = 'other') => {
      this.cared = { id: gone.id, by: main.everyone.filter((n) => can(n, 'choose') && n.impressionOf(gone) >= 4) };
      if (!left && DEATHS.includes(cause)) for (const npc of main.everyone) this.bind(npc, gone);
    });
  }

  // The death is on record (`death` = its event): who stays bound comes after it, caused by it.
  told(death: number): void {
    for (const tell of this.untold.splice(0)) tell(death);
  }

  // Who thought the world of the one who went last (for the telling: they've forgotten by the time it's told).
  caredFor(id: string): readonly Npc[] {
    return this.cared.id === id ? this.cared.by : [];
  }

  private bind(npc: Npc, gone: Npc): void {
    if (!can(npc, 'choose')) return;
    const tie = npc.partner === gone ? 'partner' : gone.parents.includes(npc.data.name) ? 'child' : npc.parents.includes(gone.data.name) ? 'parent' : 'friend';
    const depth = Math.min(1, (LIKING * Math.max(0, npc.impressionOf(gone))) / 10 + TIE[tie]);
    const strong = Math.min(1, depth * (0.6 + (0.4 * this.values(npc).LOYALTY) / 100));
    if (strong < BOUND_FROM) return;
    const why = npc.memories.reasons(gone, this.clock.elapsed).filter((r) => r.n > 0).map(({ kind, count }) => ({ kind, count }));
    const fades = (FADE * Math.max(0, FOR_EVER - strong)) / (FOR_EVER - BOUND_FROM);
    npc.dead.push({ id: gone.id, name: gone.data.name, at: this.clock.elapsed, day: this.clock.day, x: gone.data.x, y: gone.data.y, tie, why, hold: strong, fades, visited: null, visits: 0, shares: 0 });
    this.stats.bound++;
    this.untold.push((causedBy) => this.causes?.event('bound', npc.id, `STILL WITH ${gone.data.name}`, { target: gone.id, causedBy, detail: { tie, hold: Math.round(strong * 100) } }));
  }

  // Call every step: once an hour, what fades fades.
  update(): void {
    const now = this.clock.elapsed;
    if (now < this.nextCheck) return;
    this.nextCheck = now + CHECK_MS;
    const days = (now - this.agedTo) / DAY_MS;
    this.agedTo = now;
    for (const npc of this.main.everyone) {
      if (!npc.dead.length) continue;
      // (Whoever has only the dead for company holds on to them longer.)
      for (const d of npc.dead) d.hold -= (d.fades * days) / (1 + this.alone(npc));
      for (const d of npc.dead.filter((d) => d.hold < LET_GO)) {
        this.stats.letGo++;
        this.causes?.event('let-go', npc.id, `LET ${d.name} GO`, { target: d.id, detail: { days: this.daysDead(d), visits: d.visits } });
      }
      npc.dead = npc.dead.filter((d) => d.hold >= LET_GO);
    }
  }

  daysDead(d: Dead): number {
    return Math.floor((this.clock.elapsed - d.at) / DAY_MS);
  }

  // The dead one `npc` would go to now (the brain asks): the one it holds on to most, of those it hasn't been to lately: the more
  // alone it is, the oftener.
  toVisit(npc: Npc): Dead | null {
    const due = npc.dead.filter((d) => this.clock.elapsed - (d.visited ?? d.at) >= (VISIT_DAYS * DAY_MS) / d.hold / (1 + this.alone(npc)));
    return due.reduce<Dead | null>((a, d) => (!a || d.hold > a.hold ? d : a), null);
  }

  // Would it leave them some of what it has? Not when its own hunger is stronger than its hold on them.
  shares(npc: Npc, d: Dead): boolean {
    return !this.kept?.(npc) && npc.life.value / Math.max(1, npc.life.max) > 1 - d.hold;
  }

  // It's where they lived. It leaves them some of what it has, if it would.
  visit(npc: Npc, id: string): void {
    const d = npc.dead.find((x) => x.id === id);
    if (!d) return;
    d.visited = this.clock.elapsed;
    d.visits++;
    this.stats.visits++;
    const item = this.shares(npc, d) ? npc.pouch?.takeFood() : null;
    if (item) {
      d.shares++;
      this.stats.shares++;
    }
    this.causes?.event('visited-dead', npc.id, item ? 'KEPT THEM A SHARE' : 'WENT WHERE THEY LIVED', { target: d.id, detail: { days: this.daysDead(d), hold: Math.round(d.hold * 100), item: item?.name.toUpperCase() ?? '' } });
  }

  // The dead it still counts as one of its own.
  countedIn(npc: Npc): Dead[] {
    return npc.dead.filter((d) => d.hold >= COUNTS);
  }

  // The dead partner nobody living may take the place of yet (null = it's free to love).
  keepsFaithWith(npc: Npc): Dead | null {
    return this.countedIn(npc).find((d) => d.tie === 'partner') ?? null;
  }
}
