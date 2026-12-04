'use client';

import { createContext, useContext } from 'react';

/**
 * The prefix a post's page ids wear (`thread-<id>`, `comment-<id>`, `reply-<id>`): none on the board, `forum-window-` in the
 * FORUM window (`FORUM_WINDOW_ID_PREFIX`, `app/lib/forum/forum-window.ts`), so the same post drawn twice never has two
 * elements with one id. The board's jump links and its reply boxes' labels find the board's copy.
 */
const IdPrefix = createContext('');

export const ForumIdScope = IdPrefix.Provider;

export function useForumIdPrefix(): string {
  return useContext(IdPrefix);
}
