'use client';

import { useState } from 'react';
import { KEY_FOCUS } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import MediaKindMark, { type MediaMarkKind } from './MediaKindMark';

/**
 * A card in the MEDIA window's grid look for something that is not a MEDIA result: a thing on your room's queue, a playlist,
 * a kept page, a play in your history (R1205-10 stages 2 and 4, SPEC-media-window.md). Its picture at 16:9, or its kind's mark
 * where it has none, then its title and a quiet line. One press does what that list's own place does (`onPress`).
 */
export default function MediaPictureCard({
  id,
  picture,
  mark,
  badge,
  title,
  quiet,
  onPress,
  what,
  why,
  pressed,
  disabled = false,
  data,
  titleData,
}: {
  id: string;
  picture: string | null;
  mark: MediaMarkKind;
  /** Words at the picture's foot, as a MEDIA card's length or ● LIVE (a live room, stage 5). */
  badge?: string;
  title: string;
  quiet?: string;
  onPress: () => void;
  what: string;
  why?: string;
  /** Set for a card that opens something under it (a playlist): whether it is open. */
  pressed?: boolean;
  disabled?: boolean;
  /** More `data-` names on the card and on its title, for the checks that read them. */
  data?: Record<`data-${string}`, string>;
  titleData?: Record<`data-${string}`, string>;
}) {
  const [failed, setFailed] = useState(false);
  const shown = failed ? null : picture;
  return (
    <li className="min-w-0" data-picture-card={id} {...data}>
      <button
        type="button"
        onClick={onPress}
        disabled={disabled}
        aria-pressed={pressed}
        className={`block w-full min-w-0 text-left disabled:cursor-default ${disabled ? '' : 'cursor-pointer'} ${KEY_FOCUS}`}
        data-picture-card-press
        {...explain(what, why)}
      >
        <span className={`relative block aspect-video w-full overflow-hidden border bg-paper ${pressed === true ? 'border-ink' : 'border-ink-plate'}`}>
          {shown !== null ? (
            // eslint-disable-next-line @next/next/no-img-element -- hotlinked from the platform's own picture host (or carried in the card), as MEDIA's rows are
            <img src={shown} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="block h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center">
              <MediaKindMark kind={mark} size="card" />
            </span>
          )}
          {badge !== undefined ? <span className="pointer-events-none absolute bottom-1 right-1 border border-ink-plate bg-paper px-0.5 text-label font-strong text-ink">{badge}</span> : null}
        </span>
        <span className="line-clamp-2 pt-1 text-title font-strong text-ink wrap-anywhere" data-picture-card-title {...titleData}>
          {title}
        </span>
        {quiet !== undefined && quiet.length > 0 ? <span className="block truncate text-label text-ink">{quiet}</span> : null}
      </button>
    </li>
  );
}
