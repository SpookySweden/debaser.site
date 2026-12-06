'use client';

/**
 * CARDBOT (SPEC-cardbot.md, Luke 2026-12-06: "new tool called "cardbot""): one window, a row of game sections across the
 * top (HEARTHSTONE only for now; the row is there so a later game slots in, 7a), and inside HEARTHSTONE the four views
 * DECKS, LIVE, HISTORY and STATS. Push 1 built DECKS; push 2 LIVE's connection to the game's logs (the reader runs while
 * this window is open, whichever view is showing); HISTORY and STATS say in words when they come.
 */

import { useState } from 'react';
import { folderKey } from '../lib/cardbot/live/folder';
import { useLiveReader } from '../lib/cardbot/live/live';
import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain, explainFrom, type Explanation } from '../lib/ui/explain';
import { useAuth } from './AuthProvider';
import CardBotDecks from './CardBotDecks';
import CardBotLive from './CardBotLive';

type View = 'decks' | 'live' | 'history' | 'stats';
const VIEWS: { view: View; label: string }[] = [
  { view: 'decks', label: 'DECKS' },
  { view: 'live', label: 'LIVE' },
  { view: 'history', label: 'HISTORY' },
  { view: 'stats', label: 'STATS' },
];

/** What each view's key says it does (EXPLAIN). */
const VIEW_WORDS: Record<View, Explanation> = {
  decks: { what: 'Shows a Hearthstone deck from its deck code, and your saved decks.', why: 'Paste a code to see every card, name it, save it, copy it back, and pick the deck you play next. Left and right arrows move between the tabs.' },
  live: { what: 'Follows the match you are playing.', why: 'The cards left in your deck with the odds of drawing each, and every card your opponent plays or reveals. It reads the game\'s own log on this computer.' },
  history: { what: 'Will list the matches you have played.', why: 'Newest first: the deck, both classes, who went first, the result; one opens to its plays turn by turn.' },
  stats: { what: 'Will count your wins.', why: 'Each deck\'s win rate, against each class, going first against the coin, and the cards that win most.' },
};

/** Which push brings each view still to come (SPEC-cardbot.md, the build order). */
const COMING: Record<Exclude<View, 'decks' | 'live'>, string> = {
  history: 'HISTORY COMES WITH LIVE: EVERY FINISHED MATCH IS SAVED TO YOUR ACCOUNT, PRIVATE TO YOU.',
  stats: 'STATS COMES AFTER HISTORY, ONCE THERE ARE MATCHES TO COUNT. EVERY FIGURE SHOWS HOW MANY GAMES IT IS FROM.',
};

export default function CardBot() {
  const [view, setView] = useState<View>('decks');
  const { user, status } = useAuth();
  const live = useLiveReader(status === 'loading' ? null : folderKey(user?.id ?? null));

  return (
    <div className="flex flex-col gap-2 py-2" data-cardbot>
      <div role="tablist" aria-label="Card games" className="flex flex-wrap gap-2 px-2">
        <button type="button" role="tab" aria-selected className={`${PLATE_PRESSED} cursor-pointer`} {...explain('Shows the HEARTHSTONE section.', 'The only game so far; a later one gets its own key here.')}>
          [ HEARTHSTONE ]
        </button>
      </div>

      <div
        role="tablist"
        aria-label="Hearthstone views"
        className="flex flex-wrap gap-2 px-2"
        onKeyDown={(event) => {
          if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
          const at = VIEWS.findIndex((v) => v.view === view);
          const next = VIEWS[(at + (event.key === 'ArrowRight' ? 1 : VIEWS.length - 1)) % VIEWS.length].view;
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

      <div role="tabpanel" id={`cb-panel-${view}`} aria-labelledby={`cb-tab-${view}`} tabIndex={0} className="focus-visible:outline-2 focus-visible:outline-focus-ring">
        {view === 'decks' ? (
          <CardBotDecks />
        ) : view === 'live' ? (
          <CardBotLive live={live} />
        ) : (
          <p className="px-2 text-label text-ink" data-cardbot-coming={view}>
            {COMING[view]}
          </p>
        )}
      </div>

      <footer className="px-2 pt-2 text-label text-ink" data-cardbot-notice>
        ©2014 Blizzard Entertainment, Inc. All rights reserved. Heroes of Warcraft is a trademark, and Hearthstone is a registered trademark of Blizzard
        Entertainment, Inc. in the U.S. and/or other countries. CARDBOT isn&apos;t made or endorsed by Blizzard. Card data and card pictures from
        HearthstoneJSON.
      </footer>
    </div>
  );
}
