'use client';

import { type LanePick } from '../lib/recommender/engine';
import { type BrowsedCard } from '../lib/seeing/browsed';
import type { WebStreamItem } from '../lib/web/dedupe';
import { NOTE } from '../lib/ui/explain';
import { Lane, PickCard, wordsIn } from './ForYouParts';
import { useBrowsed } from './use-browsed';

/**
 * A browsed thing as the card's item: its title and what sort of thing it is, and nothing else. No address, no platform's id and a
 * platform nothing is ever looked up for, so the card asks nobody about it: what a person browsed stays in their browser.
 */
const cardItem = (card: BrowsedCard): WebStreamItem => ({ id: card.key, platform: 'vimeo', externalId: '', kind: card.kind === 'music' ? 'audio' : card.kind === 'page' ? 'text' : 'video', url: '', canonicalUrl: '', title: card.title, publishedAt: '', fetchedAt: '', alsoOn: [] });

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
        cards
        render={(pick) => {
          const card = pick.item;
          const answer = said[card.key];
          return (
            <PickCard
              key={pick.key}
              lane="from-your-browsing"
              item={cardItem(card)}
              extraHosts={{}}
              own={{ picture: card.picture, words: [card.site, card.kind === 'page' ? 'PAGE' : card.kind === 'music' ? 'SONG' : 'VIDEO'] }}
              main={{ words: 'OPEN IN BROWSER', label: `Open ${card.title} in BROWSER`, explain: { what: card.copy ? 'Opens your kept copy of this page in BROWSER.' : 'Opens this in BROWSER, inside the site.', why: 'Where you saw it before: nothing opens in a new tab.' }, press: () => open(card) }}
              second={
                card.item === null
                  ? null
                  : {
                      words: place === 'play' ? '▶ PLAY' : '+ QUEUE',
                      label: `${place === 'play' ? 'Play in your room' : 'Add to your queue'}: ${card.title}`,
                      explain: { what: place === 'play' ? 'Plays this in your room now.' : 'Adds this to your queue.', why: "The same as BROWSER's MEDIA key: it goes where that last sent things.", note: NOTE.others },
                      press: () => send(card),
                      disabled: answer === 'sending',
                      data: { 'data-browsed-room': place },
                    }
              }
              said={answer === undefined || answer === 'sending' ? null : { ...answer, data: { 'data-browsed-said': place } }}
              // Never dragged, as its row never was: the card's own drag would tell a bar it can't be played.
              bar={null}
              data={{ card: { 'data-browsed-card': card.kind } }}
              why={pick.why}
              // A site is not a channel: no maker, so no SHOW LESS FROM THIS CHANNEL (it would quieten all of YouTube).
              about={{ kind: 'media', ref: card.ref, title: card.title, maker: '', words: wordsIn(card.title) }}
              onHide={() => hide(card)}
            />
          );
        }}
      />
    </div>
  );
}
