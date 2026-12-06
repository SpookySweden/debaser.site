/**
 * ASK's quick matcher (SPEC-leaguebot-builds.md, "The plain-word ask path", rung 1; push 4; REUSE CARD
 * docs/catalogue/cards/R1205-08-ask.md): a plain-word question becomes a set of tags, lanes and champions, plus the words
 * that found nothing. Phrases of one to four words are matched longest first against the index's tag words, the
 * "also" phrases written for each tag (`also.json`), a short hand-kept list of everyday words (HOUSE), the lane words and
 * the champions' names. Spelling is squeezed and typos are forgiven through tag-station's `wordKey` and `editDistance`.
 * It is "sure" when every word that carries meaning was placed and no two tags it placed contradict each other. Pure: no
 * files, no network, so the checks drive it and the browser's mock can run it too.
 */

import { editDistance, wordKey } from '../../tag-station/words';
import type { Lane } from '../types';
import { EXCLUSIVE } from './tags';
import type { TagWord } from './vocabulary';

export type Target = { kind: 'tag'; id: string } | { kind: 'lane'; lane: Lane } | { kind: 'champion'; id: number };
type Entry = { key: string; target: Target };
export type Lexicon = { entries: Entry[]; exact: Map<string, Target> };

export type Reading = {
  tags: string[];
  lanes: Lane[];
  champions: number[];
  /** Words that carry meaning and matched nothing, as typed. */
  unplaced: string[];
  /** Words whose tag contradicts one placed before it (TANKY then FRAGILE): the first stands. */
  clashed: string[];
  sure: boolean;
};

/** The longest question ASK takes, in characters. */
export const QUESTION_MAX = 200;
/** The longest phrase tried, in words ("hard to hit", "good against ranged"). */
const SPAN_MAX = 4;

/**
 * Words that carry no meaning of their own in a build question. A phrase may hold them ("easy to play"), but it never
 * starts with one, and one alone is never placed or listed as unplaced.
 */
export const STOP_WORDS: ReadonlySet<string> = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'for', 'with', 'that', 'who', 'which', 'what', 'whats', 'how', 'is', 'are', 'am',
  'be', 'can', 'could', 'would', 'should', 'do', 'does', 'i', 'im', 'me', 'my', 'you', 'your', 'we', 'to', 'of', 'in', 'on',
  'at', 'by', 'from', 'as', 'so', 'if', 'it', 'its', 'this', 'some', 'any', 'good', 'best', 'great', 'strong',
  'nice', 'build', 'builds', 'champ', 'champs', 'champion', 'champions', 'pick', 'picks', 'play', 'plays', 'playing',
  'player', 'players', 'want', 'wanna', 'need', 'like', 'really', 'very', 'please', 'someone', 'something', 'lol',
  'league', 'get', 'just', 'more', 'most', 'there', 'ones', 'thats', 'well', 'also', 'lane', 'role',
  'lots', 'lot', 'patch', 'damage', 'type', 'face', 'items', 'item', 'runes', 'rune', 'setup', 'guide', 'tips', 'way',
  'combo', 'solo',
]);

/** Words that only strengthen a following AGAINST word ("hard counter"): no difficulty of their own there. */
const STRENGTHEN = new Set(['hard', 'soft', 'direct']);

/** Words before a tag that turn it into its counter: "beats tanks", "good against burst", "vs poke". */
const AGAINST = new Set(['vs', 'versus', 'against', 'beats', 'beat', 'counter', 'counters', 'punishes', 'into']);

/** A tag after AGAINST that has no "vs-" form of its own spelt that way, and the counter it means. */
const COUNTER_OF: Readonly<Record<string, string>> = {
  burst: 'vs-burst',
  tanky: 'vs-tanks',
  frontline: 'vs-tanks',
  poke: 'vs-poke',
  healing: 'vs-healers',
  enchanter: 'vs-healers',
  kites: 'vs-kiting',
  escapes: 'vs-dashes',
  'split-push': 'vs-splitpush',
  ambush: 'vs-stealth',
};

/**
 * Everyday words players type that no tag word or "also" phrase spells, read by hand (2026-12-06). A word whose tag is
 * not in this patch's index is left out of the lexicon.
 */
export const HOUSE: Readonly<Record<string, string>> = {
  ap: 'magic-damage',
  mage: 'ability-damage',
  ad: 'physical-damage',
  tank: 'tanky',
  tanks: 'tanky',
  assassin: 'burst',
  assassins: 'burst',
  easy: 'low-difficulty',
  beginner: 'low-difficulty',
  beginners: 'low-difficulty',
  'new player': 'low-difficulty',
  newbie: 'low-difficulty',
  noob: 'low-difficulty',
  hard: 'high-difficulty',
  difficult: 'high-difficulty',
  healer: 'healing',
  heal: 'healing',
  mobile: 'escapes',
  mobility: 'escapes',
  dash: 'escapes',
  dashes: 'escapes',
  cheap: 'n:cheap-core',
  expensive: 'n:costly-core',
  buffed: 'n:buffed',
  nerfed: 'n:nerfed',
  popular: 'n:popular',
  'off meta': 'n:niche',
  offmeta: 'n:niche',
  fun: 'flashy',
  relaxing: 'cosy',
  chill: 'cosy',
  'one shot': 'burst',
  oneshot: 'burst',
  poky: 'poke',
  'high reward': 'high-risk',
  backline: 'dives',
  global: 'global-presence',
  'global ult': 'global-presence',
  'crowd control': 'stun-heavy',
  cc: 'stun-heavy',
  'zone control': 'zones',
  unkillable: 'tanky',
  aery: 'k:8214',
  gank: 'gank-ready',
  ganks: 'gank-ready',
  ganking: 'gank-ready',
  ganker: 'gank-ready',
  farming: 'relaxed-farming',
  'solo queue': 'solo-queue-friendly',
  soloq: 'solo-queue-friendly',
  climb: 'solo-queue-friendly',
  climbing: 'solo-queue-friendly',
  bruiser: 'hit-and-stick',
  bruisers: 'hit-and-stick',
  'picks people off': 'picks-off',
  'people off': 'picks-off',
  splitpusher: 'split-push',
  splitpushers: 'split-push',
  frustrating: 'frustrating-to-face',
  annoying: 'frustrating-to-face',
  vision: 'vision-control',
  meta: 'n:popular',
  'meta build': 'n:popular',
  'low elo': 'n:strong-low-ranks',
  'low rank': 'n:strong-low-ranks',
  'low ranks': 'n:strong-low-ranks',
  bronze: 'n:strong-low-ranks',
  silver: 'n:strong-low-ranks',
  iron: 'n:strong-low-ranks',
  'high elo': 'n:high-rank-pick',
  'lane pressure': 'lane-dominance',
  pressure: 'lane-dominance',
  'lane clear': 'wave-clear',
  'jungle clear': 'camp-clear',
  'skill cap': 'high-skill-ceiling',
  'high skill cap': 'high-skill-ceiling',
  hp: 'tanky',
  'anti heal': 'heal-reduction',
  antiheal: 'heal-reduction',
  grievous: 'heal-reduction',
  'grievous wounds': 'heal-reduction',
  roam: 'roams',
};

/** Names players call a champion that Data Dragon's name doesn't spell (by champion number); left out when the number isn't there. */
export const CHAMPION_ALIASES: Readonly<Record<string, number>> = {
  'monkey king': 62,
  mf: 21,
  tf: 4,
  j4: 59,
  gp: 41,
  ez: 81,
  mundo: 36,
  voli: 106,
  morg: 25,
  cass: 69,
  kog: 96,
  morde: 82,
  kass: 38,
  kat: 55,
  yi: 11,
  lee: 64,
  asol: 136,
  blitz: 53,
  vlad: 8,
  naut: 111,
  cait: 51,
  trist: 18,
  noc: 56,
  xin: 5,
  ww: 19,
  heca: 120,
  fiddle: 9,
  malph: 54,
  liss: 127,
  sej: 113,
  tk: 223,
};

/** The lane words, before the tags in the lexicon so "jungler" is the lane, not a tag. */
const LANE_WORDS: Readonly<Record<Lane, readonly string[]>> = {
  TOP: ['top', 'toplane', 'top lane', 'toplaner', 'top laner'],
  JUNGLE: ['jungle', 'jungler', 'jg', 'jgl', 'jungles'],
  MID: ['mid', 'middle', 'midlane', 'mid lane', 'midlaner', 'mid laner'],
  BOTTOM: ['bot', 'bottom', 'botlane', 'bot lane', 'adc', 'adcs', 'ad carry', 'marksman', 'marksmen'],
  SUPPORT: ['support', 'supp', 'sup', 'supports'],
};

/**
 * The lexicon from this patch's index words (model tags, number tags, keystones), the "also" phrases, HOUSE, the lanes
 * and the champions' names (number to name, from Data Dragon; none when it couldn't be read).
 */
export function buildLexicon(o: { words: Record<string, TagWord>; also: Record<string, string[]> | null; champions: Record<string, string> }): Lexicon {
  const entries: Entry[] = [];
  const exact = new Map<string, Target>();
  const add = (phrase: string, target: Target) => {
    const key = wordKey(phrase);
    if (key.length === 0 || entries.some((e) => e.key === key && sameTarget(e.target, target))) return;
    entries.push({ key, target });
    if (!exact.has(key)) exact.set(key, target);
  };
  const has = (id: string) => Object.prototype.hasOwnProperty.call(o.words, id);
  for (const lane of Object.keys(LANE_WORDS) as Lane[]) for (const phrase of LANE_WORDS[lane]) add(phrase, { kind: 'lane', lane });
  for (const [id, w] of Object.entries(o.words)) {
    add(w.word, { kind: 'tag', id });
    if (!id.includes(':')) add(id.replace(/-/g, ' '), { kind: 'tag', id });
  }
  for (const [phrase, id] of Object.entries(HOUSE)) if (has(id)) add(phrase, { kind: 'tag', id });
  for (const [id, phrases] of Object.entries(o.also ?? {})) {
    if (!has(id) || !Array.isArray(phrases)) continue;
    for (const phrase of phrases) if (typeof phrase === 'string') add(phrase, { kind: 'tag', id });
  }
  for (const [key, name] of Object.entries(o.champions)) {
    const id = Number(key);
    if (!Number.isInteger(id) || id <= 0 || typeof name !== 'string') continue;
    add(name, { kind: 'champion', id });
    // "Jarvan IV", "Nunu & Willump", "Dr. Mundo": the first word alone too, when it is long enough to mean only them.
    const first = name.split(/[\s.&]+/).filter(Boolean)[0] ?? '';
    if (first.length >= 4 && first.length < name.length) add(first, { kind: 'champion', id });
  }
  for (const [alias, id] of Object.entries(CHAMPION_ALIASES)) if (Object.prototype.hasOwnProperty.call(o.champions, String(id))) add(alias, { kind: 'champion', id });
  return { entries, exact };
}

function sameTarget(a: Target, b: Target): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'lane' && b.kind === 'lane') return a.lane === b.lane;
  if (a.kind === 'tag' && b.kind === 'tag') return a.id === b.id;
  return a.kind === 'champion' && b.kind === 'champion' && a.id === b.id;
}

/** How many single-letter edits a typed phrase may be off by: none under five letters, one to eight, two from nine. */
export function typoLimit(length: number): number {
  return length < 5 ? 0 : length < 9 ? 1 : 2;
}

/** Two neighbouring letters swapped and nothing else ("tnaky" for "tanky"): one slip of the fingers, which plain edits count as two. */
export function swapped(a: string, b: string): boolean {
  if (a.length !== b.length || a === b) return false;
  const at = [...a].findIndex((ch, i) => ch !== b[i]);
  return at >= 0 && at + 1 < a.length && a[at] === b[at + 1] && a[at + 1] === b[at] && a.slice(at + 2) === b.slice(at + 2);
}

/** The best target for one typed phrase (already squeezed), with its score: 3 spelt the same, 2 the start of a word, 1 a typo. */
function best(lexicon: Lexicon, key: string, single: boolean): { target: Target; score: number } | null {
  const same = lexicon.exact.get(key);
  if (same) return { target: same, score: 3 };
  let found: { target: Target; score: number; apart: number } | null = null;
  const limit = typoLimit(key.length);
  for (const e of lexicon.entries) {
    let score = 0;
    // "tank" for TANKY, "roaming" for ROAMS: one word, four letters or more, at most three letters longer or shorter.
    if (single && key.length >= 4 && e.key.length >= 4 && Math.abs(e.key.length - key.length) <= 3 && (e.key.startsWith(key) || key.startsWith(e.key))) score = 2;
    else if (limit > 0 && (editDistance(key, e.key, limit) <= limit || swapped(key, e.key))) score = 1;
    if (score === 0) continue;
    const apart = Math.abs(e.key.length - key.length);
    if (!found || score > found.score || (score === found.score && apart < found.apart)) found = { target: e.target, score, apart };
  }
  return found ? { target: found.target, score: found.score } : null;
}

/** The question's words, lower case, as typed (apostrophes kept inside a word: "kai'sa"). */
export function questionWords(text: string): string[] {
  return text
    .slice(0, QUESTION_MAX)
    .toLowerCase()
    .split(/[^\p{L}\p{N}']+/u)
    .map((w) => w.replace(/^'+|'+$/g, ''))
    .filter((w) => w.length > 0);
}

/** A question read into tags, lanes and champions, and what was left over. */
export function matchQuestion(text: string, lexicon: Lexicon): Reading {
  const words = questionWords(text);
  const keys = words.map((w) => wordKey(w));
  const placed = new Array<boolean>(words.length).fill(false);
  const tags: string[] = [];
  const lanes: Lane[] = [];
  const champions: number[] = [];
  const clashed: string[] = [];
  // A stop word, an empty word, a year ("2024"), or "hard" in "hard counter".
  const stop = (i: number) => STOP_WORDS.has(keys[i]) || keys[i] === '' || /^\d{4}$/.test(words[i]) || (STRENGTHEN.has(keys[i]) && i + 1 < keys.length && AGAINST.has(keys[i + 1]));
  /** Whether the nearest word before `i` that isn't a stop word is an AGAINST word ("counter to akali"). */
  const afterAgainst = (i: number) => {
    let j = i - 1;
    while (j >= 0 && stop(j)) j -= 1;
    return j >= 0 && AGAINST.has(keys[j]);
  };

  const take = (target: Target, from: number, to: number, counter: boolean) => {
    for (let k = from; k < to; k += 1) placed[k] = true;
    if (target.kind === 'lane') {
      if (!lanes.includes(target.lane)) lanes.push(target.lane);
      return;
    }
    if (target.kind === 'champion') {
      if (!champions.includes(target.id)) champions.push(target.id);
      return;
    }
    let id = target.id;
    if (counter && !id.startsWith('vs-') && Object.prototype.hasOwnProperty.call(COUNTER_OF, id) && lexicon.entries.some((e) => e.target.kind === 'tag' && e.target.id === COUNTER_OF[id])) id = COUNTER_OF[id];
    if (tags.includes(id)) return;
    const group = EXCLUSIVE.find((g) => g.includes(id));
    if (group && tags.some((t) => group.includes(t))) {
      clashed.push(words.slice(from, to).join(' '));
      return;
    }
    tags.push(id);
  };

  // Spelt the same or the start of a word first, longest phrase first; typos only for what that left.
  for (const allowTypos of [false, true]) {
    let i = 0;
    while (i < words.length) {
      if (placed[i]) {
        i += 1;
        continue;
      }
      if (stop(i)) {
        // A phrase spelt exactly may start with one ("solo queue", "one shot", "lane clear"); nothing else does.
        for (let n = Math.min(SPAN_MAX, words.length - i); n >= 2; n -= 1) {
          const same = placed.slice(i, i + n).some(Boolean) ? undefined : lexicon.exact.get(keys.slice(i, i + n).join(''));
          if (same) {
            take(same, i, i + n, false);
            break;
          }
        }
        i += 1;
        continue;
      }
      const counter = AGAINST.has(keys[i]) && i + 1 < words.length;
      let moved = false;
      for (let n = Math.min(SPAN_MAX, words.length - i); n >= 1 && !moved; n -= 1) {
        if (placed.slice(i, i + n).some(Boolean)) continue;
        const key = keys.slice(i, i + n).join('');
        // "beats tanks": the counter tag spelt with "vs" first, then the plain tag turned into its counter.
        // "counter to splitpushers": the words after AGAINST, less the stop words.
        const after = keys.slice(i + 1, i + n).filter((k) => k !== '' && !STOP_WORDS.has(k));
        if (counter && n >= 2 && after.length > 0) {
          const rest = after.join('');
          const vs = best(lexicon, `vs${rest}`, false);
          if (vs && vs.target.kind === 'tag' && (vs.score >= 2 || allowTypos)) {
            take(vs.target, i, i + n, false);
            moved = true;
            break;
          }
          const plain = best(lexicon, rest, after.length === 1);
          if (plain && plain.target.kind === 'tag' && (plain.score >= 2 || allowTypos)) {
            take(plain.target, i, i + n, true);
            moved = true;
            break;
          }
        }
        const found = best(lexicon, key, n === 1);
        // "vs zed" asks for a matchup, which ASK doesn't answer yet: the champion is left unplaced, never taken as wanted.
        if (found && found.target.kind === 'champion' && afterAgainst(i)) continue;
        if (found && (found.score >= 2 || allowTypos)) {
          take(found.target, i, i + n, false);
          moved = true;
        }
      }
      i += 1;
    }
  }

  const unplaced = words.filter((w, i) => !placed[i] && !stop(i) && !AGAINST.has(keys[i]));
  const placedSome = tags.length + lanes.length + champions.length > 0;
  return { tags, lanes, champions, unplaced, clashed, sure: placedSome && unplaced.length === 0 && clashed.length === 0 };
}
