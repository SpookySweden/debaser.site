'use client';

import { useEffect, useRef, type Ref } from 'react';
import { DISC_ROOT } from '../../lib/disc/address';
import type { DiscPlace } from '../../lib/disc/places';
import { isAppleSound } from '../../lib/audio/apple-song';
import { SongName } from '../AppleSong';

/**
 * The head of an open place (docs/disc.md, "Inside a place"): the record's rim, seen from inside. The place's name lies on it (the
 * same word that stood over the record), then the words one can press, and under them the place's parts. Pulled down, or HOME
 * pressed, it brings the whole record. While a place is open nothing else of the record is on the screen.
 */
export default function DiscHead({
  ref,
  place,
  part,
  deeper,
  open,
  song,
  onPart,
  onBack,
  onHome,
}: {
  ref: Ref<HTMLElement>;
  place: DiscPlace;
  /** The part one is on, or -1 while that isn't known. */
  part: number;
  /** On a post, a letter, a book: the part's own name leads back to it. */
  deeper: boolean;
  open: boolean;
  song: { title: string; src: string; playing: boolean; toggle: () => void } | null;
  onPart: (event: React.MouseEvent, index: number) => void;
  onBack: (() => void) | null;
  onHome: () => void;
}) {
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    // The part one is on is in sight, with a piece of its neighbour.
    const on = row.current?.querySelector<HTMLElement>('[aria-current]');
    if (row.current !== null && on !== null && on !== undefined) row.current.scrollLeft = on.offsetLeft - (row.current.clientWidth - on.offsetWidth) / 2;
  }, [place, part]);

  return (
    <header ref={ref} className="disc-head" style={{ '--disc-dye': `var(${place.dark.name})`, '--disc-on-dye': `var(--dye-${place.dark.ink})` } as React.CSSProperties} inert={!open} data-disc-pull>
      <div className="disc-head-line">
        {song !== null ? (
          <button type="button" className="disc-word disc-word-song" onClick={song.toggle} aria-label={song.playing ? `Pause ${song.title}` : `Play ${song.title}`} data-disc-play data-explain="Pauses the song that is playing, or carries on playing it from where it stopped.">
            {song.playing ? 'PAUSE' : 'PLAY'}
          </button>
        ) : null}
        {onBack !== null ? (
          <button type="button" className="disc-word" onClick={onBack} data-disc-back data-explain="Goes back one step, to the page before.">
            BACK
          </button>
        ) : null}
        <button type="button" className="disc-word disc-word-home" onClick={onHome} aria-label="Home: back to the whole record" data-disc-home data-explain="Goes back to the whole record. Pulling this line down does the same.">
          HOME
        </button>
      </div>
      {place.parts.length > 1 ? (
        <nav ref={row} className="disc-parts" aria-label={`Parts of ${place.label}`} data-disc-parts>
          {place.parts.map((each, index) => (
            <a
              key={each.label}
              href={`${DISC_ROOT}${each.at}`}
              className="disc-part"
              draggable={false}
              data-disc-key
              data-deeper={deeper || undefined}
              aria-current={index === part ? 'page' : undefined}
              onClick={(event) => onPart(event, index)}
              data-explain={`Turns ${place.label} to ${each.label}.`}
            >
              {each.label}
            </a>
          ))}
        </nav>
      ) : null}
      {song !== null && isAppleSound(song.src) ? (
        // (A line of its own: beside the place's name there is no room for the song's.)
        <p className="disc-head-song">
          <SongName title={song.title} src={song.src} cut />
        </p>
      ) : null}
    </header>
  );
}
