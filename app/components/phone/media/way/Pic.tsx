'use client';

import { memo, useState } from 'react';
import { sized, type Watch } from './things';

/** A cover in a box that stands before it comes, so nothing moves when it does. Without one, its name in type; a book's or a paper's stands there until it comes. */
const Pic = memo(function Pic({ thing, width = 185, first = false }: { thing: Pick<Watch, 'pic' | 'title'> & { kind: string }; width?: 185 | 342; first?: boolean }) {
  const [broke, setBroke] = useState(false);
  return (
    <span className="way-pic" data-wide={thing.kind === 'video' || undefined} data-square={thing.kind === 'song' || thing.kind === 'radio' || thing.kind === 'aloud' || undefined}>
      {thing.pic === undefined || broke || thing.kind === 'book' || thing.kind === 'paper' ? <b aria-hidden="true">{thing.title}</b> : null}
      {thing.pic === undefined || broke ? null : (
        // A hotlinked cover, as MEDIA's cards load them.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={sized(thing.pic, width)} alt="" draggable={false} loading={first ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" onError={() => setBroke(true)} />
      )}
    </span>
  );
});
export default Pic;
