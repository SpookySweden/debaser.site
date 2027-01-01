'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import OutsideLink from '../../OutsideLink';
import { keepOpened } from './kept';
import type { Reading } from './readings';

/** A thing to read, whole, as one thing to touch: a book or an old paper opens here in the reader, a story where it was written. */
export default function Opens({ reading, label, children }: { reading: Reading; label?: string; children: ReactNode }) {
  const kept = () => keepOpened(reading);
  if (reading.inside)
    return (
      <Link href={reading.href} prefetch={false} className="way-opens" onClick={kept} aria-label={label} data-explain="Opens this here, in the reader.">
        {children}
      </Link>
    );
  return (
    <OutsideLink href={reading.href} className="way-opens" onClick={kept} aria-label={label} data-explain={`Opens this at ${reading.from ?? 'who wrote it'}, in a new tab. This list stays where it is.`}>
      {children}
    </OutsideLink>
  );
}
