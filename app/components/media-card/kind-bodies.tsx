'use client';

import { editionCount } from '../../lib/books/editions';
import type { ReactNode } from 'react';
import { type CardKind } from './card-parts';
import { CardFacts, CardKeys, CardMore, CardRich, CardThumb, CardTitle, type RowModel } from './card-sections';

/**
 * One body per kind of card (MEDIA redesign phase 1): what stands in the shared frame (MediaCardFrame) for a preview, a recording,
 * a publication, a document or a picture. Each is the same keys and folds as ever; what differs is the picture's proportions
 * (thumbBox), which facts follow KIND, and whether the opening words show. Only fields a WebItem really carries: no made-up metadata.
 */
type BodyProps = { m: RowModel; onCreator: (name: string) => void };

/** Where it is from, in the card's own words: a reading row's outlet, else the platform. SOURCE is always on a card. */
function sourceWord(m: RowModel): string {
  return m.reading ? (m.item.outlet ?? m.source) : m.source;
}

/** The picture, then the words in order: title, creator, facts, keys, the arrow's area. */
function shell({ m, onCreator, kind, extras, snippet = false }: BodyProps & { kind: CardKind; extras: readonly string[]; snippet?: boolean }): { picture: ReactNode; body: ReactNode } {
  return {
    picture: <CardThumb m={m} kind={kind} />,
    body: (
      <>
        <CardTitle m={m} onCreator={onCreator} snippet={snippet} />
        <div className={m.full && m.view !== 'grid' ? 'mt-1 flex flex-wrap items-center gap-x-3 gap-y-1' : 'contents'}>
          <CardFacts m={m} extras={extras} />
          {m.rich ? <CardRich description={m.item.description} tags={m.item.tags} /> : null}
          <CardKeys m={m} />
        </div>
        <CardMore m={m} />
      </>
    ),
  };
}

/** A preview: 16:9 picture, a length badge on it, VIDEO · SOURCE · DATE. */
export function videoBody(props: BodyProps) {
  return shell({ ...props, kind: 'video', extras: [sourceWord(props.m)] });
}

/** A recording: square art, a length badge, the play key first among the keys, AUDIO · SOURCE · DATE. */
export function audioBody(props: BodyProps) {
  return shell({ ...props, kind: 'audio', extras: [sourceWord(props.m)] });
}

/** A publication: a cover's proportions, the author as the creator line, the edition line when Open Library counts them. */
export function bookBody(props: BodyProps) {
  const editions = props.m.item.book !== undefined && props.m.item.book.editions > 0 ? [editionCount(props.m.item.book.editions)] : [];
  return shell({ ...props, kind: 'book', extras: [...editions, sourceWord(props.m)] });
}

/** A document: the outlet and date in the facts and the opening words under the title. */
export function articleBody(props: BodyProps) {
  return shell({ ...props, kind: 'article', extras: [sourceWord(props.m)], snippet: true });
}

/** A picture: its own 4:3 box with the whole picture shown, never cropped. */
export function imageBody(props: BodyProps) {
  return shell({ ...props, kind: 'image', extras: [sourceWord(props.m)] });
}

export const BODIES: Record<CardKind, (props: BodyProps) => { picture: ReactNode; body: ReactNode }> = {
  video: videoBody,
  audio: audioBody,
  book: bookBody,
  article: articleBody,
  image: imageBody,
};
