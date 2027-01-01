'use client';

import { useEffect, useRef, useState, type DragEvent, type RefObject } from 'react';
import { decodeSubtitles, filmOfAddress, hear, isSubtitleName, keep, keptFor, OFFSET_STEP, OWN_SUBTITLES_MAX_BYTES, parseCues, placeNow, wordsAt, type Heard, type KeptSubtitles } from '../lib/watch/own-subtitles';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { embedTimeSource, listenForTime } from '../lib/web/embed-time';

/**
 * Under a KINO player: a viewer's own subtitle file, chosen or dropped on the picture, its words drawn over the player by the
 * player's clock, with keys for earlier and later. One viewer's, kept in this browser (lib/watch/own-subtitles.ts). Nothing
 * is drawn over the picture until a file is there. Keyed by the address: another episode is another file.
 */

const store = () => window.localStorage;

export default function OwnSubtitles({ frame, url, shaped }: { frame: RefObject<HTMLIFrameElement | null>; url: string; shaped: boolean }) {
  const source = embedTimeSource(url);
  const film = filmOfAddress(url);
  const [kept, setKept] = useState<KeptSubtitles | null>(() => (film === null || typeof window === 'undefined' ? null : keptFor(store, film)));
  const [words, setWords] = useState('');
  const [trouble, setTrouble] = useState('');
  /** A file is being dragged over the page: how tall a cover the picture takes it with (the player would swallow the drop). */
  const [cover, setCover] = useState(0);
  const heard = useRef<Heard | null>(null);
  const pick = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const player = frame.current;
    if (player === null || source === null) return;
    return listenForTime(player, source, (said) => {
      if (said !== null) heard.current = hear(heard.current, said, performance.now());
    });
  }, [frame, source]);

  useEffect(() => {
    if (kept === null) return;
    const timer = window.setInterval(() => {
      const last = heard.current;
      setWords(last === null ? '' : wordsAt(kept.cues, placeNow(last, performance.now()) - kept.offset));
    }, 100);
    return () => window.clearInterval(timer);
  }, [kept]);

  useEffect(() => {
    if (source === null) return;
    let gone: number | undefined;
    const over = (event: globalThis.DragEvent) => {
      if (!event.dataTransfer?.types.includes('Files')) return;
      setCover(frame.current?.clientHeight ?? 0);
      window.clearTimeout(gone);
      gone = window.setTimeout(() => setCover(0), 300);
    };
    window.addEventListener('dragover', over);
    return () => {
      window.removeEventListener('dragover', over);
      window.clearTimeout(gone);
    };
  }, [frame, source]);

  if (film === null) return null;
  if (source === null) {
    return shaped ? null : <p className="shrink-0 bg-paper px-2 py-1 text-label">NO SUBTITLE FILE ON THIS SOURCE: ITS PLAYER DOESN&apos;T SAY WHAT TIME IT IS AT.</p>;
  }

  async function take(file: File | undefined) {
    if (file === undefined || film === null) return;
    if (!isSubtitleName(file.name) || file.size > OWN_SUBTITLES_MAX_BYTES) return setTrouble('THAT IS NOT AN .SRT OR .VTT FILE');
    const cues = parseCues(decodeSubtitles(new Uint8Array(await file.arrayBuffer())));
    if (cues.length === 0) return setTrouble('NO SUBTITLES FOUND IN THAT FILE');
    setTrouble('');
    const next = { id: film, name: file.name, offset: 0, cues };
    keep(store, film, next);
    setKept(next);
  }

  function drop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    setCover(0);
    void take(event.dataTransfer.files[0]);
  }

  function shift(by: number) {
    if (kept === null || film === null) return;
    const next = { ...kept, offset: Math.round((kept.offset + by) * 10) / 10 };
    keep(store, film, next);
    setKept(next);
  }

  function off() {
    if (film !== null) keep(store, film, null);
    setKept(null);
    setWords('');
  }

  return (
    <div className="relative shrink-0" data-own-subtitles={kept === null ? 'none' : 'on'}>
      {kept !== null && words !== '' ? (
        <p aria-live="off" className="pointer-events-none absolute inset-x-2 bottom-full mb-12 flex justify-center text-center" data-own-words>
          <span className="own-words whitespace-pre-line px-2 font-bold">{words}</span>
        </p>
      ) : null}
      {cover > 0 ? (
        <div className="absolute inset-x-0 bottom-full flex items-center justify-center border-thick border-dashed border-ink-plate bg-paper/90 font-bold" style={{ height: cover }} onDragOver={(event) => event.preventDefault()} onDrop={drop} data-own-drop>
          DROP AN .SRT OR .VTT FILE HERE
        </div>
      ) : null}
      {/* Fullscreen, the keys are out of the way: the words stay. */}
      {shaped ? null : (
        <div className="flex flex-wrap items-center gap-1 bg-paper px-1 py-1 text-label">
          <input
            ref={pick}
            type="file"
            accept=".srt,.vtt"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              void take(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          <button type="button" className={PLATE} onClick={() => pick.current?.click()} {...explain('Puts your own .srt or .vtt subtitle file over this video. You can also drop the file on the picture.', "Only you see it; it stays in this browser. It can't show in the player's own fullscreen: use the room's FULL.")}>
            [ SUBTITLE FILE ]
          </button>
          {kept === null ? null : (
            <>
              <button type="button" className={PLATE} onClick={() => shift(-OFFSET_STEP)} aria-label="Subtitles half a second earlier" {...explain('Shows your subtitle file half a second earlier.', 'For a file that runs behind what is said.')}>
                [ EARLIER ]
              </button>
              <span className="tabular-nums" data-own-offset>
                {kept.offset > 0 ? '+' : ''}
                {kept.offset.toFixed(1)}s
              </span>
              <button type="button" className={PLATE} onClick={() => shift(OFFSET_STEP)} aria-label="Subtitles half a second later" {...explain('Shows your subtitle file half a second later.', 'For a file that runs ahead of what is said.')}>
                [ LATER ]
              </button>
              <button type="button" className={PLATE} onClick={off} aria-label={`Take away the subtitle file ${kept.name}`} {...explain('Takes your subtitle file away from this video.', 'It is forgotten by this browser; choose it again to have it back.')}>
                [ OFF ]
              </button>
              <span className="min-w-0 truncate">{kept.name}</span>
            </>
          )}
          {trouble === '' ? null : (
            <span role="status" className="font-bold">
              {trouble}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
