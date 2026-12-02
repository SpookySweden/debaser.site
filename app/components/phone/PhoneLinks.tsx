'use client';

import { useRouter } from 'next/navigation';
import { phoneHref } from '../../lib/phone/phone-href';
import { isHttpsAddress, isInShell, openOutside } from '../../lib/shell/bridge';

/**
 * Wraps a desktop inside the phone mounts as it is (a thread card, a comment list; SPEC-android-app.md step 8,
 * android-step8-plan.md "phone links") and sends its links to phone screens: a tap on `/forum#thread-x` opens
 * `/m/thread/x`, not the desktop board. Caught on the way down (capture), before the link's own handler, so the desktop
 * code is never edited; the link's own handler still runs and sees the tap already taken (`defaultPrevented`, which
 * Next's Link honours).
 *
 * Only a plain tap on a link to this site with a phone screen is taken (`phoneHref`). A link to another site, a new tab
 * (a modifier key, `target`), a download, or an address with no phone screen yet is left exactly as the desktop made it,
 * except inside DEBASER's Android app, where a new-tab link to another site opens in the phone's browser.
 */
export default function PhoneLinks({ children, className }: { children: React.ReactNode; className?: string }) {
  const router = useRouter();

  const onClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!(link instanceof HTMLAnchorElement) || !event.currentTarget.contains(link)) return;
    if (link.hasAttribute('download')) return;
    if (link.target !== '' && link.target !== '_self') {
      // Inside DEBASER's app, a new-tab link to another https site opens in the phone's browser (HOOKUP.md section 4,
      // line 5); a new tab if the app says no. On a browser the link is left exactly as it is.
      const href = link.href;
      if (!isInShell() || !isHttpsAddress(href) || new URL(href).origin === window.location.origin) return;
      event.preventDefault();
      void openOutside(href).then((opened) => {
        if (!opened) window.open(href, '_blank', 'noopener,noreferrer');
      });
      return;
    }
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
