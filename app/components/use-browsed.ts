'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { hiddenKeys } from '../lib/recommender/engine';
import { notForMe, readHistory, subscribeHistory } from '../lib/recommender/history';
import { browserHref } from '../lib/seeing/address';
import { askToSee } from '../lib/seeing/ask';
import { browsedCards, laneFrom, type BrowsedCard, type BrowsedRead } from '../lib/seeing/browsed';
import { readBrowsed } from '../lib/seeing/browsed-read';
import { openInside } from '../lib/seeing/doors';
import { ROOM_KEY_HELD, answerWithin } from '../lib/seeing/room-key-limit';
import { keptPages, keptPagesOnServer, openKeptPagesOf, subscribeToKeptPages } from '../lib/seeing/pages-store';
import { sendFind, type SentWords } from '../lib/seeing/send-find';
import { subscribeToTrayPlace, trayPlace, trayPlaceOnServer } from '../lib/seeing/tray-place';
import { wordsIn } from './ForYouParts';
import { useAuth } from './AuthProvider';

export type Browsed = {
  /** The signed-in person, or null (no cards: FROM YOUR BROWSING is theirs alone). */
  me: string | null;
  /** The cards, newest first; null until the read has answered (a signed-out reader has none at once: `[]`). */
  cards: readonly BrowsedCard[] | null;
  /**
   * Every one of the reader's own browsed cards, newest first, not just the newest 18 (ORIGIN's title search reads them all). A function, and built the first
   * time it is asked and not before: a page that never uses ORIGIN (FOR YOU, a plain MEDIA load) never pays for thousands of cards.
   */
  every: () => readonly BrowsedCard[] | null;
  /** The reader's "browser suggestions" switch: null until it has been read (and for a signed-out reader). */
  on: boolean | null;
  /** Where the room key sends (the place BROWSER's MEDIA tray last went: QUEUE to begin with). */
  place: 'play' | 'queue';
  said: Readonly<Record<string, SentWords | 'sending'>>;
  open: (card: BrowsedCard) => void;
  send: (card: BrowsedCard) => void;
  hide: (card: BrowsedCard) => void;
};

/**
 * FROM YOUR BROWSING's read and keys (SPEC-browser-hooked-in.md, stage 4), in one place for both ways it is drawn: FOR YOU's row
 * (BrowsedLane.tsx) and the cards among MEDIA's default feed (WebStream.tsx, R1201-19). What the signed-in person watched or
 * listened to in BROWSER, and the pages they kept, for them alone and only while their switch is on (HISTORY's "BROWSER's pages
 * feed your suggestions"). Opening goes into BROWSER, inside the site; the room key sends it as BROWSER's MEDIA tray does, within
 * the same 15 s; NOT FOR ME hides it, as on FOR YOU's cards. A hidden list that can't be read draws nothing (fail closed).
 */
export function useBrowsed(): Browsed {
  const { user } = useAuth();
  const me = user?.id ?? null;
  const router = useRouter();
  const kept = useSyncExternalStore(subscribeToKeptPages, keptPages, keptPagesOnServer);
  const place = useSyncExternalStore(subscribeToTrayPlace, trayPlace, trayPlaceOnServer) ?? 'queue';
  const [read, setRead] = useState<BrowsedRead | null>(null);
  /** Hidden at the press, before the history says so (or when it is paused and keeps nothing). */
  const [hiddenHere, setHiddenHere] = useState<ReadonlySet<string>>(new Set());
  const [said, setSaid] = useState<Record<string, SentWords | 'sending'>>({});
  /** The cards whose send has not ended yet (R1201-25): held past the 15 s words until the answer, or the 2-minute ceiling. */
  const going = useRef(new Set<string>());

  useEffect(() => {
    if (me === null) return;
    void openKeptPagesOf(me);
    let live = true;
    const load = () =>
      void Promise.all([readBrowsed(me).catch(() => ({ on: false, rows: [] })), readHistory().then(hiddenKeys, () => null)]).then(([browsed, hidden]) => {
        if (live) setRead(laneFrom(browsed, hidden));
      });
    load();
    // The switch, NOT FOR ME and ERASE MY HISTORY all tell the history's listeners: the cards follow at once.
    const stop = subscribeHistory(load);
    return () => {
      live = false;
      stop();
    };
  }, [me]);

  const cards = useMemo((): readonly BrowsedCard[] | null => {
    if (me === null) return [];
    if (read === null) return null;
    if (!read.on) return [];
    const hidden = new Set([...read.hidden, ...hiddenHere]);
    return browsedCards(read.rows, kept, me, hidden);
  }, [me, read, kept, hiddenHere]);

  const every = useMemo(() => {
    const memo: { built?: readonly BrowsedCard[] } = {};
    return (): readonly BrowsedCard[] | null => {
      if (memo.built !== undefined) return memo.built;
      if (read === null && me !== null) return null;
      const made = me === null || read === null || !read.on ? [] : browsedCards(read.rows, kept, me, new Set([...read.hidden, ...hiddenHere]), Infinity);
      memo.built = made;
      return made;
    };
  }, [me, read, kept, hiddenHere]);

  const send = (card: BrowsedCard) => {
    if (me === null || card.item === null) return;
    // R1201-25: a card whose send is still going keeps it, as BROWSER's keys do: a second press sends nothing and says so.
    if (going.current.has(card.key)) {
      if (said[card.key] !== 'sending') setSaid((now) => ({ ...now, [card.key]: { words: ROOM_KEY_HELD.sending, fault: true } }));
      return;
    }
    going.current.add(card.key);
    setSaid((now) => ({ ...now, [card.key]: 'sending' }));
    const item = card.item;
    const put = (answer: SentWords) => setSaid((now) => ({ ...now, [card.key]: answer }));
    // The same 15 s as BROWSER's keys: still going then, the card says so and its real answer is written when it lands; with
    // no answer in 2 minutes the card is freed and says to look in the queue first.
    void answerWithin(() => sendFind(item, place, me), undefined, put, undefined, () => going.current.delete(card.key)).then(put);
  };
  const open = (card: BrowsedCard) => {
    if (card.copy) {
      askToSee(card.open);
      router.push(browserHref(null));
    } else openInside(card.open, (href) => router.push(href));
  };
  const hide = (card: BrowsedCard) => {
    setHiddenHere((now) => new Set([...now, card.key]));
    void notForMe({ kind: 'media', ref: card.ref, title: card.title, maker: '', words: wordsIn(card.title) });
  };
  return { me, cards, every, on: me === null || read === null ? null : read.on, place, said, open, send, hide };
}
