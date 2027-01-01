'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { newestOf, settle, withPins, type Settled } from '../../../../lib/forum/one-page';
import { accountOf, GUEST_ACCOUNT, loadMarks, subscribeToMergedMarks } from '../../../../lib/forum/read-state';
import type { ForumComment, ForumThread, ThreadPin } from '../../../../lib/forum/types';
import { useAuth } from '../../../AuthProvider';
import { forgetKeptScroll } from '../../../disc/use-kept-scroll';
import { useForum } from '../../../ForumProvider';

/**
 * One look into FORUM (docs/phone.md, "FORUM, one page"): what was settled as one came in, what one unfolded, and what one sent that
 * the board has not told us of yet. It outlives the page, so that somebody who goes to a person and comes back finds the same page;
 * after ten minutes away it is a new look, with what is new by then.
 */
type Visit = {
  account: string;
  settled: Settled;
  /** Settled from the board kept in this browser, before the fresh one was read. */
  early: boolean;
  /** The pins it was settled with. */
  pins: readonly ThreadPin[];
  /** Posts whose answers one unfolded. */
  whole: readonly string[];
  /** How many of the older posts lie open. */
  open: number;
  sentPosts: readonly ForumThread[];
  sentAnswers: readonly ForumComment[];
};

const AWAY_MS = 10 * 60 * 1000;
let visit: Visit | null = null;
let left: number | null = null;
const hearers = new Set<() => void>();
const put = (next: Visit | null) => {
  visit = next;
  for (const hear of hearers) hear();
};
const subscribe = (hear: () => void) => {
  hearers.add(hear);
  return () => void hearers.delete(hear);
};

export const changeVisit = (change: (now: Visit) => Partial<Visit>) => {
  if (visit !== null) put({ ...visit, ...change(visit) });
};

/** The board with what one has sent and it does not hold yet. */
function withSent(threads: readonly ForumThread[], now: Visit | null): readonly ForumThread[] {
  if (now === null || (now.sentPosts.length === 0 && now.sentAnswers.length === 0)) return threads;
  const all = [...now.sentPosts.filter((each) => !threads.some((one) => one.id === each.id)), ...threads];
  return all.map((thread) => {
    const more = now.sentAnswers.filter((each) => each.threadId === thread.id && !thread.comments.some((one) => one.id === each.id));
    return more.length === 0 ? thread : { ...thread, comments: [...thread.comments, ...more] };
  });
}

const pageTop = () => document.querySelector('.disc-page[data-up]')?.scrollTop ?? 0;

export function useVisit(openAt: number) {
  const { threads, pins, ready, author } = useForum();
  const { status } = useAuth();
  const account = accountOf(author);
  const me = account === GUEST_ACCOUNT ? null : account;
  const now = useSyncExternalStore(subscribe, () => visit, () => null);

  const fresh = (early: boolean) => put({ account, settled: settle(threads, pins, loadMarks(account), me, Date.now()), early, pins, whole: [], open: openAt, sentPosts: [], sentAnswers: [] });

  useEffect(() => {
    if (left !== null && Date.now() - left > AWAY_MS) {
      forgetKeptScroll('/forum');
      put(null);
    }
    left = null;
    return () => {
      left = Date.now();
    };
  }, []);

  useEffect(() => {
    if (status === 'loading' || (!ready && threads.length === 0)) return;
    // The fresh board takes the kept one's place, unless somebody is already reading: then what it brings waits.
    if (visit === null || visit.account !== account || (visit.early && ready && pageTop() < 8)) fresh(!ready);
    else if (visit.early && ready) changeVisit(() => ({ early: false }));
    // Under somebody who is already reading nothing moves.
    if (visit !== null && visit.pins !== pins) changeVisit((old) => ({ pins, ...(pageTop() < 8 ? { settled: withPins(old.settled, threads, pins, me, Date.now()) } : {}) }));
  });

  // What one has read on another machine is told a moment after one comes in: settled anew with it, unless one is already reading.
  const told = useRef(() => {});
  useEffect(() => {
    told.current = () => {
      if (visit !== null && visit.account === account && pageTop() < 8) fresh(visit.early);
    };
  });
  useEffect(() => subscribeToMergedMarks(() => told.current()), []);

  return {
    now: now?.account === account ? now : null,
    threads: withSent(threads, now),
    account,
    me,
    /** Brings what waited: the page is settled anew. */
    bring: () => {
      if (newestOf(threads) > 0) fresh(false);
    },
  };
}
