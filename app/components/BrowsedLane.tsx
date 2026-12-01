'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { hiddenKeys, type LanePick } from '../lib/recommender/engine';
import { notForMe, readHistory, subscribeHistory } from '../lib/recommender/history';
import { browserHref } from '../lib/seeing/address';
import { askToSee } from '../lib/seeing/ask';
import { browsedCards, laneFrom, type BrowsedCard, type BrowsedRead } from '../lib/seeing/browsed';
import { readBrowsed } from '../lib/seeing/browsed-read';
import { openInside } from '../lib/seeing/doors';
import { answerWithin } from '../lib/seeing/room-key-limit';
import { keptPages, keptPagesOnServer, openKeptPagesOf, subscribeToKeptPages } from '../lib/seeing/pages-store';
import { sendFind, type SentWords } from '../lib/seeing/send-find';
import { subscribeToTrayPlace, trayPlace, trayPlaceOnServer } from '../lib/seeing/tray-place';
import { explain, NOTE } from '../lib/ui/explain';
import { useAuth } from './AuthProvider';
import { Lane, PickFoot, wordsIn } from './ForYouParts';
import { STATION_KEY, Thumb } from './TagStationParts';

/**
 * FROM YOUR BROWSING (SPEC-browser-hooked-in.md, stage 4), on MEDIA's front feed and in FOR YOU: what the signed-in person watched or
 * listened to in BROWSER, and the pages they kept, for them alone and only while their switch is on (HISTORY's "BROWSER's pages
 * feed your suggestions"). The title opens it in BROWSER, inside the site; the room key sends it as BROWSER's MEDIA tray does, to
 * the place the tray last went (+ QUEUE to begin with), and says what it did on itself. NOT FOR ME hides it, as on FOR YOU's cards.
 */
export default function BrowsedLane() {
  const { user } = useAuth();
  const me = user?.id ?? null;
  const router = useRouter();
  const kept = useSyncExternalStore(subscribeToKeptPages, keptPages, keptPagesOnServer);
  const place = useSyncExternalStore(subscribeToTrayPlace, trayPlace, trayPlaceOnServer) ?? 'queue';
  const [read, setRead] = useState<BrowsedRead | null>(null);
  /** Hidden at the press, before the history says so (or when it is paused and keeps nothing). */
  const [hiddenHere, setHiddenHere] = useState<ReadonlySet<string>>(new Set());
  const [said, setSaid] = useState<Record<string, SentWords | 'sending'>>({});

  useEffect(() => {
    if (me === null) return;
    void openKeptPagesOf(me);
    let live = true;
    const load = () =>
      void Promise.all([readBrowsed(me).catch(() => ({ on: false, rows: [] })), readHistory().then(hiddenKeys, () => null)]).then(([browsed, hidden]) => {
        if (live) setRead(laneFrom(browsed, hidden));
      });
    load();
    // The switch, NOT FOR ME and ERASE MY HISTORY all tell the history's listeners: the lane follows at once.
    const stop = subscribeHistory(load);
    return () => {
      live = false;
      stop();
    };
  }, [me]);

  const picks = useMemo((): LanePick<BrowsedCard>[] => {
    if (me === null || read === null || !read.on) return [];
    const hidden = new Set([...read.hidden, ...hiddenHere]);
    return browsedCards(read.rows, kept, me, hidden).map((card) => ({ key: card.key, item: card, why: card.why, fresh: false }));
  }, [me, read, kept, hiddenHere]);

  // Nothing at all until it is read: a lane that is off must not flash READING... first.
  if (me === null || read === null || picks.length === 0) return null;

  const send = (card: BrowsedCard) => {
    if (card.item === null || said[card.key] === 'sending') return;
    setSaid((now) => ({ ...now, [card.key]: 'sending' }));
    const item = card.item;
    // The same 15 s as BROWSER's keys: an answer that never comes frees the card and says so.
    void answerWithin(() => sendFind(item, place, me)).then((answer) => setSaid((now) => ({ ...now, [card.key]: answer })));
  };
  const open = (card: BrowsedCard) => {
    if (card.copy) {
      askToSee(card.open);
      router.push(browserHref(null));
    } else openInside(card.open, (href) => router.push(href));
  };

  return (
    <div className="mb-2" data-browsed-lane={picks.length}>
      <Lane
        id="from-your-browsing"
        title="FROM YOUR BROWSING"
        loading={false}
        picks={picks}
        render={(pick) => {
          const card = pick.item;
          const answer = said[card.key];
          const words = wordsIn(card.title);
          return (
            <li key={pick.key} className="rule-pixel flex items-start gap-2 py-2" data-browsed-card={card.kind}>
              <Thumb src={card.picture} kind={card.kind === 'music' ? 'audio' : card.kind === 'page' ? 'text' : 'video'} />
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => open(card)}
                  title={card.open}
                  aria-label={`Open ${card.title} in BROWSER`}
                  className={`${STATION_KEY} block w-full break-words text-left`}
                  {...explain(card.copy ? 'Opens your kept copy of this page in BROWSER.' : 'Opens this in BROWSER, inside the site.', 'Where you saw it before: nothing opens in a new tab.')}
                >
                  {card.title}
                </button>
                <div className="flex flex-wrap items-center gap-x-2">
                  <p className="break-words px-1 text-label text-ink">{`${card.site} · ${card.kind === 'page' ? 'PAGE' : card.kind === 'music' ? 'SONG' : 'VIDEO'}`}</p>
                  {card.item !== null ? (
                    <button
                      type="button"
                      onClick={() => send(card)}
                      disabled={answer === 'sending'}
                      aria-label={`${place === 'play' ? 'Play in your room' : 'Add to your queue'}: ${card.title}`}
                      className={STATION_KEY}
                      data-browsed-room={place}
                      {...explain(place === 'play' ? 'Plays this in your room now.' : 'Adds this to your queue.', "The same as BROWSER's MEDIA key: it goes where that last sent things.", NOTE.others)}
                    >
                      {place === 'play' ? '[ ▶ PLAY ]' : '[ + QUEUE ]'}
                    </button>
                  ) : null}
                </div>
                {answer !== undefined && answer !== 'sending' ? (
                  <p role="status" className={answer.fault ? 'w-fit bg-bubble-pale px-1 text-label text-ink-bar' : 'px-1 text-label text-ink'} data-browsed-said={place}>
                    {answer.words}
                  </p>
                ) : null}
                {/* A site is not a channel: no maker, so no SHOW LESS FROM THIS CHANNEL (it would quieten all of YouTube). */}
                <PickFoot
                  why={pick.why}
                  item={{ kind: 'media', ref: card.ref, title: card.title, maker: '', words }}
                  onHide={() => {
                    setHiddenHere((now) => new Set([...now, card.key]));
                    void notForMe({ kind: 'media', ref: card.ref, title: card.title, maker: '', words });
                  }}
                />
              </div>
            </li>
          );
        }}
      />
    </div>
  );
}
