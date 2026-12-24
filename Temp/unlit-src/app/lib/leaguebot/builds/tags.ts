/**
 * LEAGUEBOT BUILDS' tags on the cards and click-a-tag search (SPEC-leaguebot-builds.md, push 3). The per-patch script
 * writes `<patch>\index.json` (`buildIndex`): every champion-and-lane build of the patch at Emerald and up, with its tags
 * (the model's, from `<patch>\tags.json`, then the ones from the numbers), the meaning of every tag used, and the one
 * plain sentence per champion Riot changed. The route only reads that file: a found build gets its tags (`withTags`) and
 * a tag press lists the builds that carry it (`tagSearch`). A hand-kept `overrides.json` beside the patches adds or drops
 * any tag for a build, and every patch keeps it. Champion-wide numbers: nobody is named.
 */

import type { RankId } from '../champion-minutes';
import type { Lane } from '../types';
import { corePrice, ENOUGH_GAMES, laneRanks, NUMBER_TAGS, numberTags, priceRanks } from './number-tags';
import type { PatchNotes } from './patch-notes';
import { buildOf, type BuildSlice, type BuildsAnswer, type FoundBuild } from './ugg-overview';
import { ANY_TAG_ID, type TagWord, type Vocabulary } from './vocabulary';

export type BuildTag = TagWord & { id: string };
/** One build in the index: a champion in a lane at Emerald and up, this patch (last patch's when this one is thin). */
export type IndexBuild = { championId: number; lane: Lane; games: number; wins: number; tags: string[] };
export type TagIndex = { ugg: string; built: string; words: Record<string, TagWord>; builds: IndexBuild[]; said: Record<string, string> };

/** The model's answers for a patch, as the script's `collect` keeps them (only the parts the index reads are named). */
export type ModelTags = {
  champions?: Record<string, { tags?: string[]; changed?: string | null }>;
  builds?: Record<string, { tags?: string[] }>;
  /** The second look (P8): tags it dropped, per champion. */
  dropped?: Record<string, string[]>;
};
/** Luke's hand-kept corrections, per build ("103:MID") or per champion ("103", all its builds): tags to add and tags to drop. Every patch keeps them. */
export type Overrides = { add?: Record<string, string[]>; drop?: Record<string, string[]> };

export const INDEX_RANK: RankId = 'emerald_plus';
export const LOW_RANK: RankId = 'gold';
/** A lane with fewer games than this at Emerald and up isn't a build in the index (on 26.23 a quarter of lanes with any games had under a thousand). */
export const INDEX_FLOOR = ENOUGH_GAMES;
/** The most builds one tag search lists. */
export const TAG_LIST_MAX = 40;
const LANES: readonly Lane[] = ['TOP', 'JUNGLE', 'MID', 'BOTTOM', 'SUPPORT'];

/** The object's own key, never one on every object's chain ("constructor" and the like). */
const own = (o: object, key: string) => Object.prototype.hasOwnProperty.call(o, key);

export const buildKey = (championId: number, lane: Lane) => `${championId}:${lane}`;

export function isTagIndex(value: unknown): value is TagIndex {
  const v = value as TagIndex | null;
  return !!v && typeof v === 'object' && typeof v.ugg === 'string' && Array.isArray(v.builds) && !!v.words && typeof v.words === 'object' && !!v.said && typeof v.said === 'object';
}

/**
 * Build tags first, then the champion's, then the numbers'; once each; the second look's drops and Luke's drops gone; his
 * adds kept. An override keyed by the champion alone ("86") holds for every one of its builds, beside the build's own ("86:TOP").
 */
export function mergeTags(o: { build: string[]; champion: string[]; numbers: string[]; dropped: string[]; key: string; overrides: Overrides | null }): string[] {
  const champion = o.key.split(':')[0];
  const of = (list: Record<string, string[]> | undefined, key: string) => (list && own(list, key) && Array.isArray(list[key]) ? list[key] : []);
  const drop = new Set([...o.dropped, ...of(o.overrides?.drop, champion), ...of(o.overrides?.drop, o.key)]);
  const out: string[] = [];
  for (const tag of [...of(o.overrides?.add, champion), ...of(o.overrides?.add, o.key), ...o.build, ...o.numbers, ...o.champion]) {
    if (drop.has(tag) || out.includes(tag)) continue;
    // Of tags that contradict each other, the first met stands (Luke's, then the build's, then the champion's).
    const group = EXCLUSIVE.find((g) => g.includes(tag));
    if (group && out.some((t) => group.includes(t))) continue;
    out.push(tag);
  }
  return out;
}

/** Tags that can't all be true of one build: the full run (2026-12-06) gave 70 builds two difficulties and 18 both TANKY and FRAGILE. */
export const EXCLUSIVE: readonly (readonly string[])[] = [
  ['low-difficulty', 'medium-difficulty', 'high-difficulty'],
  ['low-skill-ceiling', 'high-skill-ceiling'],
  ['tanky', 'fragile'],
];

export type IndexedBuild = { key: string; championId: number; lane: Lane; build: FoundBuild; low: FoundBuild | null; share: number };

/**
 * The builds the index holds: each champion's lanes with at least INDEX_FLOOR games at Emerald and up, this patch's build
 * (last patch's when this one is thin and last had more), its Gold twin and the lane's share of the champion's games.
 * The script's batch asks about exactly these.
 */
export function indexBuilds(slices: BuildSlice[], previous: Map<number, BuildSlice>): IndexedBuild[] {
  const found: IndexedBuild[] = [];
  for (const slice of slices) {
    const before = previous.get(slice.championId) ?? null;
    const pick = (lane: Lane, rank: RankId) => {
      const now = buildOf(slice, lane, rank);
      const last = buildOf(before, lane, rank);
      return now && now.games >= ENOUGH_GAMES ? now : last && last.games > (now?.games ?? 0) ? last : now;
    };
    const lanes = LANES.map((lane) => ({ lane, build: pick(lane, INDEX_RANK) }));
    const total = lanes.reduce((sum, l) => sum + (l.build?.games ?? 0), 0);
    for (const { lane, build } of lanes) {
      if (!build || build.games < INDEX_FLOOR) continue;
      found.push({ key: buildKey(slice.championId, lane), championId: slice.championId, lane, build, low: pick(lane, LOW_RANK), share: total > 0 ? build.games / total : 0 });
    }
  }
  return found;
}

/**
 * The index from the patch's cut-down files: this patch's slices (last patch's beside them, used when this one is thin),
 * Riot's notes, the model's tags (null before any batch is collected: the number tags still come), the vocabulary (only
 * tags in it are kept from the model), Luke's overrides, Data Dragon's prices and rune names.
 */
export function buildIndex(o: {
  ugg: string;
  built: string;
  slices: BuildSlice[];
  previous: Map<number, BuildSlice>;
  notes: PatchNotes | null;
  model: ModelTags | null;
  vocabulary: Vocabulary | null;
  overrides: Overrides | null;
  gold: (id: number) => number | null;
  runeName: (id: number) => string | null;
}): TagIndex {
  const known = new Map((o.vocabulary?.tags ?? []).map((t) => [t.id, { word: t.word, family: t.family, means: t.means }]));
  const fromModel = (tags: string[] | undefined) => (tags ?? []).filter((t) => known.has(t));
  const found = indexBuilds(o.slices, o.previous);
  const ranks = laneRanks(found.map((f) => ({ key: f.key, lane: f.lane, games: f.build.games })));
  const prices = priceRanks(found.map((f) => ({ key: f.key, price: corePrice(f.build.core.items, o.gold) })));
  const words: Record<string, TagWord> = {};
  const builds: IndexBuild[] = [];
  for (const f of found) {
    const champ = o.model?.champions?.[String(f.championId)];
    const numbers = numberTags({ build: f.build, low: f.low, laneShare: f.share, laneRank: ranks.get(f.key) ?? null, changes: o.notes?.champions[String(f.championId)] ?? null, coreRank: prices.get(f.key) ?? null });
    const tags = mergeTags({
      build: fromModel(o.model?.builds?.[f.key]?.tags),
      champion: fromModel(champ?.tags),
      numbers,
      dropped: o.model?.dropped?.[String(f.championId)] ?? [],
      key: f.key,
      overrides: o.overrides,
    });
    for (const tag of tags) {
      const word = known.get(tag) ?? (own(NUMBER_TAGS, tag) ? NUMBER_TAGS[tag] : null) ?? (tag.startsWith('k:') ? keystoneWord(Number(tag.slice(2)), o.runeName) : null);
      if (word) words[tag] = word;
    }
    builds.push({ championId: f.championId, lane: f.lane, games: f.build.games, wins: f.build.wins, tags: tags.filter((t) => own(words, t)) });
  }
  const said: Record<string, string> = {};
  // Only for a champion on Riot's own page: the card heads Riot's lines with it and says so.
  for (const [id, c] of Object.entries(o.model?.champions ?? {})) if (typeof c.changed === 'string' && c.changed.trim() !== '' && o.notes?.champions[id]?.some((x) => x.from === 'riot')) said[id] = c.changed.trim();
  builds.sort((a, b) => b.games - a.games);
  return { ugg: o.ugg, built: o.built, words, builds, said };
}

function keystoneWord(id: number, runeName: (id: number) => string | null): TagWord | null {
  const name = runeName(id);
  return name ? { word: name.toUpperCase(), family: 'numbers', means: `The keystone most players take: ${name}.` } : null;
}

/** A found build's tags and Riot-changed sentence from the index (the card's build: champion and lane). */
export function withTags(answer: BuildsAnswer, index: TagIndex | null): BuildsAnswer {
  if (answer.kind !== 'found' || !index) return answer;
  const entry = index.builds.find((b) => b.championId === answer.championId && b.lane === answer.lane);
  const tags = (entry?.tags ?? []).flatMap((id) => (own(index.words, id) ? [{ id, ...index.words[id] }] : []));
  return { ...answer, tags, said: index.said[String(answer.championId)] ?? null };
}

export type TagAnswer = { kind: 'tag'; tag: BuildTag; builds: Omit<IndexBuild, 'tags'>[]; total: number } | { kind: 'none' };

/** The builds that carry one tag, most played first, at most TAG_LIST_MAX; none when the tag isn't in this patch's index. */
export function tagSearch(index: TagIndex | null, id: string): TagAnswer {
  // Own words only: "constructor" and the like are on every object's chain, never tags.
  if (!index || !ANY_TAG_ID.test(id) || !own(index.words, id)) return { kind: 'none' };
  const all = index.builds.filter((b) => b.tags.includes(id));
  return { kind: 'tag', tag: { id, ...index.words[id] }, total: all.length, builds: all.slice(0, TAG_LIST_MAX).map(({ championId, lane, games, wins }) => ({ championId, lane, games, wins })) };
}
