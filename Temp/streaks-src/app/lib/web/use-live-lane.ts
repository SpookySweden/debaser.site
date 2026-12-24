'use client';

import { useEffect, useState } from 'react';
import type { HistoryRow } from '../recommender/types';
import { keptSessionAccount, readKept, writeKept } from '../kept/kept';
import { loadLiveNow } from './everywhere-client';
import { readPlays } from '../history/plays';
import { liveAsk, orderLives, playedChannel } from './live-lane';
import type { Taste } from './recommend';
import type { WebItem } from './types';

/** The lives as last ordered here are kept this long (R1130-64); a visit without them waits LIVE_WAIT_MS, 1 s since Luke's answer of 2026-12-05 (R1130-64 B). */
export const LIVE_KEPT_MS = 2 * 60_000;
const LIVE_KEPT = 'media.live';
const LIVE_KEPT_VERSION = 1;

/**
 * The LIVE places of MEDIA's default feed (SPEC-live-streams.md): the lives `/api/web/live` finds for what live-lane.ts asks
 * (history and HISTORY's room plays, linked YouTube and makers, the taste's words), in the reader's order. Steady all day. A signed-out visitor with no
 * history gets the most-watched lives (Twitch's own order, never shown). Null until they have answered (empty on any
 * failure); `on` false asks for nothing; asked once a visit. A live is read live and never saved to the site; this browser
 * keeps the order it last drew for two minutes (app/lib/kept/kept.ts, per account), so MEDIA opened again soon after
 * draws it at once without asking again.
 */
export function useLiveLane(on: boolean, taste: Taste | null, history: readonly HistoryRow[] | null, youtubeMakers: readonly string[], now: number): WebItem[] | null {
  const [lives, setLives] = useState<WebItem[] | null>(null);
  /** null while the kept copy is being looked for; then whether one answered. */
  const [keptAnswered, setKeptAnswered] = useState<boolean | null>(null);
  useEffect(() => {
    if (!on || keptAnswered !== null) return;
    let live = true;
    void (async () => {
      const account = keptSessionAccount();
      const kept = account === null ? null : await readKept<WebItem[]>(account, LIVE_KEPT, LIVE_KEPT_VERSION);
      const age = kept === null ? Number.NaN : Date.now() - Date.parse(kept.at);
      const usable = kept !== null && Array.isArray(kept.data) && age >= 0 && age < LIVE_KEPT_MS;
      if (!live) return;
      if (usable) setLives((current) => current ?? kept.data);
      setKeptAnswered(usable);
    })();
    return () => {
      live = false;
    };
  }, [on, keptAnswered]);
  const ready = on && keptAnswered === false && taste !== null && history !== null;
  useEffect(() => {
    if (!ready || lives !== null || taste === null || history === null) return;
    let live = true;
    void (async () => {
      const account = keptSessionAccount();
      // The channels watched in a room (HISTORY), newest first; none when HISTORY can't be read.
      const plays = await readPlays(300).catch(() => []);
      const played = [...new Set(plays.flatMap((play) => (play.kind === 'video' ? (playedChannel(play.ref) ?? []) : [])))];
      const items = await loadLiveNow(liveAsk(taste, history, youtubeMakers, played));
      const ordered = orderLives(items, taste, history, now, played);
      // An empty answer may be a failed one: it is not kept, so the next visit asks again.
      if (account !== null && ordered.length > 0) void writeKept(account, LIVE_KEPT, LIVE_KEPT_VERSION, ordered);
      if (live) setLives(ordered);
    })();
    return () => {
      live = false;
    };
    // Asked once a visit, with what was known when the feed first drew; a later answer never reshuffles it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  return lives;
}
