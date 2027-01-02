'use client';

import { useEffect, useMemo, useState, type RefObject } from 'react';
import { readRemark } from '../../../../lib/watch/remarks';
import type { Playable } from '../../../../lib/watch/playable';
import type { DiscussLine, WatchMessage, WatchQueueEntry } from '../../../../lib/watch/types';
import { useDiscussChat } from '../../../RoomChatLines';

/** A step of the clock longer than this is a jump, not watching: what was skipped does not come. */
const A_STEP = 5;

/**
 * The comments left in what is on, on other evenings and in other rooms, each as its moment goes by: the very lines its DISCUSS page
 * shows, so who may see them, and whose name, is the database's own rule (`discuss_room_chat`).
 */
export function useAgain(entry: WatchQueueEntry | undefined, messages: readonly WatchMessage[], videoRef: RefObject<Playable | null>): { line: DiscussLine; since: string }[] {
  const lines = useDiscussChat(entry === undefined ? undefined : { webRef: entry.webRef ?? null, mediaItemId: entry.mediaItemId, urls: entry.link === null ? [] : [entry.link.url] });
  const play = entry?.id ?? null;
  // What was said over this very play stands in the talk already.
  const ids = lines.filter((line) => readRemark(line) !== null && !messages.some((message) => message.id === line.id && message.queueEntryId === play)).map((line) => line.id).join();
  const left = useMemo(() => lines.filter((line) => ids.split(',').includes(line.id)), [ids]); // eslint-disable-line react-hooks/exhaustive-deps -- the ids say which; the list itself is new at every look
  const [come, setCome] = useState<{ play: string | null; list: { line: DiscussLine; since: string }[] }>({ play, list: [] });
  useEffect(() => {
    if (left.length === 0) return;
    let was: number | null = null;
    const timer = window.setInterval(() => {
      const now = videoRef.current?.currentTime ?? null;
      const from = was;
      was = now;
      if (now === null || from === null || now <= from || now - from > A_STEP) return;
      const due = left.filter((line) => {
        const at = readRemark(line)?.at ?? -1;
        return at > from - (from < 1 ? 1 : 0) && at <= now;
      });
      if (due.length === 0) return;
      const since = new Date().toISOString();
      setCome((old) => {
        const list = old.play === play ? old.list : [];
        const fresh = due.filter((line) => !list.some((each) => each.line.id === line.id));
        return fresh.length === 0 ? old : { play, list: [...list, ...fresh.map((line) => ({ line, since }))] };
      });
    }, 500);
    return () => window.clearInterval(timer);
  }, [left, play, videoRef]);
  return come.play === play ? come.list : NONE;
}

const NONE: { line: DiscussLine; since: string }[] = [];
