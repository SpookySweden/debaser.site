'use client';

import { useCallback, useState } from 'react';
import { pictureLabel } from '../../lib/web/pictures/address';
import MediaKindMark, { MARKS, type MediaMarkKind, type MediaMarkSize } from '../MediaKindMark';

/** What the placeholder frame is saying: the source gave no picture, it is on its way, it broke, or it is too small to fill the box. */
export type MediaFrameState = 'missing' | 'loading' | 'failed' | 'small';

/** `auto`: a picture this far from 16:9 (square art, a tall cover) stands whole on a plain dark matte, never cropped and never blurred (Luke, 2026-12-17). */
const WIDE_ENOUGH = 0.12;

/** Narrower than this, a picture blown up to a card's width is only blocks: it stands at its own size on the frame's pattern. */
const SMALLEST_FILLED = 120;

/**
 * THE PLACEHOLDER FRAME (MEDIA redesign piece 1b; Luke, 2026-12-16: "the placeholder thumbnails also need work in line with this
 * overhaul"). One anatomy wherever a media picture is missing, late or broken: a tile pattern per kind (patterns only, nothing
 * drawn), the kind's mark, and a label under it that says the kind and the state. It fills the box its caller gives it and
 * never sets a size, so a card is the same height with a picture, without one, and while one is coming. The patterns, the
 * dress and the failed box's dashed line are `.media-frame` in app/globals.css.
 */
export function MediaFrame({ kind, size = 'row', state }: { kind: MediaMarkKind; size?: MediaMarkSize; state: MediaFrameState }) {
  const { name, word } = MARKS[kind];
  const signin = kind === 'signin';
  const says = state === 'failed' ? `${name}, the picture failed to load` : signin ? name : `${name}, no picture`;
  // The smallest boxes have room for the mark alone: the pattern, the dashed line and the words a screen reader hears say the rest.
  const labelled = size === 'row' || size === 'card';
  return (
    <span className="media-frame" data-media-frame={kind} data-media-state={state} aria-busy={state === 'loading' ? true : undefined}>
      {state === 'small' ? null : (
        <>
          <MediaKindMark kind={kind} size={size} says={state === 'loading' ? null : says} />
          {labelled ? (
            <span aria-hidden="true" className="media-frame-label text-label" data-media-frame-label>
              {state === 'loading' ? (
                <>
                  LOADING<span className="media-frame-dots">...</span>
                </>
              ) : state === 'failed' ? (
                <>
                  × FAILED<span className="media-frame-more"> TO LOAD</span>
                </>
              ) : (
                <>
                  {word}
                  <span className="media-frame-more">{signin ? ' TO WATCH' : ' · NO PICTURE'}</span>
                </>
              )}
            </span>
          ) : null}
        </>
      )}
    </span>
  );
}

type MediaThumbProps = {
  /** The picture's checked address, or nothing when the source gave none. */
  src: string | null | undefined;
  kind: MediaMarkKind;
  size?: MediaMarkSize;
  /** `contain` shows a picture whole (an image result in its own shape); `cover` fills the box. */
  fit?: 'cover' | 'contain' | 'auto';
  /** More `data-` names on the picture, for the checks that read them. */
  data?: Record<`data-${string}`, string>;
  /** Told when the picture breaks, so the card can look for another (use-card-picture.ts). */
  onFailed?: () => void;
};

/**
 * A media picture in its box, over the placeholder frame: the frame says LOADING until the picture arrives and covers it,
 * FAILED TO LOAD when it breaks, NO PICTURE when there never was one. The frame goes once the picture is there, so nothing
 * shows round a picture drawn whole or through a clear one.
 */
export default function MediaThumb(props: MediaThumbProps) {
  // Keyed by its address: another picture in the same box starts again at LOADING.
  return <Thumb key={props.src ?? ''} {...props} />;
}

function Thumb({ src, kind, size = 'row', fit = 'cover', data, onFailed }: MediaThumbProps) {
  const [arrived, setArrived] = useState<'waiting' | 'shown' | 'small' | 'failed'>('waiting');
  const [odd, setOdd] = useState(false);
  const settle = useCallback(
    (img: HTMLImageElement) => {
      setArrived(size === 'card' && img.naturalWidth > 0 && img.naturalWidth < SMALLEST_FILLED ? 'small' : 'shown');
      if (img.naturalWidth > 0 && img.naturalHeight > 0) setOdd(Math.abs(img.naturalWidth / img.naturalHeight / (16 / 9) - 1) > WIDE_ENOUGH);
    },
    [size],
  );
  // A picture the browser already had can be there (or broken) before React listens: ask it once, as it is mounted.
  const meet = useCallback(
    (img: HTMLImageElement | null) => {
      if (img === null || !img.complete || img.currentSrc === '') return;
      if (img.naturalWidth > 0) settle(img);
      else setArrived('failed');
    },
    [settle],
  );

  const state: MediaFrameState | null = !src ? 'missing' : arrived === 'failed' ? 'failed' : arrived === 'waiting' ? 'loading' : arrived === 'small' ? 'small' : null;
  const whole = fit === 'contain' || (fit === 'auto' && odd);
  // A show's or a site's picture, not this item's own, says so (Luke, 2026-12-17: "Yes, with a label"); a small box has no room for it.
  const label = size === 'card' && arrived === 'shown' ? pictureLabel(src) : null;
  return (
    <span className={`media-thumb ${whole && arrived === 'shown' ? 'bg-ink-plate' : ''}`} data-thumb-whole={whole && arrived === 'shown' ? '' : undefined}>
      {state === null ? null : <MediaFrame kind={kind} size={size} state={state} />}
      {src && arrived !== 'failed' ? (
        // A hotlinked third-party thumbnail: a plain <img> sends no referrer and costs no image optimisation, where
        // next/image would proxy (and count) every one. Hence the one lint exception.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={meet}
          src={src}
          alt=""
          width={96}
          height={72}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={(event) => settle(event.currentTarget)}
          onError={() => {
            setArrived('failed');
            onFailed?.();
          }}
          className={`relative block h-full w-full ${arrived === 'small' ? 'object-scale-down' : whole ? 'object-contain' : 'object-cover'}`}
          {...data}
        />
      ) : null}
      {label === null ? null : (
        <span className="pointer-events-none absolute bottom-0 left-0 max-w-full truncate bg-paper px-1 text-label font-bold text-ink" data-picture-label>
          {label}
        </span>
      )}
    </span>
  );
}
