import { pow } from './steady';
import type { Npc } from '../world/Npc';
import { YOU, type About } from './Memories';
import type { MindEvent } from './MindLog';

// Influence (docs/design/ink-and-control.md section 3; the conductor's step 22): how much each user holds over each
// character, in seven types named after the Ink hues. It is measured, never chosen, and nothing uses it yet.
//
// It is read from the character's own memories: when a memory is made (Social.remember), credit() works out which
// users it traces back to (a memory about a user's body, or one whose cause chain, at most causeDepth events back in
// the event log, reaches something the body did) and the memory keeps them (Memory.users), so it is saved with the
// memory and fades with it. view() adds them up by the data's shares (influence.json kinds), then one hop through
// those the character is tied to (partner, parents, children, friends, whoever feeds it). Wipes (influence.json
// wipes) are kept on the character (Npc.wipes, saved with it): memories from before one don't count for its types.
//
// Nothing here rolls random numbers or reads a clock (the time comes from the hooks: the clock's elapsed).

export type Hue = 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'indigo' | 'violet';

export interface InfluenceData {
  types: Hue[];
  names: Record<Hue, string>;
  max: number;
  perPoint: number;
  causeDepth: number;
  kinds: Record<string, Partial<Record<Hue, number>>>;
  deference: { scale: number; toViolet: number; toOwnHue: number; ignoreBelow: number; halfLifeDays: number; label: string };
  indirect: {
    share: number;
    hops: number;
    ties: Record<'partner' | 'parent' | 'child' | 'friend' | 'feeder', number>;
    friendFrom: number;
    feederWithinMs: number;
    feederKinds: string[];
    labels: Record<string, string>;
  };
  wipes: Record<string, { memories: string[]; types: 'all' | Hue[]; reason: string } | string>;
  show: { whyMost: number; minShown: number };
}

// One wipe of a user's influence over a character: the types cleared, up to when (the clock's elapsed), and why.
export interface InfluenceWipe {
  user: string;
  at: number;
  types: Hue[];
  reason: string;
}

// One cause of a user's influence: the type it moves, by how much, why (plain words), and through whom (null = its
// own memories of the user's deeds).
export interface InfluenceWhy {
  type: Hue;
  amount: number;
  reason: string;
  via: string | null;
}

// A user's influence over a character (.conductor/CONTRACTS.md step 22).
export interface InfluenceView {
  total: number;
  types: Record<Hue, number>;
  why: InfluenceWhy[];
  wiped: { types: Hue[]; reason: string }[];
}

export interface InfluenceHooks {
  owner: () => string | null; // whose body 'you' is (Dev Tools' OLD PLAYER BODY: the first user's), null = no body
  users: () => string[]; // the world's users
  people: () => readonly Npc[]; // the stage's characters
  now: () => number; // the clock's elapsed
  event: (id: number) => MindEvent | undefined; // an event in the log, by id (undefined = not kept any more)
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export class Influence {
  readonly stats = { credited: 0, throughChains: 0, wipes: 0 };

  constructor(
    readonly data: InfluenceData,
    private hooks: InfluenceHooks,
    private opinionMax = 10, // social.json max: a friend's tie is what it thinks of them over this
  ) {}

  get types(): Hue[] {
    return this.data.types;
  }

  // The users a memory `npc` is making about `about`, of `kind`, caused by event `cause`, traces back to: a memory
  // about the body is its user's; otherwise the cause chain (at most causeDepth events) is followed back, and any
  // event the body did credits its user. A memory of a wipe's kind that traces back to a user wipes that user's
  // influence of the wipe's types out (kept on the character, with the reason).
  credit(npc: Npc, about: About, kind: string, cause: number | null): string[] {
    const owner = this.hooks.owner();
    const users = new Set<string>();
    if (about === YOU && owner) users.add(owner);
    let id = cause;
    for (let i = 0; i < this.data.causeDepth && id !== null && id !== undefined; i++) {
      const e = this.hooks.event(id);
      if (!e) break;
      if (e.actor === YOU && owner && !users.has(owner)) {
        users.add(owner);
        this.stats.throughChains++;
      }
      // (a user's own wish: a dream it paid for)
      if (e.type === 'intent' && !users.has(e.actor) && this.hooks.users().includes(e.actor)) {
        users.add(e.actor);
        this.stats.throughChains++;
      }
      id = e.causedBy;
    }
    if (!users.size) return [];
    this.stats.credited++;
    const now = this.hooks.now();
    for (const w of Object.values(this.data.wipes)) {
      if (typeof w !== 'object' || !w.memories.includes(kind)) continue;
      const types = w.types === 'all' ? [...this.data.types] : w.types.filter((t) => this.data.types.includes(t));
      for (const user of users) {
        npc.wipes.push({ user, at: now, types, reason: w.reason });
        this.stats.wipes++;
      }
    }
    return [...users];
  }

  // `user`'s influence over `npc` from its own memories (no indirect share): each type's raw sum (not kept to 0-max),
  // and the causes.
  direct(npc: Npc, user: string): { raw: Record<Hue, number>; why: InfluenceWhy[] } {
    const now = this.hooks.now();
    const raw = this.zero();
    const why: InfluenceWhy[] = [];
    // Each type's wipe time (the latest wipe of it): memories made then or before don't count for it. Types with the
    // same wipe time are added up together.
    const cut = new Map<number | null, Hue[]>();
    for (const h of this.data.types) {
      let t: number | null = null;
      for (const w of npc.wipes) if (w.user === user && w.types.includes(h) && (t === null || w.at > t)) t = w.at;
      cut.set(t, [...(cut.get(t) ?? []), h]);
    }
    for (const [until, hues] of cut)
      for (const c of npc.memories.credited(user, now, () => until)) {
        const shares = this.data.kinds[c.kind];
        if (!shares) continue;
        for (const h of hues) {
          const amount = c.worth * (shares[h] ?? 0) * this.data.perPoint;
          if (!amount) continue;
          raw[h] += amount;
          why.push({ type: h, amount, reason: c.about === YOU ? c.label : `${c.about.data.name}: ${c.label}`, via: null });
        }
      }
    // Each time it put this user's idea above its own choice: to violet, and a share to the idea's own hue, fading by half
    // every halfLifeDays (influence.json deference).
    const def = this.data.deference;
    for (const d of npc.deference) {
      if (d.user !== user) continue;
      const faded = d.amount * pow(0.5, ((now - d.at) / (def.halfLifeDays * 86_400_000)));
      for (const [h, share] of [['violet', def.toViolet], [d.hue, def.toOwnHue]] as [Hue, number][]) {
        const wiped = npc.wipes.some((w) => w.user === user && w.types.includes(h) && w.at >= d.at);
        if (wiped || !this.data.types.includes(h) || !(faded * share)) continue;
        raw[h] += faded * share;
        why.push({ type: h, amount: faded * share, reason: def.label, via: null });
      }
    }
    return { raw, why };
  }

  // Who `npc` is tied to, and how strongly (0-1), with the tie's name: partner, parents, children, friends (what it
  // thinks of them, from friendFrom), and whoever fed it most lately. The strongest tie to each one counts.
  ties(npc: Npc): Map<Npc, { tie: number; kind: string }> {
    const d = this.data.indirect;
    const people = this.hooks.people();
    const out = new Map<Npc, { tie: number; kind: string }>();
    const add = (p: Npc | undefined | null, tie: number, kind: string) => {
      if (!p || p === npc || !people.includes(p) || tie <= 0) return;
      const was = out.get(p);
      if (!was || tie > was.tie) out.set(p, { tie: Math.min(1, tie), kind });
    };
    add(npc.partner, d.ties.partner, 'partner');
    for (const name of npc.parents) add(people.find((p) => p.data.name === name), d.ties.parent, 'parent');
    for (const p of people) if (p.parents.includes(npc.data.name)) add(p, d.ties.child, 'child');
    for (const [p, n] of npc.memories.others()) if (n >= d.friendFrom) add(p, d.ties.friend * Math.min(1, n / this.opinionMax), 'friend');
    add(this.feederOf(npc), d.ties.feeder, 'feeder');
    return out;
  }

  // Whoever fed it most lately (null = nobody).
  feederOf(npc: Npc): Npc | null {
    const d = this.data.indirect;
    const fed = new Map<Npc, number>();
    for (const { about, memory } of npc.memories.recent(d.feederKinds, this.hooks.now() - d.feederWithinMs))
      if (about !== YOU) fed.set(about, (fed.get(about) ?? 0) + memory.value);
    let feeder: Npc | null = null;
    for (const [p, n] of fed) if (n > 0 && (!feeder || n > (fed.get(feeder) ?? 0))) feeder = p;
    return feeder;
  }

  // `user`'s influence over `npc`: its own memories of the user's deeds, plus a share of the user's influence over each
  // one it's tied to (one hop: their own memories only), each type kept between 0 and max. Null = none at all.
  view(npc: Npc, user: string): InfluenceView | null {
    const d = this.data.indirect;
    const { raw, why } = this.direct(npc, user);
    if (d.hops > 0 && d.share > 0)
      for (const [p, { tie, kind }] of this.ties(npc)) {
        const theirs = this.direct(p, user).raw;
        for (const h of this.data.types) {
          const amount = d.share * tie * Math.min(this.data.max, Math.max(0, theirs[h]));
          if (amount <= 0) continue;
          raw[h] += amount;
          why.push({ type: h, amount, reason: `VIA ${p.data.name}, ${d.labels[kind] ?? kind.toUpperCase()}`, via: p.id });
        }
      }
    const types = this.zero();
    for (const h of this.data.types) types[h] = r1(Math.min(this.data.max, Math.max(0, raw[h])));
    const wiped = npc.wipes.filter((w) => w.user === user).map((w) => ({ types: [...w.types], reason: w.reason }));
    const total = r1(this.data.types.reduce((a, h) => a + types[h], 0));
    const shown = why.map((y) => ({ ...y, amount: r1(y.amount) })).filter((y) => y.amount !== 0);
    if (!total && !shown.length && !wiped.length) return null;
    shown.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
    return { total, types, why: shown, wiped };
  }

  // Every user's influence over `npc` (users with none left out).
  all(npc: Npc): Record<string, InfluenceView> {
    const out: Record<string, InfluenceView> = {};
    for (const u of this.hooks.users()) {
      const v = this.view(npc, u);
      if (v) out[u] = v;
    }
    return out;
  }

  private zero(): Record<Hue, number> {
    return Object.fromEntries(this.data.types.map((h) => [h, 0])) as Record<Hue, number>;
  }
}
