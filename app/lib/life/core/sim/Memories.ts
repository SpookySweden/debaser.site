import { pow, log, cos } from './steady';
import type { Npc } from '../world/Npc';
import type { BelieveData, Claim, FirmnessData, Phrase } from './talkMath';
import type { UpbringingData } from './Upbringing';
import type { ValuesData } from './Values';

// Shape of /public/data/minds.json.
export interface MindsData {
  updateEveryMs: number; // how often memories are tidied up (faded, forgotten), game time
  fadeShare: number; // a timed memory counts in full for this share of its time, then fades to nothing
  stackFactor: number; // default: each older memory of the same kind counts this much of the one before
  chemistry: { mean: number; spread: number; goodChance: number };
  family?: { bond: number }; // what a parent and its child are to each other from the start (MY CHILD, MY PARENT; 0 = nothing)
  values: ValuesData; // what characters hold right or wrong (Values.ts)
  firmness: FirmnessData; // how set in its ways a character is (talkMath.ts)
  talk: TalkData; // what else happens in moments together: insults, deep talks, gossip, persuasion (Social.ts)
  chat: ChatTalkData; // what you can say about others, and to change minds, in the chat (Reactions.ts, Social.ts)
  infamy: { enabled: boolean; share: number; minChange: number; from: string; badStory: string; goodStory: string };
  growing: UpbringingData; // growing up: nurture, learning from life, shocks, growth moments (Upbringing.ts)
  kinds: Record<string, MemoryKind>;
}

// minds.json talk: moments together besides a chat.
export interface TalkData {
  enabled: boolean;
  insult: { chance: number; dislikeFrom: number; value: number };
  deep: { chance: number; chemistryFrom: number; likeFrom: number; value: number };
  gossip: { chance: number; minTell: number; recentMs: number; retell: number; exaggerate: number; exaggerateBy: number; minHeard: number; believe: BelieveData; note: string };
  persuade: { chance: number; strongFrom: number; likeFrom: number; step: number };
  lines: Record<'insult' | 'deep' | 'gossip' | 'persuade', string[]>;
}

// minds.json chat: what you say about others (claims) and to change minds (persuasion).
export interface ChatTalkData {
  hearsay: number;
  minHeard: number;
  believe: BelieveData;
  caught: { lied: number; liedAboutMe: number; toldOn: number };
  stopWords: string[];
  claims: Claim[];
  persuade: { likeFrom: number; likeFull: number; step: number; against: number; phrases: Phrase[] };
  lines: Record<string, string[]>;
  notes: { caught: string; liedAboutMe: string };
}

// One kind of memory (minds.json `kinds`).
export interface MemoryKind {
  label: string; // how it reads in Info: {name} = who it was about, {item} = the food
  lastsMs?: number; // how long it's remembered (game time); left out = for good
  stack?: number; // how many of it, about the same one, count at once (a new one replaces the oldest; default 1)
  stackFactor?: number; // each older one counts this much of the one before it (default: MindsData.stackFactor)
  running?: { min: number; max: number; fadePerDay: number }; // one running total instead (like chats)
  told?: string; // how it reads passed on as gossip ({teller} = the one who remembers it); none = it isn't passed on
}

// Gossip it believed (minds.json): bad, or good.
export const HEARD_BAD = 'heardBad';
export const HEARD_GOOD = 'heardGood';

// Memories about the player's character (everyone else is an Npc).
export const YOU = 'you';
export type About = Npc | typeof YOU;

// One memory: its kind, what it's worth (for a running total: the total now), when it happened (game time: the
// clock's elapsed; for a running total, when it last changed), and the names in its label.
export interface Memory {
  kind: string;
  value: number;
  at: number;
  name?: string;
  item?: string;
  ev?: number; // the minds' event log id of the event it was logged as (MindLog.ts: what a goal it leads to was caused by)
  // Heard, not seen (gossip: MINDS.md's beliefs): who told it, what happened, the act it was (acts.json: judged again
  // by whoever it's passed on to) and how many times it has been passed on (1 = told by one who saw it).
  from?: string;
  story?: string;
  act?: string;
  hops?: number;
  // The users whose deeds it traces back to (Influence.ts: a memory about a user's body, or one whose cause chain
  // reaches what the body did). Left out = nobody's.
  users?: string[];
}

// What a memory can say besides its worth: the names in its label, its event, and where it was heard.
export type MemoryNames = Partial<Pick<Memory, 'name' | 'item' | 'ev' | 'from' | 'story' | 'act' | 'hops' | 'users'>>;

// A memory as saved: who it's about, by name (null = the player's character).
export interface SavedMemory extends Memory {
  about: string | null;
}

// One reason behind an opinion (all the memories of one kind about one character), for Info: how it reads (the
// newest one's label), what it adds up to, how many there are, and how long until it's forgotten (null = for good,
// or a running total that fades slowly).
export interface Reason {
  kind: string;
  label: string;
  n: number;
  count: number;
  leftMs: number | null;
}

const DAY_MS = 86_400_000;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

// What one character remembers about the others (and about the player's character): the memory ledger, like
// RimWorld's thoughts. What it thinks of someone is the sum of its memories about them, each kind rounded to a whole
// number, kept between min and max (social.json). Timed memories hold their full worth for fadeShare of their time,
// then fade away; several of one kind count less and less (stack, stackFactor); small repeated things are one running
// total that fades towards nothing (chats). What it thinks is worked out when a memory is added, and again on
// update() (call it every so often: Social does, every updateEveryMs), so reading it is quick.
export class Memories {
  private lists = new Map<About, Memory[]>();
  private opinions = new Map<About, number>();
  private othersNow: Map<Npc, number> | null = null; // others(), until what it thinks of someone changes
  private lastUpdate: number | null = null;
  may: ((kind: string, value: number) => boolean) | null = null; // can it hold this yet (ages.ts)? null = anything
  private data: MindsData;
  private range: { min: number; max: number };

  // (Plain fields, not constructor parameters: npm test runs this file in Node, which only strips types.)
  constructor(data: MindsData, range: { min: number; max: number }) {
    this.data = data;
    this.range = range;
  }

  // What it thinks of them (0 = no memories of them).
  opinion(about: About): number {
    return this.opinions.get(about) ?? 0;
  }

  // Every other character it remembers, and what it thinks of them (worked out again only when that changes).
  others(): ReadonlyMap<Npc, number> {
    if (this.othersNow) return this.othersNow;
    const out = new Map<Npc, number>();
    for (const [about, n] of this.opinions) if (about !== YOU) out.set(about, n);
    return (this.othersNow = out);
  }

  // How many memories it has.
  get count(): number {
    let n = 0;
    for (const list of this.lists.values()) n += list.length;
    return n;
  }

  // Remembers something about `about`, worth `value` (+ liked, - disliked), `now` = the clock's elapsed.
  add(about: About, kind: string, value: number, now: number, names: MemoryNames = {}): void {
    const k = this.data.kinds[kind];
    if (!k) {
      console.warn(`minds.json has no memory kind "${kind}"`);
      return;
    }
    if (!value || this.may?.(kind, value) === false) return;
    if (names.ev !== undefined && k.running) names = { ...names, ev: undefined }; // (running totals aren't logged)
    const list = this.lists.get(about) ?? [];
    if (k.running) {
      let m = list.find((x) => x.kind === kind);
      if (!m) list.push((m = { kind, value: 0, at: now }));
      m.value = clamp(m.value + value, k.running.min, k.running.max);
      m.at = now;
      if (names.users?.length) m.users = [...new Set([...(m.users ?? []), ...names.users])];
    } else {
      // Too many of this kind already: the oldest make room.
      const same = list.filter((x) => x.kind === kind).sort((a, b) => a.at - b.at);
      for (let i = 0; i <= same.length - Math.max(1, k.stack ?? 1); i++) list.splice(list.indexOf(same[i]), 1);
      const m: Memory = { kind, value, at: now };
      if (names.name) m.name = names.name;
      if (names.item) m.item = names.item;
      if (names.ev !== undefined) m.ev = names.ev;
      if (names.users?.length) m.users = [...names.users];
      copyHeard(names, m);
      list.push(m);
    }
    this.lists.set(about, list);
    this.setOpinion(about, this.total(list, now));
  }

  // Fades running totals, forgets what's run out (and kinds no longer in minds.json), and works out again what it
  // thinks of everyone. `now` = the clock's elapsed.
  update(now: number): void {
    const dt = this.lastUpdate === null ? 0 : Math.max(0, now - this.lastUpdate);
    this.lastUpdate = now;
    for (const [about, list] of this.lists) {
      const kept = list.filter((m) => {
        const k = this.data.kinds[m.kind];
        if (!k) return false;
        if (k.running) {
          const step = (k.running.fadePerDay * dt) / DAY_MS;
          m.value = Math.abs(m.value) <= step ? 0 : m.value - Math.sign(m.value) * step;
          return Math.abs(m.value) >= 0.01;
        }
        return k.lastsMs === undefined || now - m.at < k.lastsMs;
      });
      if (kept.length) {
        this.lists.set(about, kept);
        this.setOpinion(about, this.total(kept, now));
      } else {
        this.lists.delete(about);
        this.setOpinion(about, null);
      }
    }
  }

  // Forgets everything about them (e.g. they're gone).
  forget(about: About): void {
    this.lists.delete(about);
    this.setOpinion(about, null);
  }

  // Does it remember anything about them?
  knows(about: About): boolean {
    return this.lists.has(about);
  }

  // Its memories of these kinds since `since` (the clock's elapsed), newest first, with who they're about (the
  // brain's REPAY A KINDNESS looks for who gave it something).
  recent(kinds: string[], since: number): { about: About; memory: Memory }[] {
    const out: { about: About; memory: Memory }[] = [];
    for (const [about, list] of this.lists) for (const m of list) if (m.at >= since && kinds.includes(m.kind)) out.push({ about, memory: m });
    return out.sort((a, b) => b.memory.at - a.memory.at);
  }

  // The event id of its newest logged bad memory about them (worth less than 0), if any: what a goal about them (the
  // brain's KEEP AWAY) was caused by.
  lastBadEv(about: About): number | undefined {
    let best: Memory | undefined;
    for (const m of this.lists.get(about) ?? []) if (m.value < 0 && m.ev !== undefined && (!best || m.at > best.at)) best = m;
    return best?.ev;
  }

  // How it has been treated lately: the worth of all its timed and lasting memories since `since` (not running totals
  // like chats), added up (the brain's mood).
  feel(since: number): number {
    let n = 0;
    for (const list of this.lists.values()) for (const m of list) if (m.at >= since && !this.data.kinds[m.kind]?.running) n += m.value;
    return n;
  }

  // Does it remember anything of these kinds about them?
  has(about: About, kinds: readonly string[]): boolean {
    return (this.lists.get(about) ?? []).some((m) => kinds.includes(m.kind));
  }

  // Has it already heard this story about them from this teller?
  heard(about: About, from: string, story: string): boolean {
    return (this.lists.get(about) ?? []).some((m) => m.from === from && m.story === story);
  }

  // How many of its memories were heard, not seen (gossip).
  get heardCount(): number {
    let n = 0;
    for (const list of this.lists.values()) for (const m of list) if (m.from) n++;
    return n;
  }

  // The strongest thing it remembers about someone, worth telling (gossip): a memory of a kind with a told label, an
  // act, or gossip it heard itself; from `since` on; worth at least `min` either way as it is now (faded); not about
  // anyone `skip` says. Null = nothing.
  tellable(now: number, since: number, min: number, skip: (about: About) => boolean): { about: About; memory: Memory; worth: number } | null {
    let best: { about: About; memory: Memory; worth: number } | null = null;
    for (const [about, list] of this.lists) {
      if (skip(about)) continue;
      for (const m of list) {
        const k = this.data.kinds[m.kind];
        if (!k || k.running || m.at < since || !(k.told || m.from || m.kind.startsWith('act:'))) continue;
        const worth = m.value * this.fade(k, now - m.at);
        if (Math.abs(worth) >= min && (!best || Math.abs(worth) > Math.abs(best.worth))) best = { about, memory: m, worth };
      }
    }
    return best;
  }

  // What it holds against someone that it could pass on (as `tellable`), each at its worth now.
  grievances(about: About, now: number, since: number): { memory: Memory; worth: number }[] {
    return (this.lists.get(about) ?? []).flatMap((m) => {
      const k = this.data.kinds[m.kind];
      if (!k || k.running || m.at < since || !(k.told || m.from || m.kind.startsWith('act:'))) return [];
      const worth = m.value * this.fade(k, now - m.at);
      return worth < 0 ? [{ memory: m, worth }] : [];
    });
  }

  // What it thinks of them for what they've done: the sum of its memories of them that aren't running totals (like
  // chats), as Info adds them up (infamy: what the people here say about you).
  deeds(about: About, now: number): number {
    return this.groups((this.lists.get(about) ?? []).filter((m) => !this.data.kinds[m.kind]?.running), now).reduce((a, g) => a + g.n, 0);
  }

  // Its memories that trace back to `user` (Influence.ts), kind by kind for each one they're about: what each kind adds
  // up to as it has faded and stacked (not rounded), how it reads, and when the newest was made. `wipedUntil` gives,
  // for a kind, the time a wipe cleared it up to (memories made then or before don't count), or null.
  credited(user: string, now: number, wipedUntil: (kind: string) => number | null = () => null): { about: About; kind: string; label: string; worth: number; at: number }[] {
    const out: { about: About; kind: string; label: string; worth: number; at: number }[] = [];
    for (const [about, list] of this.lists) {
      const kinds = new Set(list.filter((m) => m.users?.includes(user)).map((m) => m.kind));
      for (const kind of kinds) {
        const k = this.data.kinds[kind];
        if (!k) continue;
        const since = wipedUntil(kind);
        // (stacking counts every memory of the kind about them, credited or not, as opinions do)
        const every = list.filter((m) => m.kind === kind).sort((a, b) => b.at - a.at);
        const sf = k.stackFactor ?? this.data.stackFactor;
        let worth = 0;
        let newest: Memory | null = null;
        every.forEach((m, i) => {
          if (!m.users?.includes(user) || (since !== null && m.at <= since)) return;
          worth += m.value * (k.running ? 1 : this.fade(k, now - m.at)) * pow(sf, k.running ? 0 : i);
          newest ??= m;
        });
        if (worth && newest) out.push({ about, kind, label: fillLabel(k.label, newest), worth, at: (newest as Memory).at });
      }
    }
    return out;
  }

  // The reasons behind what it thinks of them, most liked first.
  reasons(about: About, now: number): Reason[] {
    return this.groups(this.lists.get(about) ?? [], now).sort((a, b) => b.n - a.n);
  }

  // Its memories, for saving: `nameOf` gives a character's name (undefined = don't keep memories of them).
  // Its memories of `about`, as copies (step 29: kept with a dead creator character's record, for a resurrection).
  listOf(about: About): Memory[] {
    return (this.lists.get(about) ?? []).map((m) => ({ ...m, ...(m.users ? { users: [...m.users] } : {}) }));
  }

  // Puts memories of `about` back as they were (a resurrection: what it remembered of one come back from hell), each
  // `shift` ms later than saved (the time it was dead doesn't count: it was frozen there).
  putBack(about: About, list: Memory[], shift: number, now: number): void {
    if (!list.length) return;
    this.lists.set(about, list.map((m) => ({ ...m, at: m.at + shift, ...(m.users ? { users: [...m.users] } : {}) })));
    this.setOpinion(about, this.total(this.lists.get(about)!, now));
  }

  save(nameOf: (npc: Npc) => string | undefined): SavedMemory[] {
    const out: SavedMemory[] = [];
    for (const [about, list] of this.lists) {
      const name = about === YOU ? null : nameOf(about);
      if (name === undefined) continue;
      for (const m of list) out.push({ ...m, value: Math.round(m.value * 1000) / 1000, about: name });
    }
    return out;
  }

  // Puts saved memories back: `find` gives the character with a name (undefined = not here: forgotten).
  load(saved: SavedMemory[], find: (name: string) => Npc | undefined, now: number): void {
    for (const s of saved) {
      const about = s.about === null ? YOU : find(s.about);
      if (!about || !this.data.kinds[s.kind]) continue;
      const m: Memory = { kind: s.kind, value: s.value, at: s.at };
      if (s.name) m.name = s.name;
      if (s.item) m.item = s.item;
      if (s.ev !== undefined) m.ev = s.ev;
      if (s.users?.length) m.users = [...s.users];
      copyHeard(s, m);
      this.lists.set(about, [...(this.lists.get(about) ?? []), m]);
    }
    for (const [about, list] of this.lists) this.setOpinion(about, this.total(list, now));
  }

  // Puts back what a saved character remembered: its memories, or (an older save, or someone back from out in the
  // world, where only plain numbers are kept) what it thought of each one and of your character, as a memory from
  // before ('past'). `find` gives the character with a name (undefined = not here: forgotten).
  restore(
    s: { memories?: SavedMemory[]; impressions?: [string, number][]; opinionOfPlayer?: number },
    find: (name: string) => Npc | undefined,
    now: number,
  ): void {
    if (s.memories) return this.load(s.memories, find, now);
    for (const [name, n] of s.impressions ?? []) {
      const other = find(name);
      if (other) this.add(other, 'past', n, now);
    }
    if (s.opinionOfPlayer) this.add(YOU, 'past', s.opinionOfPlayer, now);
  }

  // What it thinks of them now, plainly (for out in the world: see restore).
  plain(nameOf: (npc: Npc) => string | undefined): { impressions: [string, number][]; opinionOfPlayer: number } {
    const impressions: [string, number][] = [];
    for (const [other, n] of this.others()) {
      const name = nameOf(other);
      if (name !== undefined) impressions.push([name, n]);
    }
    return { impressions, opinionOfPlayer: this.opinion(YOU) };
  }

  private setOpinion(about: About, n: number | null): void {
    if ((this.opinions.get(about) ?? null) === n) return;
    if (n === null) this.opinions.delete(about);
    else this.opinions.set(about, n);
    if (about !== YOU) this.othersNow = null;
  }

  // Everything it remembers about one character, summed up and kept between min and max.
  private total(list: Memory[], now: number): number {
    return clamp(
      this.groups(list, now).reduce((a, g) => a + g.n, 0),
      this.range.min,
      this.range.max,
    );
  }

  // The memories in `list`, kind by kind: each kind's newest counts in full, each older one stackFactor of the one
  // before, each faded by its age; the sum is rounded to a whole number (at least 1 while there's anything left).
  private groups(list: Memory[], now: number): Reason[] {
    const byKind = new Map<string, Memory[]>();
    for (const m of list) byKind.set(m.kind, [...(byKind.get(m.kind) ?? []), m]);
    const out: Reason[] = [];
    for (const [kind, ms] of byKind) {
      const k = this.data.kinds[kind];
      if (!k) continue;
      ms.sort((a, b) => b.at - a.at);
      let sum = 0;
      let f = 1;
      for (const m of ms) {
        sum += m.value * (k.running ? 1 : this.fade(k, now - m.at)) * f;
        f *= k.stackFactor ?? this.data.stackFactor;
      }
      const n = sum === 0 ? 0 : Math.sign(sum) * Math.max(1, Math.round(Math.abs(sum)));
      if (!n) continue;
      const newest = ms[0];
      out.push({
        kind,
        label: fillLabel(k.label, newest),
        n,
        count: ms.length,
        leftMs: k.running || k.lastsMs === undefined ? null : Math.max(0, k.lastsMs - (now - newest.at)),
      });
    }
    return out;
  }

  // How much of its worth a timed memory still has at `age`: all of it for fadeShare of its time, then less and less.
  private fade(k: MemoryKind, age: number): number {
    if (k.lastsMs === undefined) return 1;
    if (age >= k.lastsMs) return 0;
    const hold = this.data.fadeShare * k.lastsMs;
    return age <= hold ? 1 : 1 - (age - hold) / (k.lastsMs - hold);
  }
}

// A memory kind's label (or told label) with its names filled in.
export function fillLabel(label: string, m: Partial<Memory>, teller = ''): string {
  return label
    .replace('{name}', m.name ?? '')
    .replace('{item}', m.item ?? '')
    .replace('{from}', m.from ?? '')
    .replace('{story}', m.story ?? '')
    .replace('{teller}', teller);
}

// Copies what says a memory was heard, not seen (who told it...), from `s` to `m`.
function copyHeard(s: Partial<Memory>, m: Memory): void {
  if (s.from) m.from = s.from;
  if (s.story) m.story = s.story;
  if (s.act) m.act = s.act;
  if (s.hops) m.hops = s.hops;
}

// How well two get on by nature (chemistry, like RimWorld's compatibility): a hidden number from -1 to 1, always the
// same for the same two (worked out from both names, in either order), mostly within mean +- spread*2.
export function chemistry(data: MindsData, a: string, b: string): number {
  const [x, y] = a < b ? [a, b] : [b, a];
  const rand = seeded(hash(`${x}|${y}`));
  const u = Math.max(1e-9, rand());
  const v = rand();
  const z = Math.sqrt(-2 * log(u)) * cos(2 * Math.PI * v); // a bell curve (Box-Muller)
  return clamp(data.chemistry.mean + z * data.chemistry.spread, -1, 1);
}

// A number from a text (FNV-1a), and random numbers that are always the same from the same start (mulberry32).
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function seeded(start: number): () => number {
  let s = start;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
