import { log, cos } from './steady';
// Values and acts (MINDS.md step 2): what each character holds right or wrong, and how it judges what others do.
// Four values, -100 to +100 (minds.json values): LIFE (+ = eating or killing people is wrong), SHARING (+ = giving
// is good, refusing wrong), LOYALTY (+ = standing by your own), STRENGTH (+ = admiring fighters). An act
// (acts.json) says which values it touches (-1 to +1 each); an onlooker's approval is the sum of the act's weight on
// each value x its own value / 100, and what it comes to think of the doer moves by approval x the act's size x a
// bias (blame counts more against someone it can't stand, less for someone it loves; praise the other way round).
// No game imports: npm test checks these sums (tools/check-minds.ts). Random numbers come from a seed (a character's
// name), never Math.random, so the same character always starts with the same values.

// (No imports: Node runs this file in npm test. The same seeded numbers as Memories.chemistry: FNV-1a, mulberry32.)
function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
class Rng {
  private s: number;
  constructor(seed: number) {
    this.s = seed;
  }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}

export const VALUE_NAMES = ['LIFE', 'SHARING', 'LOYALTY', 'STRENGTH'] as const;
export type ValueName = (typeof VALUE_NAMES)[number];
export type Values = Record<ValueName, number>;

// Shape of minds.json's values.
export interface ValuesData {
  start: Record<ValueName, [number, number]>; // mean and spread of a newcomer's value (a bell curve, kept in -100..100)
  monster: Partial<Values>; // a monster's mean instead (it eats people)
  kinds: Record<string, Partial<Values>>; // added to the mean for characters of that kind (by name, without a number)
  child: { parentShare: number; noise: number }; // a child: parentShare of each parent's values, plus noise (spread)
  player: Values; // your main character's, in a new world
  words: Record<ValueName, [number, string][]>; // the word for a value, from that number up (Info)
}

// Shape of /public/data/acts.json.
export interface ActsData {
  enabled: boolean;
  darkSight: number; // at full dark an act is seen from (1 - darkSight) of its seenRadius
  minChange: number; // smaller changes of mind aren't remembered
  bias: { hate: number; love: number }; // blame x hate against someone it can't stand (x1 a stranger, x love someone it loves); praise the other way round
  own: { wear: number; wrongBelow: number; abhorFrom: number; lines: { wrong: string[]; refuse: string[] } };
  acts: Record<string, Act>;
}

export interface Act {
  label: string; // the memory it leaves, {name} = who it was done to (or what was fought)
  values: Partial<Record<ValueName, number>>;
  size: number;
  lastsMs: number;
  stack?: number;
  seenRadius: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// A bell-curve number (Box-Muller) from `rng`.
function bell(rng: Rng): number {
  const u = Math.max(1e-9, rng.next());
  return Math.sqrt(-2 * log(u)) * cos(2 * Math.PI * rng.next());
}

// A newcomer's values: from its kind and nature, always the same for the same name (`seed`).
export function startValues(data: ValuesData, seed: string, kind: string, monster: boolean): Values {
  const rng = new Rng(hashText(`values|${seed}`));
  const out = {} as Values;
  for (const v of VALUE_NAMES) {
    const [mean, spread] = data.start[v];
    const base = monster && data.monster[v] !== undefined ? data.monster[v]! : mean + (data.kinds[kind]?.[v] ?? 0);
    out[v] = Math.round(clamp(base + bell(rng) * spread, -100, 100));
  }
  return out;
}

// A child's values: a share of each parent's, plus a little noise (MINDS.md 4.3: born nearly blank).
export function childValues(data: ValuesData, parents: Values[], seed: string): Values {
  const rng = new Rng(hashText(`child|${seed}`));
  const out = {} as Values;
  for (const v of VALUE_NAMES) {
    const fromParents = parents.reduce((s, p) => s + p[v] * data.child.parentShare, 0);
    out[v] = Math.round(clamp(fromParents + bell(rng) * data.child.noise, -100, 100));
  }
  return out;
}

// How much `values` approve of `act`: -1 (condemn) to +1 (approve), roughly.
export function approval(act: Act, values: Values): number {
  let a = 0;
  for (const v of VALUE_NAMES) a += (act.values[v] ?? 0) * (values[v] / 100);
  return a;
}

// How much an onlooker's opinion of the doer counts: blame x2 against someone it hates, x1 a stranger, x0.5 someone it
// loves (in between, a straight line through 1 at 0); praise the other way round.
export function bias(appr: number, opinion: number, hateAt: number, loveAt: number, b: ActsData['bias']): number {
  const blame = opinion <= 0 ? 1 + (b.hate - 1) * Math.min(1, opinion / hateAt) : 1 - (1 - b.love) * Math.min(1, opinion / loveAt);
  return appr < 0 ? blame : 1 / blame;
}

// What an onlooker comes to think of the doer for `act`: approval x size x bias.
export function judged(act: Act, values: Values, opinion: number, hateAt: number, loveAt: number, b: ActsData['bias']): number {
  const appr = approval(act, values);
  return appr * act.size * bias(appr, opinion, hateAt, loveAt, b);
}

// The word for a value (Info): the last of `words` it has reached.
export function valueWord(data: ValuesData, v: ValueName, n: number): string {
  let word = '';
  for (const [from, w] of data.words[v]) if (n >= from) word = w;
  return word;
}

// After doing an act it disapproves of, a value wears towards approving it (MINDS.md 4.2: "it gets used to it").
export function wear(values: Values, act: Act, by: number): Values {
  const out = { ...values };
  for (const v of VALUE_NAMES) if (act.values[v]) out[v] = Math.round(clamp(out[v] + Math.sign(act.values[v]!) * by, -100, 100));
  return out;
}

// Each act's memory as a kind of memory (minds.json kinds: 'act:give_food'...), added once.
export function addActKinds(kinds: Record<string, unknown>, acts: ActsData | undefined): void {
  for (const [id, a] of Object.entries(acts?.acts ?? {})) kinds[`act:${id}`] ??= { label: a.label, lastsMs: a.lastsMs, stack: a.stack ?? 3 };
}
