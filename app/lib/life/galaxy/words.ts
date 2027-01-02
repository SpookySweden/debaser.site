import minds from '../data/minds.json';
import { valueWord, type ValuesData } from '../core/sim/Values';
import type { Place } from './realm';
import type { Cause, CauseKind, PeoplesHistory, People, ValueName } from './facts';

/**
 * A CAUSE IN PLAIN WORDS: one line for every kind there is (the record below must name them all, or the types are red), so that no choice
 * of a people is ever shown without its why. Sentence case; whoever shows them in capitals does so itself.
 */
export type Names = { history: PeoplesHistory; suns: readonly string[]; /** The places themselves, where they are at hand: then a world is described. */ places?: readonly Place[] };

const title = (text: string): string => text.toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
export const sunName = (n: Names, sun: number): string => (sun < 0 ? 'the dark' : title(n.suns[sun]));
export const peopleName = (n: Names, id: number): string => (id < 0 ? 'nobody' : `the ${title(n.history.peoples[id].name)}`);

const ORDER = ['LIFE', 'SHARING', 'LOYALTY', 'STRENGTH'] as const;
/** What a people is known for: the value in which it is least like others, in the characters' own words. */
export function temperOf(p: People): string {
  const data = minds.values as unknown as ValuesData;
  const odd = ORDER.map((v, i) => Math.abs(p.values[i] - data.start[v][0]) / data.start[v][1]);
  const best = odd.indexOf(Math.max(...odd));
  const word = valueWord(data, ORDER[best], p.values[best]).toLowerCase().replace(/\bits\b/, 'their').replace(/\bitself\b/, 'themselves');
  return word.startsWith('fine') || word.startsWith('fiercely') ? `are ${word}` : word.replace(/^doesn't/, "don't").replace(/^(live|look|stand|keep|hoard|admire|abhor|relishe?|like|scorn|shun|betray|disapprove)s\b/, (_, w: string) => w.replace(/relishe/, 'relish'));
}
/** A green world in a few words: what shaped those who woke on it. */
export function worldOf(n: Names, sun: number): string {
  const p = n.places?.[sun];
  if (p === undefined || p.green <= 0) return 'a world';
  const sky = p.light < 0.5 ? 'cold' : p.light > 1.35 ? 'hot' : 'mild';
  return `a ${sky} world${p.sea > 0.8 ? ' of nothing but sea' : p.sea < 0.55 && p.light > 1.1 ? ' with little water' : ''}${p.twin ? ' under two suns' : ''}${p.mooned ? '' : ', with no moon to keep its seasons steady'}`;
}

type Say = (who: string, whom: string, sun: string, c: Cause) => string;
/** Each after "because". `who` and `whom` are names, or "they" for the one the line is about. */
const WHY: Record<CauseKind, Say> = {
  woke: (_, __, sun) => `their world at ${sun} had been green long enough`,
  'woke-by-works': (_, whom) => `the dark works of ${whom} stood over them`,
  'woke-by-traffic': () => 'the goods of older peoples went by in their sky',
  'lean-age': (who, _, sun) => `a lean age had come over ${sun}, and ${who} went hungry`,
  'tired-ground': (who, _, sun) => `the ground at ${sun} was worn out feeding ${who === 'they' ? 'them' : who}`,
  'too-many': (who) => `${who} had become too many for what their land gives`,
  'lost-goods': (who, whom, sun) => `the war at ${sun} cut off the goods ${whom} lived by`,
  'lost-suns': (who) => `${who} had lost the suns that fed them`,
  'sun-out': (_, __, sun) => `the sun of ${sun} had gone out`,
  sickness: (who, whom, sun) => (whom === 'nobody' ? `a sickness broke out at ${sun}, among too many on worn ground` : `a sickness came to ${who === 'they' ? 'them' : who} along the lanes, from ${whom}`),
  forgot: (who) => `${who} were few and far from others, and forgot what they had known`,
  'no-way-home': (_, __, sun) => `${sun} was cut off from the old home`,
  'far-from-home': (_, __, sun) => `${sun} lies too many years from the old home`,
  'came-apart': (_, whom) => `${whom} had had no foe and nothing new before them for so long that little still held them together`,
  starved: (who) => `${who} starved`,
  faded: (who) => `${who} had ever fewer children`,
  'laid-waste': (_, whom) => `${whom} burnt their world`,
  room: (who) => `${who} needed room`,
  hunger: (who) => `${who} went hungry`,
  wonder: (who, _, sun) => `${who} wanted to see what was at ${sun}`,
  refuge: (who, whom) => `${who} fled from ${whom}`,
  'nothing-left': (who, _, sun) => `nothing held ${who} at ${sun} any more`,
  'drew-in': (who) => `${who} could no longer feed their far suns`,
  met: (who, whom) => `${who} met ${whom}`,
  'beaten-to-it': (who, whom, sun) => `${who} were at ${sun} before ${whom}`,
  pressed: (who, whom) => `${who} pressed on ${whom === 'them' ? 'their border' : `the border of ${whom}`}`,
  goods: (who, whom) => `${who} and ${whom} traded`,
  gift: (who, whom) => `${who} had fed ${whom}`,
  refused: (who, whom) => `${who} let ${whom} go hungry`,
  'common-foe': () => 'both feared the same neighbour',
  likeness: () => 'they were much alike',
  cooled: (who, whom) => `${who} could no longer stand ${whom}`,
  'word-kept': (who, whom) => `${who} had given an ally their word, and ${whom} had attacked it`,
  'word-broken': (who, whom) => `${who} left ${whom} alone in a war`,
  shield: (who, whom) => `${who} hold life dear, and kept others away from ${whom}`,
  teach: (who, whom) => `${who} like to share, and taught ${whom}`,
  use: (who, whom) => `${who} made ${whom} work for them`,
  overlook: (who, whom) => `${who} took no notice of ${whom}`,
  'let-go': (who, whom, sun) => `${who} gave ${whom} the sun of ${sun}`,
  outgrew: (who) => `${who} had outgrown their world`,
  'shut-out': (who, whom, sun) => `${who} shut the lane at ${sun} to ${whom === 'them' ? 'their goods' : `the goods of ${whom}`}`,
  opened: (who, whom) => `${who} let ${whom} through again`,
  raid: (who, whom) => `${who} raided ${whom}`,
  choke: (who, whom, sun) => `${whom} held the lane at ${sun} that ${who} lived by, and had shut it`,
  'rich-lane': (who, _, sun) => `${who} wanted the goods that pass ${sun}`,
  'penned-in': (who, whom) => `${who} had run short, and there was room nowhere but with ${whom}`,
  'old-wrong': (who, whom) => `${who} had not forgotten what ${whom} did`,
  fear: (who, whom) => `${who} feared ${whom}, and struck first`,
  freedom: (who, whom) => `${who} would no longer live under ${whom}`,
  spent: (who, whom) => `${who} and ${whom} could fight no more`,
  won: (_, __, sun) => `${sun} had changed hands, and that was what it was for`,
  'no-front': (who, whom) => `${who} and ${whom} no longer touched anywhere`,
  taken: (who, whom, sun) => `${who} took ${sun} from ${whom}`,
  overrun: (who, whom) => (who === 'they' ? `${whom} took the last of their suns` : `${whom} took the last sun of ${who}`),
  burnt: (who, whom, sun) => `${who} burnt ${sun} under ${whom}`,
  swarm: (who, _, sun) => `${who} needed more light than ${sun} gives`,
  ring: (who) => `${who} wanted room for all`,
  mark: (who) => `${who} wanted to be remembered`,
  'left-dark': (who) => `${who} left it`,
};

/** What makes a war, and what parts a people: behind a grudge they are told as the deed that was done. */
const WARS: ReadonlySet<CauseKind> = new Set<CauseKind>(['hunger', 'choke', 'rich-lane', 'penned-in', 'old-wrong', 'fear', 'freedom', 'word-kept']);
const PARTED: ReadonlySet<CauseKind> = new Set<CauseKind>(['far-from-home', 'no-way-home', 'came-apart']);
/** Kinds whose own cause is a deed somebody has not forgotten. */
const GRUDGES: ReadonlySet<CauseKind> = new Set<CauseKind>(['old-wrong', 'fear', 'shut-out', 'cooled', 'common-foe', 'raid']);

/** A cause as a clause, told of `self` ("they"); others by name. `deed`: told as what was done, not why. */
export function clause(n: Names, c: Cause, self = -1, deed = false): string {
  const them = (id: number): string => (id >= 0 && id === self ? 'them' : peopleName(n, id));
  const they = (id: number): string => (id >= 0 && id === self ? 'they' : peopleName(n, id));
  if (deed && c.whom >= 0 && WARS.has(c.kind)) return `${they(c.who)} had once made war on ${them(c.whom)}`;
  if (deed && PARTED.has(c.kind)) return `${they(c.who)} had left ${them(c.whom)}`;
  if (c.kind === 'word-kept' && c.because >= 0) return `${they(c.who)} had given ${peopleName(n, n.history.causes[c.because].whom)} their word, and ${them(c.whom)} had attacked them`;
  const call = (id: number): string => (id >= 0 && id === self ? 'they' : peopleName(n, id));
  return WHY[c.kind](call(c.who), call(c.whom).replace(/^they$/, 'them'), sunName(n, c.sun), c);
}
/** Kinds that only say again what the line before them said. */
const DULL: ReadonlySet<CauseKind> = new Set<CauseKind>(['met', 'goods', 'word-kept', 'woke', 'room', 'wonder']);
/** Why, and why that: as many causes as are worth telling (`deep` at most), as one sentence's tail; '' where there is none. */
export function whyLine(n: Names, cause: number, self = -1, deep = 3, grudge = false): string {
  const out: string[] = [];
  let before: CauseKind | null = null;
  for (let k = cause; k >= 0 && out.length < deep; k = n.history.causes[k].because) {
    const c = n.history.causes[k];
    if (out.length > 0 && DULL.has(c.kind)) break;
    const deed = grudge || (before !== null && GRUDGES.has(before));
    // (That the last sun fell says already that suns fell.)
    if (!(before === 'overrun' && c.kind === 'taken')) {
      const text = clause(n, c, self, deed);
      if (!out.includes(text)) out.push(text);
    }
    if (deed && (WARS.has(c.kind) || PARTED.has(c.kind))) break;
    before = c.kind;
  }
  return out.length === 0 ? '' : `because ${out.join('; and that, because ')}`;
}
/** The value that tipped a choice, in a word or two (null: none did). */
export const VALUE_WORDS: Record<ValueName, string> = { LIFE: 'for the sake of life', SHARING: 'from giving', LOYALTY: 'from loyalty', STRENGTH: 'from love of strength' };
