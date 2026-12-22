'use client';

import { useState, useSyncExternalStore } from 'react';
import type { TrayItem } from '../../lib/seeing/media';
import { setTrayPlace, subscribeToTrayPlace, trayPlace, trayPlaceOnServer, type TrayPlace } from '../../lib/seeing/tray-place';
import { roomKeySite, roomKeysOff, roomKeysOffOnServer, roomKeysOn, setRoomKeys, subscribeToRoomKeys } from '../../lib/seeing/room-keys';
import { sendFind } from '../../lib/seeing/send-find';
import { PLATE, TITLE_BAR_INACTIVE } from '../../lib/ui/controls';
import { explain, NOTE } from '../../lib/ui/explain';
import type { WebStreamItem } from '../../lib/web/dedupe';
import { DEFAULT_DENSITY } from '../../lib/web/media-density';
import { viewListClass } from '../../lib/web/media-view';
import { useAuth } from '../AuthProvider';
import { SendToBarKey, useBarDrag } from '../BarDrop';
import type { HostKey } from '../media-card/card-parts';
import { WebRow } from '../media-card/MediaCard';

/** Finds shown before MORE (the ADHD rules, SPEC-browser-hooked-in.md: small chunks, about six). */
const FIRST = 6;

/**
 * The media tray (SPEC-browser-hooked-in.md, stage 1): what the page plays, in the order the tray has always kept (the platforms' own
 * players first): six finds, then MORE, each MEDIA's own card and all one size (Luke, 2026-12-16: "Same card (Recommended)"). Its picture
 * is the platform's or the page's own, or the kind's mark where there is none. ▶ PLAY and + QUEUE stand on the picture; a press on the
 * picture or the title sends it where the last key pressed did: the place is remembered on this device and said at the top. Titles are
 * a page's words, drawn as words.
 */
export default function SeeingTray({ items, keysSite = null }: { items: readonly TrayItem[]; keysSite?: string | null }) {
  const remembered = useSyncExternalStore(subscribeToTrayPlace, trayPlace, trayPlaceOnServer);
  const keysOff = useSyncExternalStore(subscribeToRoomKeys, roomKeysOff, roomKeysOffOnServer);
  const keysOn = keysSite !== null && roomKeysOn(keysOff, keysSite);
  const place: TrayPlace = remembered ?? 'queue';
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, FIRST);
  const other: TrayPlace = place === 'queue' ? 'play' : 'queue';

  return (
    <section aria-label="Media" className="flex w-80 shrink-0 flex-col overflow-y-auto border-l-line border-ink bg-paper p-2 text-label text-ink" data-seeing-tray>
      <h2 className={TITLE_BAR_INACTIVE}>MEDIA ({items.length})</h2>
      {items.length === 0 ? (
        <p className="p-1">NOTHING FOUND ON THIS PAGE.</p>
      ) : (
        <>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1" data-tray-place={place}>
            <span>A PICTURE PRESS: {place === 'queue' ? '+ QUEUE' : '▶ PLAY'}</span>
            <button
              type="button"
              className={PLATE}
              onClick={() => setTrayPlace(other)}
              data-tray-place-switch
              {...explain(other === 'play' ? 'Makes a press on a picture play it in your room at once.' : 'Makes a press on a picture add it to the queue, after what is waiting.', 'Remembered on this device. Pressing ▶ PLAY or + QUEUE on any find changes it too.')}
            >
              {other === 'play' ? '▶ PLAY INSTEAD' : '+ QUEUE INSTEAD'}
            </button>
          </p>
          {keysSite !== null ? (
            // The + ROOM keys on the page's big players (stage 3) do what that line says; a site that should have none is switched here.
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1" data-tray-room-keys={keysOn ? 'on' : 'off'}>
              <span>{keysOn ? '+ ROOM KEYS ON THE PAGE\'S PLAYERS' : `NO + ROOM KEYS ON ${roomKeySite(keysSite).toUpperCase()}`}</span>
              <button
                type="button"
                className={PLATE}
                onClick={() => setRoomKeys(keysSite, !keysOn)}
                data-tray-room-keys-switch
                {...explain(keysOn ? 'Takes the + ROOM keys off the players on this site\'s pages.' : 'Puts the + ROOM keys back on the players on this site\'s pages.', 'For a site where a key would be in the way. Remembered on this device, for this site only.')}
              >
                {keysOn ? 'NONE ON THIS SITE' : 'PUT THEM BACK'}
              </button>
            </p>
          ) : null}
          <div className="mt-1" data-media-density={DEFAULT_DENSITY}>
            <ul className={viewListClass('grid')}>
              {shown.map((item, at) => (
                <TrayCard key={item.key} item={item} at={at} place={place} />
              ))}
            </ul>
          </div>
          {items.length > FIRST ? (
            <button
              type="button"
              className={`${PLATE} mt-1 w-fit`}
              onClick={() => setAll(!all)}
              data-tray-more
              {...explain(all ? 'Shows only the first finds again.' : 'Shows every other find on this page, below these.', 'The first few are the most likely to be what you came for.')}
            >
              {all ? 'FEWER' : `MORE (${items.length - FIRST})`}
            </button>
          ) : null}
        </>
      )}
    </section>
  );
}

/**
 * A find as the card's item: its title, its kind and its length, and nothing else. No address, no platform's id and a platform nothing
 * is ever looked up for, so the card asks nobody about it: what a page holds stays between the page and its reader.
 */
const cardItem = (item: TrayItem, at: number): WebStreamItem => ({
  id: String(at),
  platform: 'vimeo',
  externalId: '',
  kind: item.kind === 'SOUND' ? 'audio' : 'video',
  url: '',
  canonicalUrl: '',
  title: item.title,
  durationSeconds: item.seconds ?? undefined,
  publishedAt: '',
  fetchedAt: '',
  alsoOn: [],
});

function TrayCard({ item, at, place }: { item: TrayItem; at: number; place: TrayPlace }) {
  const { user } = useAuth();
  const [said, setSaid] = useState<{ words: string; fault: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  /** Where the last press sent it: said on the answer, so what the press did can be read back. */
  const [went, setWent] = useState<TrayPlace | null>(null);

  // The same send as the + ROOM key inside a page (send-find.ts): a file proved first, then the room or the queue.
  const go = (to: TrayPlace, remember: boolean) => {
    if (item.rung === 5 || busy) return;
    if (remember) setTrayPlace(to);
    setWent(to);
    setBusy(true);
    setSaid(null);
    void sendFind(item, to, user?.id ?? null).then((answer) => {
      setSaid(answer);
      setBusy(false);
    });
  };

  // Dragged to the stream bar (or its TO BAR key), it goes as its own keys send it. The music bar plays the site's songs and the Archive's
  // files by their own ids, which a page's find has not: that bar says it can't, as for any video.
  const bar = useBarDrag({ title: item.title, music: null, stream: item.rung === 5 ? null : { queue: () => go('queue', false), playNow: () => go('play', false) } });

  const sent = item.rung !== 5;
  const play: HostKey = {
    words: '▶ PLAY',
    label: `Play in room: ${item.title}`,
    disabled: busy,
    busy: busy && went === 'play',
    explain: { what: 'Plays this in your room now, in the room\'s own player: the video or sound this page holds, without the page round it.', why: 'To watch or hear it with whoever is in the room, or by yourself with the room\'s controls. A press on a picture does this from now on.', note: NOTE.others },
    press: () => go('play', true),
    data: { 'data-tray-key': 'play' },
  };
  const queue: HostKey = {
    words: '+ QUEUE',
    label: `Queue: ${item.title}`,
    disabled: busy,
    busy: busy && went === 'queue',
    explain: { what: 'Adds this to the queue: the room\'s, when you are in a live room, or else your own.', why: 'It plays after everything already waiting, so what is playing now is not cut off. A press on a picture does this from now on.', note: 'IN A LIVE ROOM, OTHERS THERE SEE IT.' },
    press: () => go('queue', true),
    data: { 'data-tray-key': 'queue' },
  };
  return (
    <WebRow
      item={cardItem(item, at)}
      extraHosts={{}}
      found={false}
      view="grid"
      host={{
        // What the line at the top says: the picture's press, and the title's for the keyboard.
        main: sent
          ? {
              words: place === 'play' ? '▶ PLAY' : '+ QUEUE',
              label: place === 'play' ? `Play "${item.title}" in your room` : `Add "${item.title}" to the queue`,
              explain: { what: 'Plays this in your room, or adds it to the queue: whichever the line above the finds says.', why: 'One press for the thing you came for; INSTEAD on that line changes which.' },
              press: () => go(place, false),
              busy: busy && went === place,
            }
          : null,
        first: sent ? play : undefined,
        second: sent ? queue : null,
        look: `${PLATE} min-h-tap`,
        menu: sent ? <SendToBarKey title={item.title} onSend={bar.send} className={`${PLATE} min-h-tap`} /> : null,
        said: !sent ? { words: item.reason, fault: false, standing: true, data: { 'data-tray-reason': '' } } : busy ? { words: 'SENDING...', fault: false } : said === null ? null : { ...said, data: { 'data-tray-said': went ?? '' } },
        own: { picture: item.picture, words: [item.site, item.kind] },
        place: 'find',
        bar,
        data: { card: { 'data-tray-row': at === 0 ? 'top' : 'more', 'data-tray-picture': item.picture === null ? 'none' : 'shown' }, press: { 'data-tray-picture-press': 'true' } },
      }}
    />
  );
}
