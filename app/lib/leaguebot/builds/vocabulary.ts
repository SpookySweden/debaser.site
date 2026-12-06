/**
 * LEAGUEBOT BUILDS' tag list (SPEC-leaguebot-builds.md, "The tagging pipeline" 1, push 3): about 250 tags in families,
 * each with a one-line meaning. Claude Haiku 5.5 drafts it once (`scripts/leaguebot-builds.mjs vocab`), a builder reads
 * every line, and it is kept in `<builds folder>\vocabulary.json`. Every tag a model writes later must be in it; new tags
 * come only through that review. The tags worked out from the numbers live in `number-tags.ts`, not here.
 */

export type TagWord = { word: string; family: string; means: string };
export type VocabTag = TagWord & { id: string };
export type Vocabulary = { version: string; tags: VocabTag[] };

/** A model tag's id: lower-case words joined by dashes ("vs-tanks"). Number tags use "n:" and keystones "k:". */
export const TAG_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Any tag id the site accepts in a search: a model tag, a number tag or a keystone. */
export const ANY_TAG_ID = /^(?:[a-z0-9]+(?:-[a-z0-9]+)*|n:[a-z0-9]+(?:-[a-z0-9]+)*|k:\d{1,5})$/;

export const FAMILIES = ['role', 'damage', 'style', 'defence', 'counters', 'phase', 'difficulty', 'economy', 'rank', 'fun'] as const;
export const WORD_MAX = 24;
export const MEANS_MAX = 120;

export function isVocabulary(value: unknown): value is Vocabulary {
  const v = value as Vocabulary | null;
  return !!v && typeof v === 'object' && typeof v.version === 'string' && Array.isArray(v.tags) && v.tags.every((t) => t && typeof t.id === 'string' && typeof t.word === 'string' && typeof t.family === 'string' && typeof t.means === 'string');
}

/** What is wrong with a tag list, in words; empty when it can be kept. */
export function vocabularyProblems(v: Vocabulary): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const words = new Set<string>();
  for (const t of v.tags) {
    if (!TAG_ID.test(t.id)) problems.push(`${t.id}: not a tag id`);
    if (ids.has(t.id)) problems.push(`${t.id}: twice`);
    ids.add(t.id);
    if (words.has(t.word)) problems.push(`${t.id}: the word ${t.word} twice`);
    words.add(t.word);
    if (t.word !== t.word.toUpperCase() || t.word.length === 0 || t.word.length > WORD_MAX) problems.push(`${t.id}: word must be capitals, 1-${WORD_MAX} long`);
    if (!(FAMILIES as readonly string[]).includes(t.family)) problems.push(`${t.id}: family ${t.family} is not one of ${FAMILIES.join(', ')}`);
    if (t.means.length < 8 || t.means.length > MEANS_MAX) problems.push(`${t.id}: meaning must be 8-${MEANS_MAX} long`);
    if (/\d/.test(t.means)) problems.push(`${t.id}: a number in its meaning`);
  }
  return problems;
}
