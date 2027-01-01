'use client';

import { useSearchParams } from 'next/navigation';
import { partOf } from './data';
import TryCrate from './TryCrate';
import TryHold from './TryHold';
import TryWall from './TryWall';
import './try.css';

export type Which = 'a' | 'b' | 'c';

/** The three sketches for MEDIA on the phone, each at its own address (`/m/disc/media?try=a|b|c`). Nobody is led here. */
export default function TryMedia({ which }: { which: Which }) {
  const part = partOf(useSearchParams());
  if (which === 'a') return <TryHold key={part} part={part} />;
  if (which === 'b') return <TryWall key={part} part={part} />;
  return <TryCrate key={part} part={part} />;
}
