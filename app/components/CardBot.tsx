'use client';

/**
 * CARDBOT (SPEC-cardbot.md, Luke 2026-12-06: "new tool called "cardbot""): one window, a row of game sections across the
 * top (HEARTHSTONE only for now; the row is there so a later game slots in, 7a), and inside HEARTHSTONE the four views
 * DECKS, LIVE, HISTORY and STATS. Push 1 built DECKS; push 2 LIVE's connection to the game's logs (the reader runs while
 * this window is open, whichever view is showing); push 3 the match itself; push 4 HISTORY (each finished match kept by
 * itself); push 5 STATS, counted from them.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cardbotRepository } from '../lib/cardbot/cardbot-repository';
import { useKeeper } from '../lib/cardbot/live/use-keeper';
import { canFloat, openFloat } from '../lib/cardbot/live/float';
import { folderKey } from '../lib/cardbot/live/folder';
import { connectionWords } from '../lib/cardbot/live/connection';
import { useLiveReader, type LiveView } from '../lib/cardbot/live/live';
import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain, explainFrom, type Explanation } from '../lib/ui/explain';
import { useAuth } from './AuthProvider';
import CardBotDecks from './CardBotDecks';
import CardBotHistory from './CardBotHistory';
import CardBotLive from './CardBotLive';
import CardBotMatch from './CardBotMatch';
import CardBotStats from './CardBotStats';

type View = 'decks' | 'live' | 'history' | 'stats';
const VIEWS: { view: View; label: string }[] = [
  { view: 'decks', label: 'DECKS' },
  { view: 'live', label: 'LIVE' },
  { view: 'history', label: 'HISTORY' },
  { view: 'stats', label: 'STATS' },
];

const PANEL = 'focus-visible:outline-2 focus-visible:outline-focus-ring';

/** What each view's key says it does (EXPLAIN). */
const VIEW_WORDS: Record<View, Explanation> = {
  decks: { what: 'Shows a Hearthstone deck from its deck code, and your saved decks.', why: 'Paste a code to see every card, name it, save it, copy it back, and pick the deck you play next. Left and right arrows move between the tabs.' },
  live: { what: 'Follows the match you are playing.', why: 'The cards left in your deck with the odds of drawing each, and every card your opponent plays or reveals. It reads the game\'s own log on this computer.' },
  history: { what: 'Lists the matches you have played with CARDBOT open.', why: 'Newest first: the deck, both classes, who went first, the result; one opens to its cards turn by turn. Private to you.' },
  stats: { what: 'Counts your wins.', why: 'Each deck\'s win rate, against each class, going first against the coin, and the cards that win most.' },
};

/** What the FLOAT window holds: a first line about fullscreen games, where LIVE stands, and the match (SPEC, 1c). */
function FloatView({ live }: { live: LiveView }) {
  const connection = connectionWords(live.status, new Date());
  return (
    // Its own paper: the float's page has no window around it, and its body takes the desktop's backdrop (black).
    <div className="flex min-h-screen flex-col gap-2 bg-paper p-2 text-ink" data-cardbot-float-view>
      <p className="text-label text-ink-quiet">STAYS ON TOP OF OTHER WINDOWS. OVER A FULLSCREEN GAME IT MAY NOT SHOW: USE THE GAME&apos;S WINDOWED MODE IF SO.</p>
      <h1 className="sr-only">CARDBOT</h1>
      <p className="py-1 text-label text-ink">{connection.line}</p>
      {live.status.kind === 'connected' && live.match ? <CardBotMatch match={live.match} compact /> : null}
    </div>
  );
}

export default function CardBot() {
  const [view, setView] = useState<View>('decks');
  const { user, status } = useAuth();
  const live = useLiveReader(status === 'loading' ? null : folderKey(user?.id ?? null));
  const repo = useMemo(() => cardbotRepository(), []);
  // Each finished match kept by itself (push 4), while this window is open, whichever view shows.
  const kept = useKeeper(live.finished, status === 'signed-in' && user ? user.id : null, status !== 'loading', repo);
  const [floatWin, setFloatWin] = useState<Window | null>(null);
  const [floatable, setFloatable] = useState(false);

  useEffect(() => {
    // Known only in the browser; read after the first draw so the server's page and the browser's agree.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFloatable(canFloat());
  }, []);
  // The float closes with CARDBOT.
  useEffect(() => () => floatWin?.close(), [floatWin]);
  // A second press while the window is still opening does nothing; a window that arrives after CARDBOT closed is shut.
  const opening = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const pressFloat = useCallback(async () => {
    if (floatWin) {
      floatWin.focus();
      return;
    }
    if (opening.current) return;
    opening.current = true;
    try {
      const win = await openFloat(() => mounted.current && setFloatWin(null));
      if (!mounted.current) win?.close();
      else setFloatWin(win);
    } finally {
      opening.current = false;
    }
  }, [floatWin]);

  return (
    <div className="flex flex-col gap-2 py-2" data-cardbot>
      <div role="group" aria-label="Card games" className="flex flex-wrap gap-2 px-2">
        <button type="button" aria-pressed className={`${PLATE_PRESSED} cursor-pointer`} {...explain('Shows the HEARTHSTONE section.', 'The only game so far; a later one gets its own key here.')}>
          [ HEARTHSTONE ]
        </button>
      </div>

      <div
        role="tablist"
        aria-label="Hearthstone views"
        className="flex flex-wrap gap-2 px-2"
        onKeyDown={(event) => {
          const at = VIEWS.findIndex((v) => v.view === view);
          const last = VIEWS.length - 1;
          const to = { ArrowRight: at === last ? 0 : at + 1, ArrowLeft: at === 0 ? last : at - 1, Home: 0, End: last }[event.key];
          if (to === undefined) return;
          event.preventDefault();
          const next = VIEWS[to].view;
          setView(next);
          document.getElementById(`cb-tab-${next}`)?.focus();
        }}
      >
        {VIEWS.map((each) => (
          <button
            key={each.view}
            type="button"
            role="tab"
            id={`cb-tab-${each.view}`}
            aria-selected={view === each.view}
            aria-controls={`cb-panel-${each.view}`}
            tabIndex={view === each.view ? 0 : -1}
            onClick={() => setView(each.view)}
            className={view === each.view ? `${PLATE_PRESSED} cursor-pointer` : PLATE}
            data-cardbot-tab={each.view}
            {...explainFrom(VIEW_WORDS[each.view])}
          >
            [ {each.label} ]
          </button>
        ))}
      </div>

      {/* DECKS stays, out of sight, while another tab shows: a pasted deck is still there on the way back. */}
      <div role="tabpanel" id="cb-panel-decks" aria-labelledby="cb-tab-decks" tabIndex={0} hidden={view !== 'decks'} className={PANEL}>
        <CardBotDecks />
      </div>
      {view === 'decks' ? null : (
        <div role="tabpanel" id={`cb-panel-${view}`} aria-labelledby={`cb-tab-${view}`} tabIndex={0} className={PANEL}>
          {view === 'live' ? (
            <CardBotLive live={live} kept={kept.words} float={{ can: floatable, open: floatWin !== null, press: () => void pressFloat() }} />
          ) : view === 'history' ? (
            <CardBotHistory newlyKept={kept.newlyKept} />
          ) : (
            <CardBotStats newlyKept={kept.newlyKept} />
          )}
        </div>
      )}

      {floatWin ? createPortal(<FloatView live={live} />, floatWin.document.body) : null}

      <footer className="px-2 pt-2 text-label text-ink" data-cardbot-notice>
        ©2014 Blizzard Entertainment, Inc. All rights reserved. Heroes of Warcraft is a trademark, and Hearthstone is a registered trademark of Blizzard
        Entertainment, Inc. in the U.S. and/or other countries. CARDBOT isn&apos;t made or endorsed by Blizzard. Card data and card pictures from
        HearthstoneJSON.
      </footer>
    </div>
  );
}
