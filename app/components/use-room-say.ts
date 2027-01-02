'use client';

import { useState, type RefObject } from 'react';
import { AUTO_FILED_BODY, autoThreadTitle } from '../lib/forum/anchors';
import type { MediaItem } from '../lib/media/types';
import { chatPicture } from '../lib/watch/chat-picture';
import { keepGuestReturn } from '../lib/watch/guest-return';
import { ownRoomWritten } from '../lib/watch/own-room-written';
import { noteAddedHere } from '../lib/watch/outside-pictures';
import type { Playable } from '../lib/watch/playable';
import { remarkBody } from '../lib/watch/remarks';
import { getWatchRepository } from '../lib/watch/repository';
import type { WatchRoomRead } from '../lib/watch/types';
import { applyLocalChange } from '../lib/watch/use-watch-room';
import { webAnchor } from '../lib/web/bridges';
import { useForum } from './ForumProvider';
import { useRoomIdentity } from './use-room-identity';

/**
 * Saying something in a room: the desktop's chat box (WatchRoom.tsx, ChatPanel) and the phone's (phone/rooms/seat) send through this
 * one. Somebody with no name yet is asked for one first (`asking`, SPEC-guests.md); what was typed stays with the caller.
 */
export function useRoomSay({ read, item, videoRef }: { read: WatchRoomRead; item: MediaItem | undefined; videoRef: RefObject<Playable | null> }) {
  const identity = useRoomIdentity();
  const repository = getWatchRepository();
  const forum = useForum();
  /** The window that asks who is speaking (SPEC-guests.md). What was typed stays in the box behind it. */
  const [asking, setAsking] = useState(false);
  // Logged in from that window: there is nothing left to ask.
  if (asking && identity?.kind === 'account') setAsking(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Room chat on DISCUSS (SPEC-room-chat-discuss.md): said over a MEDIA or KINO result, the line shows on that result's DISCUSS
   * page, and the first one files its forum thread when nobody has commented yet, so it is on the board (credited to the site,
   * as every thread an item files). An account's line only: a guest can't start a board thread. A thread somebody else filed
   * a moment before is not an error.
   */
  function fileDiscussThread(speakerId: string) {
    const entry = read.queue.find((candidate) => candidate.id === read.room.currentEntryId);
    if (identity?.kind !== 'account' || identity.id !== speakerId || read.room.chatOnDiscuss === false) return;
    if (entry === undefined || typeof entry.webRef !== 'string' || entry.webRef.length === 0) return;
    const anchor = webAnchor({ id: entry.webRef, title: entry.link?.title ?? entry.webRef });
    if (forum.threadForAnchor(anchor) !== undefined) return;
    void forum.createThread({ title: autoThreadTitle(anchor), body: AUTO_FILED_BODY, anchor }).catch(() => undefined);
  }

  /** `at`: left as a comment at that second of what is on (remarks.ts) instead of only said. */
  async function send(words: string, speaker: { id: string; label: string; named: boolean } | null = identity, at: number | null = null) {
    if (words.trim().length === 0) return false;
    if (speaker === null || !speaker.named) {
      keepGuestReturn(read.room.id, words);
      setAsking(true);
      return false;
    }
    const body = at === null ? words : remarkBody(words, at);
    setBusy(true);
    setError(null);
    try {
      const roomId = await ownRoomWritten(read.room.id);
      const message = await repository.sendMessage({
        roomId,
        queueEntryId: read.room.currentEntryId,
        mediaItemId: item?.id ?? null,
        author: { id: speaker.id, label: speaker.label },
        body,
        mediaSeconds: at === null ? (videoRef.current?.currentTime ?? 0) : Math.floor(at),
      });
      // An outside picture you sent shows for you at once, as one you pasted into a queue does (`outside-pictures.ts`).
      const picture = chatPicture(body, false);
      if (picture !== null && picture.outside) noteAddedHere(picture.url);
      applyLocalChange(roomId, { kind: 'message', message });
      fileDiscussThread(speaker.id);
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'THE MESSAGE WAS NOT SENT.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { identity, asking, setAsking, busy, error, send };
}
