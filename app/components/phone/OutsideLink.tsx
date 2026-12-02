'use client';

import { isInShell, openOutside } from '../../lib/shell/bridge';

type Props = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'target' | 'rel'> & { href: string };

/**
 * A link to another website from the phone layout (docs/android/HOOKUP.md section 4, phone half, line 5). On a browser it
 * is exactly the plain new-tab link it replaces. Inside DEBASER's Android app the press asks the app to open the phone's
 * own browser; if the app says no, the address opens in a new tab as before.
 */
export default function OutsideLink({ href, onClick, children, ...rest }: Props) {
  return (
    <a
      {...rest}
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || !isInShell()) return;
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        void openOutside(href).then((opened) => {
          if (!opened) window.open(href, '_blank', 'noopener,noreferrer');
        });
      }}
    >
      {children}
    </a>
  );
}
