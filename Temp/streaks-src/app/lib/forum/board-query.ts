import { tagKey } from './tag-vocabulary';
import { displayTitle, isItemOwnedThread, postCredit } from './site-author';
import type { ForumAnchorKind, ForumComment, ForumTag, ForumThread, ForumTrack } from './types';
import { isStreamThread } from '../watch/rules';
import { sortBoard, type BoardSort, type TopFrame } from './board-sort';
import { dropDuplicateMade, isMadeThread } from './made';

/**
 * Board query: filtering and ordering of the thread list.
 *
 * Pure functions, kept out of the React component so tag inclusion rules can be
 * reasoned about (and tested) directly:
 *
 *   - `any`  keeps posts carrying at least one of the selected tags
 *   - `all`  keeps only posts carrying every selected tag
 *   - the `tags` sort ranks posts by how many of the selected tags they include,
 *     which is what "sort by tag inclusion" means, with newest first as the
 *     tie-breaker.
 *
 * A tag counts **wherever it sits on the thread**: the tags on the post itself and the tags on any
 * of its replies. That is not a detail - the tag chooser counts both (see `buildTagVocabulary` in
 * ./tag-vocabulary.ts), so a MECHANICS tag typed into a reply makes the MECHANICS chip read
 * `MECHANICS (1)`. If the filter only read `thread.tags` that chip would promise a post the board
 * could not show. `threadTagMatches` also reports *where* each hit was found, so a card can say
 * "matched in a reply" and open it.
 *
 * Free text looks at the title, the body, the item the post is filed under, the
 * tags and the accounts on it - so a post is findable by whoever it is credited
 * to, and by anyone who replied.
 */

/** The board's sorts live in ./board-sort.ts (HOT, NEW, TOP, MOST REPLIES, TITLE A-Z, BY TAG). */
export type SortMode = BoardSort;
/**
 * `stream`: the records of watch-together streams (board posts whose anchor names a room).
 * `activity`: the rows the site files by itself, MADE and COMMENTS ON (`isActivityThread`), the ACTIVITY tab.
 */
export type SourceFilter = 'all' | ForumAnchorKind | 'stream' | 'activity';
export type TagMatchMode = 'any' | 'all';

export type BoardQuery = {
  /** Free text search across title, body, source item, tags and account names. */
  query: string;
  sourceFilter: SourceFilter;
  /** Canonical tag keys to include. */
  tagKeys: string[];
  tagMatchMode: TagMatchMode;
  sortMode: SortMode;
  /** TOP's time frame (default THIS WEEK); every other sort ignores it. */
  topFrame?: TopFrame;
  /** The clock TOP's frame is measured from; now, unless a check passes one in. */
  now?: number;
  /**
   * Keep only posts that carry music: a track filed with the post, or one filed with a reply to it.
   *
   * The board is where an MP3 gets filed (the composer attaches one), so "the music on the board" is
   * a reading of the board rather than a second shelf - and a post with a reply that carries a track
   * is a post somebody came to the music through, which is why a reply's track counts.
   */
  musicOnly?: boolean;
  /**
   * Keep only posts that carry a picture of their own: artwork attached to the post, or to one of its
   * replies.
   *
   * This is what the board's gallery view reads the list through, and it is deliberately narrower
   * than `collectThreadImages` (./media.ts). That one falls back to the artwork of the *item* a
   * thread is filed under, which is why a collapsed row can preview a concept sheet - but a gallery
   * of "the posts with pictures in them" that showed every comment on every sheet would be the
   * archive drawn a second time, and the artwork would belong to the item rather than to the post
   * the reader is looking at.
   */
  imageOnly?: boolean;
  /**
   * Music tag keys to include: keep posts whose tracks wear at least one of them.
   *
   * These are the sound's own vocabulary (`app/lib/audio/tags.ts`), not the board's - a music tag
   * sits on a track, so choosing one asks a question about the music rather than about the writing.
   */
  musicTagKeys?: string[];
  /**
   * Posts people wrote only: leave out the MADE and COMMENTS ON rows, which live under ACTIVITY (Luke, 2026-11-30: "the
   * main feed is only posts people wrote"). FEED sets it; GALLERY does not, so its tiles are as they were.
   */
  postsOnly?: boolean;
};

/** Canonical keys of the tags on the post itself. */
export function postTagKeys(thread: ForumThread): string[] {
  return thread.tags.map((tag) => tagKey(tag.label));
}

/** Canonical keys of every tag on the post's replies. */
export function replyTagKeys(thread: ForumThread): string[] {
  return thread.comments.flatMap((comment) => comment.tags.map((tag) => tagKey(tag.label)));
}

/**
 * Canonical keys of every tag on the thread, the replies included.
 *
 * Every tag is kept, `source` and the retired housekeeping badges with them, because a hand-written
 * `#tag-board` still has to find the posts that wear one even though the badge itself is no longer
 * drawn.
 */
export function threadTagKeys(thread: ForumThread): string[] {
  return [...new Set([...postTagKeys(thread), ...replyTagKeys(thread)])];
}

/**
 * One tag a thread matched a filter with, and where on the thread it was found.
 *
 * `comment` is undefined for a hit on the post itself; when it is set the tag is on that reply -
 * which is what lets a card name the reply and offer to open it.
 */
export type TagMatch = {
  tag: ForumTag;
  comment?: ForumComment;
};

/**
 * Every tag on the thread that the selected keys include, in the order the thread holds them.
 *
 * Duplicates are kept: two replies tagged SPOILER are two matches, and the card has two replies to
 * point at.
 */
export function threadTagMatches(thread: ForumThread, tagKeys: string[]): TagMatch[] {
  const keys = normaliseKeys(tagKeys);
  if (keys.length === 0) return [];

  const wanted = new Set(keys);
  const matches: TagMatch[] = [];

  for (const tag of thread.tags) {
    if (wanted.has(tagKey(tag.label))) matches.push({ tag });
  }

  for (const comment of thread.comments) {
    for (const tag of comment.tags) {
      if (wanted.has(tagKey(tag.label))) matches.push({ tag, comment });
    }
  }

  return matches;
}

/**
 * Every account name that shows on a post.
 *
 * That is whoever the post is credited to (the site, for a thread an item's
 * comment box opened) plus everybody who replied - so searching an account finds
 * the posts it started and the conversations it joined.
 */
export function threadAccountNames(thread: ForumThread): string[] {
  const names = new Set<string>();

  const credit = postCredit(thread);
  if (credit.displayName.length > 0) names.add(credit.displayName);

  for (const comment of thread.comments) {
    if (comment.author.displayName.length > 0) names.add(comment.author.displayName);
  }

  return [...names];
}

/**
 * Selected keys are normalised and de-duplicated here, so a hand-written hash
 * like `#tag-LORE` behaves exactly like `#tag-lore`.
 */
function normaliseKeys(tagKeys: string[]): string[] {
  return [...new Set(tagKeys.map((key) => tagKey(key)).filter((key) => key.length > 0))];
}

/** How many of the selected tags this thread includes, replies counted. */
export function countTagHits(thread: ForumThread, tagKeys: string[]): number {
  const keys = normaliseKeys(tagKeys);
  if (keys.length === 0) return 0;

  const threadKeys = threadTagKeys(thread);
  return keys.filter((key) => threadKeys.includes(key)).length;
}

export function matchesTagFilter(thread: ForumThread, tagKeys: string[], mode: TagMatchMode): boolean {
  const keys = normaliseKeys(tagKeys);
  if (keys.length === 0) return true;

  const hits = countTagHits(thread, keys);
  return mode === 'all' ? hits === keys.length : hits > 0;
}

/**
 * Every track filed on a thread: the post's own first, then those of its replies, in the order a
 * reader meets them.
 */
export function threadTracks(thread: ForumThread): ForumTrack[] {
  const tracks: ForumTrack[] = [];

  if (thread.track !== undefined) tracks.push(thread.track);
  for (const comment of thread.comments) if (comment.track !== undefined) tracks.push(comment.track);

  return tracks;
}

/** True when a post carries music at all - its own track, or one a reply came with. */
export function carriesMusic(thread: ForumThread): boolean {
  return thread.track !== undefined || thread.comments.some((comment) => comment.track !== undefined);
}

/**
 * True when a post carries a picture of its own - attached to the post, or to one of its replies.
 *
 * Written as the twin of `carriesMusic` on purpose: both answer "does this thread have one of these
 * in it", both count a reply's attachment, and both are read by a filter rather than by a drawing.
 * The item's own artwork is not counted (see `BoardQuery.imageOnly`).
 */
export function carriesImage(thread: ForumThread): boolean {
  return thread.media !== undefined || thread.comments.some((comment) => comment.media !== undefined);
}

/**
 * True when the thread's tracks wear any of the chosen music tags; no choice takes everything.
 *
 * A track's tags are written in the site's one tag grammar (`app/lib/audio/tags.ts`), so they are
 * compared by canonical key here exactly as the board's own tags are - `LO-FI` in a tag list and
 * `lo fi` in a filter are the same tag.
 */
export function matchesMusicTags(thread: ForumThread, musicTagKeys: string[] = []): boolean {
  const wanted = normaliseKeys(musicTagKeys);
  if (wanted.length === 0) return true;

  return threadTracks(thread).some((track) =>
    (track.tags ?? []).some((tag) => wanted.includes(tagKey(tag))),
  );
}

/**
 * Whether a post belongs on the main board (ALL SOURCES). An auto-made stream record (`STREAM :: <host> :: <day>`)
 * waits under STREAMS until somebody replies to it, then it is back on the main board (Luke's 4A, 2026-11-17: the
 * board was flooded with them).
 */
export function onMainBoard(thread: ForumThread): boolean {
  return !isStreamThread(thread) || thread.comments.length > 0;
}

/**
 * A row the site filed by itself rather than a post somebody wrote: a `[ MADE ]` row, or an item's own COMMENTS ON
 * thread (the thread a comment on a lore page, a song or a profile opens). These are the ACTIVITY tab (Luke,
 * 2026-11-30: "A new ACTIVITY tab").
 *
 * How an item's own thread is told from a person's post FILED UNDER the same item (`isItemOwnedThread`): the site makes
 * it with the auto-filed body (empty, or the old placeholder line) and puts the person's words in its first reply, while
 * a person's post cannot be sent with a body under four letters (NewPostForm). So the body tells them apart, not the
 * anchor or the title.
 */
export function isActivityThread(thread: ForumThread): boolean {
  return isMadeThread(thread) || isItemOwnedThread(thread);
}

/** Whether a row is on FEED: on the main board, and a post somebody wrote (not an ACTIVITY row). */
export function onFeed(thread: ForumThread): boolean {
  return onMainBoard(thread) && !isActivityThread(thread);
}

export function selectBoardThreads(threads: ForumThread[], options: BoardQuery): ForumThread[] {
  const needle = options.query.trim().toLowerCase();

  // One MADE row a person a day, however many racing tabs filed (SPEC-forum-v3.md, M4A).
  const filtered = dropDuplicateMade(threads).filter((thread) => {
    if (options.postsOnly === true && isActivityThread(thread)) return false;
    if (options.sourceFilter === 'activity') {
      if (!isActivityThread(thread)) return false;
    } else if (options.sourceFilter === 'stream') {
      if (!isStreamThread(thread)) return false;
    } else if (options.sourceFilter === 'all') {
      if (!onMainBoard(thread)) return false;
    } else if (thread.anchor.kind !== options.sourceFilter) return false;
    // BOARD THREADS is a narrower ALL: an unanswered stream record waits under STREAMS there too (SPEC-forum-v2.md, 4A).
    else if (options.sourceFilter === 'board' && !onMainBoard(thread)) return false;
    if (!matchesTagFilter(thread, options.tagKeys, options.tagMatchMode)) return false;
    if (options.musicOnly === true && !carriesMusic(thread)) return false;
    if (options.imageOnly === true && !carriesImage(thread)) return false;
    if (!matchesMusicTags(thread, options.musicTagKeys)) return false;
    if (needle.length === 0) return true;

    return (
      displayTitle(thread).toLowerCase().includes(needle) ||
      thread.body.toLowerCase().includes(needle) ||
      thread.anchor.label.toLowerCase().includes(needle) ||
      thread.tags.some((tag) => tag.label.toLowerCase().includes(needle) || tagKey(tag.label).includes(needle)) ||
      threadAccountNames(thread).some((name) => name.toLowerCase().includes(needle))
    );
  });

  return sortBoard(filtered, {
    // BY TAG means nothing with no tags picked: the board reads as HOT until some are.
    sort: options.sortMode === 'tags' && options.tagKeys.length === 0 ? 'hot' : options.sortMode,
    frame: options.topFrame,
    now: options.now,
    tagKeys: options.tagKeys,
  });
}
