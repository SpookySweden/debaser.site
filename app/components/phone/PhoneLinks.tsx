'use client';

import { useRouter } from 'next/navigation';
import { phoneHref } from '../../lib/phone/phone-href';

/**
 * Wraps a desktop inside the phone mounts as it is (a thread card, a comment list; SPEC-android-app.md step 8,
 * android-step8-plan.md "phone links") and sends its links to phone screens: a tap on `/forum#thread-x` opens
 * `/m/thread/x`, not the desktop board. Caught on the way down (capture), before the link's own handler, so the desktop
 * code is never edited; the link's own handler still runs and sees the tap already taken (`defaultPrevented`, which
 * Next's Link honours).
 *
 * Only a plain tap on a link to this site with a phone screen is taken (`phoneHref`). A link to another site, a new tab
 * (a modifier key, `target`), a download, or an address with no phone screen yet is left exactly as the desktop made it.
 */
export default function PhoneLinks({ children, className }: { children: React.ReactNode; className?: string }) {
  const router = useRouter();

  const onClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!(link instanceof HTMLAnchorElement) || !event.currentTarget.contains(link)) return;
    if ((link.target !== '' && link.target !== '_self') || link.hasAttribute('download')) return;
    const to = phoneHref(link.getAttribute('href') ?? '', window.location.href);
    if (to === null) return;
    event.preventDefault();
    router.push(to);
  };

  return (
    <div className={className} onClickCapture={onClickCapture} data-phone-links>
      {children}
    </div>
  );
}
