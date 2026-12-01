import type { TagMatchMode } from './board-query';
import type { BoardView } from './board-address';

/** A key the empty board offers, each undoing one thing that emptied it. */
export type EmptyClear = 'tags' | 'source' | 'music' | 'feed' | 'activity';

export type EmptyBoard = { line: string; clears: EmptyClear[] };

export type EmptyBoardInput = {
  view: BoardView;
  /** The picked tags' labels, as their chips say them. */
  tagLabels: string[];
  match: TagMatchMode;
  /** The source's label (`ASSET THREADS`), or null for ALL SOURCES. */
  sourceLabel: string | null;
  musicOnly: boolean;
  musicTagCount: number;
  /** How many rows the ACTIVITY tab holds (MADE, COMMENTS ON): an empty FEED names them rather than reading as dead. */
  activityCount?: number;
};

/**
 * What an empty board says, and the keys that clear what emptied it (SPEC-forum-v2.md, Luke's 11A: "NO THREADS MATCH."
 * left a reader guessing). Only called once the board has posts at all: an empty board says so elsewhere.
 * On STREAMS and ACTIVITY every filter is set aside (12A), so an empty list there only means there are none.
 * A FEED with no posts but rows under ACTIVITY says so and offers the tab (R1130-62): the board is not dead, only quiet.
 */
export function emptyBoardLine(input: EmptyBoardInput): EmptyBoard {
  if (input.view === 'streams') return { line: 'NO STREAMS ON RECORD.', clears: [] };
  if (input.view === 'activity') return { line: 'NO ACTIVITY YET.', clears: [] };

  const gallery = input.view === 'gallery';
  const clears: EmptyClear[] = [];
  let line = gallery ? 'NO PICTURES' : 'NOTHING';

  if (input.tagLabels.length > 0) {
    line += ` TAGGED ${input.tagLabels.join(input.match === 'all' ? ' AND ' : ' OR ')}`;
    clears.push('tags');
  }
  if (input.sourceLabel !== null) {
    line += ` IN ${input.sourceLabel}`;
    clears.push('source');
  }
  if (input.musicOnly || input.musicTagCount > 0) {
    line += input.musicTagCount > 0 ? ' WITH THOSE SOUNDS' : ' WITH MUSIC';
    clears.push('music');
  }
  if (gallery) clears.push('feed');

  const activityCount = input.activityCount ?? 0;
  if (!gallery && clears.length === 0 && activityCount > 0) {
    return { line: `NO POSTS YET. ACTIVITY HAS ${activityCount}.`, clears: ['activity'] };
  }
  if (clears.length === (gallery ? 1 : 0)) line = gallery ? 'NO PICTURES ON THE BOARD YET' : 'NO THREADS MATCH';
  return { line: `${line}.`, clears };
}
