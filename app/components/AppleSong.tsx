'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { appleSongPage } from '../lib/audio/apple-song';
import { explain } from '../lib/ui/explain';
import './apple-song.css';

const WORDS = 'AT APPLE MUSIC';
/** The last word of a name and the box are kept on one line, unless the word is longer than this. */
const LAST_WORD = 16;
const GAP = 6;

/** Where the words go beside the box: the first place inside the window where they lie over nothing one can press. */
function placeBeside(box: DOMRect, words: { width: number; height: number }): { left: number; top: number } {
  const middle = box.top + (box.height - words.height) / 2;
  const places = [
    { left: box.right + GAP, top: middle },
    { left: box.left, top: box.top - words.height - GAP },
    { left: box.right - words.width, top: box.top - words.height - GAP },
    { left: box.left, top: box.bottom + GAP },
    { left: box.right - words.width, top: box.bottom + GAP },
    { left: box.left - words.width - GAP, top: middle },
  ].filter((at) => at.left >= 0 && at.top >= 0 && at.left + words.width <= window.innerWidth && at.top + words.height <= window.innerHeight);
  const free = places.find((at) =>
    [0, 0.25, 0.5, 0.75, 1].every((along) =>
      [1, words.height / 2, words.height - 1].every((down) => {
        const key = document.elementFromPoint(at.left + along * (words.width - 1), at.top + down)?.closest('a, button, input, select, textarea');
        return key === null || key === undefined || key.hasAttribute('data-apple-song');
      }),
    ),
  );
  return free ?? places[0] ?? { left: 0, top: 0 };
}

/**
 * The way to a song's own page at Apple: a tiny box after the song's name (Luke, 2 January 2027: "tiny, at the end of the song name,
 * no text unless hovered on in a small transparent box"). Nothing for any other sound. Where its name is written, use `SongName`.
 */
export default function AppleBox({ src, title }: { src: string | null | undefined; title: string }) {
  const page = appleSongPage(src ?? null);
  const box = useRef<HTMLAnchorElement>(null);
  const words = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  useLayoutEffect(() => {
    const at = words.current;
    if (!shown || at === null || box.current === null) return;
    // (On the browser's own top layer, so that no edge of a bar or a window cuts it.)
    at.showPopover?.();
    const place = placeBeside(box.current.getBoundingClientRect(), at.getBoundingClientRect());
    at.style.left = `${place.left}px`;
    at.style.top = `${place.top}px`;
  }, [shown]);
  useEffect(() => {
    if (!shown) return;
    const away = () => setShown(false);
    window.addEventListener('scroll', away, true);
    window.addEventListener('resize', away);
    return () => {
      window.removeEventListener('scroll', away, true);
      window.removeEventListener('resize', away);
    };
  }, [shown]);
  if (page === null) return null;
  return (
    <>
      <a
        ref={box}
        className="apple-box"
        href={page}
        target="_blank"
        rel="noreferrer"
        aria-label={`${title} at Apple Music`}
        onPointerEnter={(event) => setShown(event.pointerType === 'mouse')}
        onPointerLeave={() => setShown(false)}
        onFocus={(event) => setShown(event.currentTarget.matches(':focus-visible'))}
        onBlur={() => setShown(false)}
        data-apple-song
        {...explain('Opens this song at Apple Music, in a new tab.')}
      >
        <span aria-hidden="true">↗</span>
      </a>
      {shown ? (
        <span ref={words} popover="manual" className="apple-words" aria-hidden="true" data-apple-words>
          {WORDS}
        </span>
      ) : null}
    </>
  );
}

/**
 * A song's name as it is written anywhere, with the box right after its last letter when it is heard from Apple; any other name is
 * left as it was. `cut`: on one line, cut short where there is no room, the box after the cut.
 */
export function SongName({ title, src, cut = false }: { title: string; src: string | null | undefined; cut?: boolean }) {
  if (appleSongPage(src ?? null) === null) return title;
  if (cut)
    return (
      <span className="apple-name">
        <span className="apple-name-words">{title}</span>
        <AppleBox src={src} title={title} />
      </span>
    );
  const end = title.trimEnd().lastIndexOf(' ') + 1;
  const last = title.length - end <= LAST_WORD ? end : title.length;
  return (
    <>
      {title.slice(0, last)}
      <span className="apple-last">
        {title.slice(last)}
        <AppleBox src={src} title={title} />
      </span>
    </>
  );
}
