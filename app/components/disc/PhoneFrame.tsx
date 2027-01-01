'use client';

import { usePathname } from 'next/navigation';
import { isDiscPath } from '../../lib/disc/address';
import PhoneShell from '../phone/PhoneShell';

/** The phone's frame round every `/m` screen, except on THE DISC, which is its own (docs/disc.md). */
export default function PhoneFrame({ children }: { children: React.ReactNode }) {
  return isDiscPath(usePathname()) ? children : <PhoneShell>{children}</PhoneShell>;
}
