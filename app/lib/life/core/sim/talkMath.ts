// The sums behind talking (MINDS.md step 3: beliefs, gossip, lies, persuasion), with no game imports: npm test checks
// them in Node (tools/check-minds.ts). Social.ts and Reactions.ts use them; the numbers are in minds.json.

// How set in its ways a character is (minds.json firmness): by its age, less when hungry or unhappy.
export interface FirmnessData {
  byAge: [number, number][]; // [years, firmness] points, straight lines in between
  hungry: { below: number; minus: number }; // heart below this share of a full one: this much less
  unhappy: { below: number; minus: number }; // mood below this: this much less
  min: number;
  words: [number, string][];
}

// How readily someone believes what it's told (minds.json talk.gossip.believe, chat.believe).
export interface BelieveData {
  base: number; // the chance with no opinion of the teller either way
  perTrust: number; // more for each point it likes the teller (less for each it dislikes)
  sides: number; // more when the story agrees with what it already thinks of the one it's about (less when it doesn't)
  never: number; // at or below this opinion of the teller: never believed
  most: number; // never more likely than this
}

// Something you can say about someone in the chat (minds.json chat.claims).
export interface Claim {
  id: string;
  keywords: string[];
  act?: string; // an act (acts.json): each listener judges it by its own values, as if it had seen it
  size?: number; // how much it matters (instead of the act's size x hearsay): what it's worth to one who holds the act's value at 100
  value?: number; // with no act: what it's worth to every listener who believes it
  good?: boolean; // something good about them (else bad): the one it's about likes hearing it
  story: string; // how it's remembered: HEARD FROM YOU: {story}
  evidence: string[]; // memory kinds that show it's true (someone saw it, or it happened to them)
  contrary: string[]; // memory kinds that show it isn't (a listener who saw the opposite catches you lying)
}

// Something you can say to change what the listeners hold right or wrong (minds.json chat.persuade.phrases).
export interface Phrase {
  value: string; // LIFE, SHARING, LOYALTY or STRENGTH
  sign: 1 | -1; // + = towards caring about it, - = away
  keywords: string[];
}

// A curve of [x, y] points, straight lines in between, flat beyond the ends.
export function curve(points: [number, number][], x: number): number {
  if (!points.length) return 0;
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i];
    if (x <= x1) {
      const [x0, y0] = points[i - 1];
      return x1 === x0 ? y1 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return points[points.length - 1][1];
}

// How set in its ways it is, 0-1: `years` old (null = unknown: a grown-up), its heart as a share of a full one, its
// mood (0-1, null = unknown).
export function firmness(f: FirmnessData, years: number | null, heart: number, mood: number | null): number {
  let n = curve(f.byAge, years ?? 30);
  if (heart < f.hungry.below) n -= f.hungry.minus;
  if (mood !== null && mood < f.unhappy.below) n -= f.unhappy.minus;
  return Math.min(1, Math.max(f.min, n));
}

// The word for a firmness (the last one it reaches).
export function firmnessWord(f: FirmnessData, n: number): string {
  let word = f.words[0]?.[1] ?? '';
  for (const [from, w] of f.words) if (n >= from) word = w;
  return word;
}

// The chance a listener believes a story worth `value` (+ good, - bad) about someone it thinks `about` of, told by
// someone it thinks `trust` of.
export function beliefChance(b: BelieveData, trust: number, about: number, value: number): number {
  if (trust <= b.never) return 0;
  let p = b.base + b.perTrust * trust;
  if (about && value) p += Math.sign(about) === Math.sign(value) ? b.sides : -b.sides;
  return Math.min(b.most, Math.max(0, p));
}

// What a story is worth when it's passed on: `value` (what the teller remembers), less for each retelling, more when
// it's exaggerated.
export function retold(value: number, retell: number, exaggerated: boolean, exaggerateBy: number): number {
  return value * retell * (exaggerated ? exaggerateBy : 1);
}

// Does `text` have one of these words in it (a whole word; a phrase with spaces anywhere in it, capitals and
// punctuation ignored)? The same rule as the chat's reactions (Reactions.topicOf).
export function hasKeyword(text: string, keywords: string[]): boolean {
  const lower = ` ${text.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ')} `;
  const words = new Set(lower.trim().split(' '));
  return keywords.some((k) => (k.includes(' ') ? lower.includes(` ${k.toLowerCase()} `) : words.has(k.toLowerCase())));
}

// The first claim whose words are in `text`.
export function findClaim(text: string, claims: Claim[]): Claim | null {
  return claims.find((c) => hasKeyword(text, c.keywords)) ?? null;
}

// The first persuasion phrase in `text`.
export function findPhrase(text: string, phrases: Phrase[]): Phrase | null {
  return phrases.find((p) => hasKeyword(text, p.keywords)) ?? null;
}

// Which character `text` is about: the one whose whole name is in it (the longest, if several), else the one with a
// word of its name in it (words of 4 letters or more, not in `stop`, not a number); several alike: the nearest
// (`near` = how far each is from your character). Null = nobody.
export function findName(text: string, people: { name: string; near: number }[], stop: string[]): string | null {
  const lower = ` ${text.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ')} `;
  const words = new Set(lower.trim().split(' '));
  const skip = new Set(stop.map((s) => s.toLowerCase()));
  let best: { name: string; score: number; near: number } | null = null;
  for (const p of people) {
    const name = p.name.toLowerCase();
    let score = 0;
    if (lower.includes(` ${name} `)) score = 100 + name.length;
    else if (name.split(' ').some((w) => w.length >= 4 && !skip.has(w) && !/^\d+$/.test(w) && words.has(w))) score = 1;
    if (!score) continue;
    if (!best || score > best.score || (score === best.score && p.near < best.near)) best = { name: p.name, score, near: p.near };
  }
  return best?.name ?? null;
}

// How far a listener's value moves when it's persuaded: towards `towards` (the persuader's value), by at most `step`
// times how open it is (1 - firmness) times how much it likes the persuader (0-1), never past it.
export function persuaded(value: number, towards: number, step: number, firm: number, like: number): number {
  const gap = towards - value;
  const by = Math.min(Math.abs(gap), step * (1 - firm) * Math.min(1, Math.max(0, like)));
  return Math.max(-100, Math.min(100, value + Math.sign(gap) * by));
}
