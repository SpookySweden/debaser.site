'use client';

import { type LanePick } from '../lib/recommender/engine';
import { type BrowsedCard } from '../lib/seeing/browsed';
import { explain, NOTE } from '../lib/ui/explain';
import { Lane, PickFoot, wordsIn } from './ForYouParts';
import { STATION_KEY, Thumb } from './TagStationParts';
import { useBrowsed } from './use-browsed';

/**
 * FROM YOUR BROWSING (SPEC-browser-hooked-in.md, stage 4) as FOR YOU's row: what the signed-in person watched or listened to in
 * BROWSER, and the pages they kept, for them alone and only while their switch is on. The read and the keys are `useBrowsed`
 * (use-browsed.ts), shared with the cards among MEDIA's default feed (R1201-19, where the row above the feed used to be).
 */
export default function BrowsedLane() {
  const { me, cards, place, said, open, send, hide } = useBrowsed();
  const picks: LanePick<BrowsedCard>[] = (cards ?? []).map((card) => ({ key: card.key, item: card, why: card.why, fresh: false }));

  // Nothing at all until it is read: a lane that is off must not flash READING... first.
  if (me === null || cards === null || picks.length === 0) return null;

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
                <PickFoot why={pick.why} item={{ kind: 'media', ref: card.ref, title: card.title, maker: '', words }} onHide={() => hide(card)} />
              </div>
            </li>
          );
        }}
      />
    </div>
  );
}
