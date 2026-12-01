'use client';

import { useState, useSyncExternalStore } from 'react';
import { lengthText, type TrayItem } from '../../lib/seeing/media';
import { setTrayPlace, subscribeToTrayPlace, trayPlace, trayPlaceOnServer, type TrayPlace } from '../../lib/seeing/tray-place';
import { roomKeySite, roomKeysOff, roomKeysOffOnServer, roomKeysOn, setRoomKeys, subscribeToRoomKeys } from '../../lib/seeing/room-keys';
import { sendFind } from '../../lib/seeing/send-find';
import { PLATE, TITLE_BAR_INACTIVE } from '../../lib/ui/controls';
import { explain, NOTE } from '../../lib/ui/explain';
import { useAuth } from '../AuthProvider';
import MediaKindMark from '../MediaKindMark';
import SplitKey from '../SplitKey';

/** Rows shown under the top find before MORE (the ADHD rules, SPEC-browser-hooked-in.md: small chunks, about six). */
const FIRST_ROWS = 6;

/**
 * The media tray (SPEC-browser-hooked-in.md, stage 1): what the page plays, in the order the tray has always kept (the platforms' own
 * players first). The top find is shown big; then six rows; then MORE. Each has its picture (the platform's or the page's own, or the
 * kind's mark where there is none), and a press on the picture sends it where the last key pressed did: the place is remembered on
 * this device and said at the top. Titles are a page's words, drawn as words.
 */
export default function SeeingTray({ items, keysSite = null }: { items: readonly TrayItem[]; keysSite?: string | null }) {
  const remembered = useSyncExternalStore(subscribeToTrayPlace, trayPlace, trayPlaceOnServer);
  const keysOff = useSyncExternalStore(subscribeToRoomKeys, roomKeysOff, roomKeysOffOnServer);
  const keysOn = keysSite !== null && roomKeysOn(keysOff, keysSite);
  const place: TrayPlace = remembered ?? 'queue';
  const [all, setAll] = useState(false);
  const [top, ...rest] = items;
  const shown = all ? rest : rest.slice(0, FIRST_ROWS);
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
          <ul>
            <TrayRow key={top.key} item={top} place={place} big />
            {shown.map((item) => (
              <TrayRow key={item.key} item={item} place={place} big={false} />
            ))}
          </ul>
          {rest.length > FIRST_ROWS ? (
            <button
              type="button"
              className={`${PLATE} mt-1 w-fit`}
              onClick={() => setAll(!all)}
              data-tray-more
              {...explain(all ? 'Shows only the first finds again.' : 'Shows every other find on this page, below these.', 'The first few are the most likely to be what you came for.')}
            >
              {all ? 'FEWER' : `MORE (${rest.length - FIRST_ROWS})`}
            </button>
          ) : null}
        </>
      )}
    </section>
  );
}

function TrayPicture({ item, big, press }: { item: TrayItem; big: boolean; press: (() => void) | null }) {
  const [failed, setFailed] = useState(false);
  const picture = failed ? null : item.picture;
  return (
    <span className={`relative block shrink-0 overflow-hidden border border-ink-plate bg-paper ${big ? 'aspect-video w-full' : 'h-12 w-16'}`} data-tray-picture={picture === null ? 'none' : 'shown'}>
      {picture !== null ? (
        // A picture the page or the platform holds, shown from where it lives: a plain <img>, no referrer (as MEDIA's rows).
        // eslint-disable-next-line @next/next/no-img-element
        <img src={picture} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="block h-full w-full object-cover" />
      ) : (
        <MediaKindMark kind={item.kind === 'SOUND' ? 'audio' : 'video'} size={big ? 'card' : 'small'} />
      )}
      {press !== null ? (
        // The pointer's way only: the keys beside it are the keyboard's and a screen reader's, so this is not a second stop for them.
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={press}
          className="absolute inset-0 cursor-pointer"
          data-tray-picture-press
          {...explain('Plays this in your room, or adds it to the queue: whichever the line above the finds says.', 'One press for the thing you came for; INSTEAD on that line changes which.')}
        />
      ) : null}
    </span>
  );
}

function TrayRow({ item, place, big }: { item: TrayItem; place: TrayPlace; big: boolean }) {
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

  const facts = `${item.site} · ${item.kind}${item.seconds !== null ? ` · ${lengthText(item.seconds)}` : ''}`;
  const keys =
    item.rung === 5 ? (
      <p>{item.reason}</p>
    ) : (
      <SplitKey
        label={item.title}
        first={{
          words: '▶ PLAY',
          label: `Play in room: ${item.title}`,
          disabled: busy,
          busy,
          explain: { what: 'Plays this in your room now, in the room\'s own player: the video or sound this page holds, without the page round it.', why: 'To watch or hear it with whoever is in the room, or by yourself with the room\'s controls. A press on a picture does this from now on.', note: NOTE.others },
          press: () => go('play', true),
        }}
        second={{
          words: '+ QUEUE',
          label: `Queue: ${item.title}`,
          disabled: busy,
          explain: { what: 'Adds this to the queue: the room\'s, when you are in a live room, or else your own.', why: 'It plays after everything already waiting, so what is playing now is not cut off. A press on a picture does this from now on.', note: 'IN A LIVE ROOM, OTHERS THERE SEE IT.' },
          press: () => go('queue', true),
        }}
      />
    );
  const answer =
    said !== null ? (
      <p role="status" className={said.fault ? 'mt-1 w-fit bg-bubble-pale px-1 text-ink-bar' : 'mt-1'} data-tray-said={went ?? ''}>
        {said.words}
      </p>
    ) : null;
  const press = item.rung === 5 ? null : () => go(place, false);

  return big ? (
    <li className="rule-pixel py-2" data-tray-row="top">
      <TrayPicture item={item} big press={press} />
      <p className="mt-1 break-words text-title">{item.title}</p>
      <p className="mb-1 text-ink-quiet">{facts}</p>
      {keys}
      {answer}
    </li>
  ) : (
    <li className="rule-pixel flex gap-2 py-2" data-tray-row="more">
      <TrayPicture item={item} big={false} press={press} />
      <div className="min-w-0 flex-1">
        <p className="break-words">{item.title}</p>
        <p className="mb-1 text-ink-quiet">{facts}</p>
        {keys}
        {answer}
      </div>
    </li>
  );
}
