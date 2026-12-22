'use client';

import { createContext, useContext } from 'react';
import { unknownFacts, type AttributeRow, type Attributes } from '../../lib/web/attribute-filters';

/** The LENGTH, DATE and LICENCE filters the list around a row is held to (WebStream.tsx hands them down). */
export const AskedAttributes = createContext<Attributes>({});

/** A row kept under a filter it cannot answer says so: `LENGTH UNKNOWN`. Nothing when it can, or when no filter asks. */
export function UnknownMark({ item }: { item: AttributeRow }) {
  const facts = unknownFacts(item, useContext(AskedAttributes));
  if (facts.length === 0) return null;
  return (
    <span className="shrink-0 whitespace-nowrap bg-acid px-1 text-label font-bold text-ink-plate" data-unknown-mark>
      {`${facts.join(', ')} UNKNOWN`}
    </span>
  );
}
