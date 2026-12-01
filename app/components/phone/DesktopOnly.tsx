'use client';

import { usePathname } from 'next/navigation';
import { isPhonePath } from '../../lib/phone/paths';

/**
 * The desktop's furniture (the music bar, the docked windows, the floating player, the pop-ups) is drawn by the root layout
 * for every page. The phone screens under `/m` draw their own, so there this renders nothing (SPEC-android-app.md, seam
 * S1). Everywhere else it hands its children back untouched and adds no element of its own, so the desktop's markup is the
 * same as before it existed. The providers and keepers are never inside it: sound, themes and the account are shared.
 */
export default function DesktopOnly({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (isPhonePath(pathname)) return null;
  return <>{children}</>;
}
