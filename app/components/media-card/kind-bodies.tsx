'use client';

import type { ReactNode } from 'react';
import { kindWordFor } from '../../lib/web/card-words';
import { type CardKind } from './card-parts';
import { CardMore, CardNote, CardThumb, CardTitle, CardWords, type RowModel } from './card-sections';

/**
 * One body per kind of card (MEDIA redesign phase 1): what stands in the shared frame (MediaCardFrame) for a preview, a recording,
 * a publication, a document or a picture. Each is the same keys and folds as ever; what differs is the picture's proportions
 * (thumbBox), which facts follow KIND, and whether the opening words show. Only fields a WebItem really carries: no made-up metadata.
 */
type BodyProps = { m: RowModel; onCreator?: (name: string) => void };

/** Where a card's kind is said in words: only where the picture does not tell it (an article, a paper, a book). */
const kindWordOf = (kind: CardKind, m: RowModel): string | null => kindWordFor(kind, m.item);

/** The picture, then the title with its dots, the one words line, and what the dots open. */
function shell({ m, onCreator, kind, snippet = false }: BodyProps & { kind: CardKind; extras?: readonly string[]; snippet?: boolean }): { picture: ReactNode; body: ReactNode } {
  return {
    picture: <CardThumb m={m} kind={kind} />,
    body: (
      <>
        <CardTitle m={m} snippet={snippet} />
        <CardWords m={m} onCreator={onCreator} kindWord={kindWordOf(kind, m)} />
        <CardNote m={m} />
        <CardMore m={m} />
      </>
    ),
  };
}

/** A preview: 16:9 picture, a length badge on it, VIDEO · SOURCE · DATE. */
export function videoBody(props: BodyProps) {
  return shell({ ...props, kind: 'video' });
}

/** A recording: square art, a length badge, the play key first among the keys, AUDIO · SOURCE · DATE. */
export function audioBody(props: BodyProps) {
  return shell({ ...props, kind: 'audio' });
}

/** A publication: a cover's proportions, the author as the creator line, the edition line when Open Library counts them. */
export function bookBody(props: BodyProps) {
  return shell({ ...props, kind: 'book' });
}

/** A document: the outlet and date in the facts and the opening words under the title. */
export function articleBody(props: BodyProps) {
  return shell({ ...props, kind: 'article', snippet: true });
}

/** A picture: its own 4:3 box with the whole picture shown, never cropped. */
export function imageBody(props: BodyProps) {
  return shell({ ...props, kind: 'image' });
}

export const BODIES: Record<CardKind, (props: BodyProps) => { picture: ReactNode; body: ReactNode }> = {
  video: videoBody,
  audio: audioBody,
  book: bookBody,
  article: articleBody,
  image: imageBody,
};
