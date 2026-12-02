'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { browserHref } from '../../../lib/seeing/address';
import { askToSee } from '../../../lib/seeing/ask';
import type { BrowsedCard } from '../../../lib/seeing/browsed';
import { keptAddress, type SeenPage } from '../../../lib/seeing/pages';
import type { Browsed } from '../../use-browsed';

const KIND_WORDS: Readonly<Record<BrowsedCard['kind'], string>> = { video: 'VIDEO', music: 'SONG', page: 'PAGE' };

/** Where OPEN goes on the phone, in words: BROWSER is a desktop page (a DESKTOP tile on HOME), so it opens at the desktop's size. */
const OPEN_WHERE = 'BROWSER is a desktop page: it opens at the desktop size, and back returns here.';

/**
 * A card from BROWSER among the phone's MEDIA feed (R1201-19's fold, feed-fold.ts; the desktop's `FoldedCard` in
 * WebStream.tsx). FROM YOUR BROWSING: what you watched, heard or kept there, yours alone; KEPT IN BROWSER: a page someone
 * kept. Where it comes from is said in words on its facts line, not by colour. OPEN goes into BROWSER as the desktop's does
 * (the desktop page, on the phone); PLAY or QUEUE sends it to your room as BROWSER's MEDIA key does; NOT FOR ME hides it.
 */
export default function PhoneFoldedCard(props: { lane: 'browsed'; card: BrowsedCard; keys: Browsed } | { lane: 'kept'; card: SeenPage }) {
  const router = useRouter();
  const [pictureFailed, setPictureFailed] = useState(false);
  const browsed = props.lane === 'browsed' ? props.card : null;
  const kept = props.lane === 'kept' ? props.card : null;
  const title = props.card.title;
  const picture = props.card.picture;
  const kindWord = browsed !== null ? KIND_WORDS[browsed.kind] : 'PAGE';
  const mark = browsed !== null ? 'FROM YOUR BROWSING' : 'KEPT IN BROWSER';
  const why = browsed !== null ? browsed.why : `KEPT BY ${(kept as SeenPage).ownerLabel.toUpperCase()}`;
  const open = () => {
    if (props.lane === 'browsed') props.keys.open(props.card);
    else {
      askToSee(props.card.hasCopy ? keptAddress(props.card.id) : props.card.address);
      router.push(browserHref(null));
    }
  };
  const hasCopy = browsed !== null ? browsed.copy : (kept as SeenPage).hasCopy;
  const room = props.lane === 'browsed' && props.card.item !== null ? { place: props.keys.place, said: props.keys.said[props.card.key], send: () => props.keys.send(props.card as BrowsedCard) } : null;
  const said = room?.said;
  return (
    <li className="phone-media-card" data-feed-lane={props.lane} data-browsed-card={browsed?.kind} data-kept-card={kept !== null ? '' : undefined}>
      <div className="phone-media-pic">
        {picture !== null && !pictureFailed ? (
          // A hotlinked picture, as the desktop card loads it (no referrer, lazy).
          // eslint-disable-next-line @next/next/no-img-element
          <img src={picture} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setPictureFailed(true)} className="phone-media-img" />
        ) : (
          <span className="phone-media-kind">{kindWord}</span>
        )}
      </div>
      <p className="phone-media-title">{title}</p>
      <p className="phone-media-facts">
        {kindWord} · {props.card.site} · <strong data-fold-mark>{mark}</strong>
      </p>
      <p className="phone-media-facts" data-fold-why>
        {why}
      </p>
      <div className="phone-media-keys">
        <button
          type="button"
          className="phone-key phone-key-main phone-media-play"
          onClick={open}
          aria-label={`Open "${title}" in BROWSER`}
          data-explain={hasCopy ? `Opens the kept copy of this page in BROWSER. ${OPEN_WHERE}` : `Opens this in BROWSER, inside the site. ${OPEN_WHERE}`}
        >
          OPEN
        </button>
        {room !== null ? (
          <button
            type="button"
            className="phone-key"
            onClick={room.send}
            disabled={said === 'sending'}
            aria-label={`${room.place === 'play' ? 'Play in your room' : 'Add to your queue'}: ${title}`}
            data-browsed-room={room.place}
            data-explain={`${room.place === 'play' ? 'Plays this in your room now.' : 'Adds this to your queue.'} The same as BROWSER's MEDIA key: it goes where that last sent things.`}
          >
            {room.place === 'play' ? 'PLAY' : 'QUEUE'}
          </button>
        ) : null}
        {props.lane === 'browsed' ? (
          <button
            type="button"
            className="phone-key"
            onClick={() => props.keys.hide(props.card)}
            aria-label={`Not for me: ${title}`}
            data-explain="Hides this here and on FOR YOU, and tells your suggestions you did not want it."
          >
            NOT FOR ME
          </button>
        ) : null}
      </div>
      {said !== undefined && said !== 'sending' ? (
        <p role="status" className="phone-media-facts" data-browsed-said={room?.place}>
          {said.words}
        </p>
      ) : null}
    </li>
  );
}
