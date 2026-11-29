'use client';

import Link from 'next/link';
import { useState } from 'react';
import { removeThing } from '../lib/letters/store';
import { cardPicture, hrefOf, KIND_LABELS, verbOf, type LetterVerb } from '../lib/letters/things';
import type { LetterItem } from '../lib/letters/types';
import { PLATE, PLATE_MAIN } from '../lib/ui/controls';
import { useWebItem } from '../lib/web/use-web-item';
import ConfirmKey from './ConfirmKey';
import PopoutWindow from './PopoutWindow';
import { WebRow } from './WebStream';
import SeeKey from './SeeKey';
import { explain, NOTE } from '../lib/ui/explain';

const NO_HOSTS = {};
const NOTHING = () => undefined;

/**
 * One thing on a letter, opened from its card (SPEC-letters.md): its picture, title and what kind of thing it is, with the
 * key that fits it, WATCH, LISTEN or READ. A MEDIA row is shown as MEDIA shows it, with its own PLAY, so it plays where the
 * site's players play (the floating player or the music bar) and never inside this window. The owner can take it out.
 */
export default function LetterItemPopout({
  item,
  owner,
  onClose,
  onUse,
}: {
  item: Omit<LetterItem, 'x' | 'y' | 'turn' | 'addedAt'>;
  owner: boolean;
  onClose: () => void;
  /** WATCH, LISTEN, READ or OPEN pressed (a recommendation counts it: SPEC-recommendations.md). */
  onUse?: () => void;
}) {
  const webItem = useWebItem(item.kind === 'web' ? item.ref : null);
  const [fault, setFault] = useState<string | null>(null);
  const picture = cardPicture(item.picture);
  const verb: LetterVerb = item.kind === 'web' ? webVerb(webItem?.kind) : verbOf(item.kind);
  const href = hrefOf(item);
  const outside = item.kind === 'link';

  const remove = async () => {
    setFault(null);
    try {
      await removeThing(item.letterId, item.id);
      onClose();
    } catch (error) {
      setFault(error instanceof Error ? error.message : 'That could not be taken out.');
    }
  };

  return (
    <PopoutWindow
      title={KIND_LABELS[item.kind]}
      onClose={onClose}
      maxWidth="max-w-xl"
      centred
      actions={
        owner ? (
          <ConfirmKey
            label="[ TAKE OUT ]"
            question="[ TAKE IT OUT? ]"
            onConfirm={() => void remove()}
            what="Asks first, then takes this thing off the letter."
            askingWhat="Press again to take this thing off the letter."
            why="The thing itself stays where it lives; add it again any time. Leaving the key keeps it on the letter."
            className={PLATE}
          />
        ) : undefined
      }
    >
      {item.kind === 'web' && webItem ? (
        <ul
          onClickCapture={(event) => {
            const pressed = (event.target as HTMLElement).closest('button, a');
            if (pressed && /PLAY|OPEN/.test(pressed.textContent ?? '')) onUse?.();
          }}
        >
          <WebRow item={{ ...webItem, alsoOn: [] }} extraHosts={NO_HOSTS} found={false} onCreator={NOTHING} />
        </ul>
      ) : (
        <div className="flex gap-3 p-3 max-sm:flex-col">
          {picture ? (
            // eslint-disable-next-line @next/next/no-img-element -- hotlinked from where the thing lives, never copied
            <img src={picture} alt="" referrerPolicy="no-referrer" className="h-32 w-32 shrink-0 border border-ink object-cover" />
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="break-words text-key text-ink">{item.title || item.ref}</p>
            {outside ? <p className="mt-1 break-all text-label text-ink-quiet">{item.ref}</p> : null}
            {item.kind === 'song' ? <p className="mt-1 text-label text-ink-quiet">A BEAT BOX SONG PLAYS FOR THE PERSON WHO SAVED IT.</p> : null}
            {item.kind === 'web' && webItem === undefined ? <p className="mt-1 text-label text-ink-quiet">READING...</p> : null}
            {item.kind === 'web' && webItem === null ? <p className="mt-1 text-label text-ink-quiet">OPEN FINDS IT ON MEDIA.</p> : null}
            <p className="mt-3">
              {outside ? (
                <>
                <a href={href} target="_blank" rel="noopener noreferrer nofollow" onClick={() => onUse?.()} {...explain('Opens the pasted address on its own site.', 'This letter stays open here behind it.', NOTE.leaves)} className={PLATE_MAIN}>
                  {verb} ↗
                </a>
                <SeeKey href={href} />
                </>
              ) : (
                <Link
                  href={href}
                  onClick={() => {
                    onUse?.();
                    onClose();
                  }}
                  {...explain('Goes to the page on this site where this thing lives.', 'To watch, listen to or read it. This small window closes.')}
                  className={PLATE_MAIN}
                >
                  {verb}
                </Link>
              )}
            </p>
          </div>
        </div>
      )}
      {fault ? (
        <p role="status" className="bg-bubble-pale px-2 py-1 text-label text-ink-bar">
          {fault}
        </p>
      ) : null}
    </PopoutWindow>
  );
}

function webVerb(kind: string | undefined): LetterVerb {
  if (kind === 'video') return 'WATCH';
  if (kind === 'audio') return 'LISTEN';
  if (kind === 'text') return 'READ';
  return 'OPEN';
}
