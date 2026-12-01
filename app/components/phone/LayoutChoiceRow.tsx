'use client';

import { usePathname } from 'next/navigation';
import { switchHref, type LayoutChoice } from '../../lib/phone/layout-choice';
import { LAYOUT_KEPT, LAYOUT_OPTIONS, useLayoutChoice } from '../../lib/phone/layout-options';
import { PHONE_ROOT } from '../../lib/phone/paths';
import { PLATE, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

/**
 * LAYOUT in the desktop's PREFERENCES (R1201-18 commit 3; Luke, 2026-12-01: "make it an option in preferances too tho"),
 * directly under BACKGROUND: one line, `LAYOUT [ AUTO ] [ PHONE ] [ DESKTOP ]` (the full names wrapped in the 384px
 * window; each key keeps its full name, AUTOMATIC, PHONE VIEW, DESKTOP VIEW, for a screen reader), the same three choices
 * as the phone's SETTINGS, with their sentences as each key's EXPLAIN words. At every width, not `hidden sm:block`: a phone
 * on the desktop view needs it most. The one that is on is filled (a shape, not only a colour) and `aria-current`; none
 * is marked while the page is made on the server, which cannot see this browser's cookie.
 *
 * Plain links through `/m/switch`, which saves the choice and sends the reader on: PHONE VIEW to the phone's HOME (the
 * desktop addresses other than `/`, `/account` and `/media` stay desktop pages), the other two back to this page.
 */
export default function LayoutChoiceRow() {
  const on = useLayoutChoice();
  const pathname = usePathname() ?? '/forum';
  const after = (choice: LayoutChoice): string => (choice === 'phone' ? PHONE_ROOT : pathname);

  return (
    <section className="mt-2" data-layout-section>
      <div className="flex flex-wrap items-center gap-1 px-2" role="group" aria-label="Layout">
        <span className="text-label">LAYOUT</span>
        {LAYOUT_OPTIONS.map((option) => {
          const pressed = on === option.choice;
          return (
            <a
              key={option.choice}
              href={switchHref(option.choice, after(option.choice))}
              className={pressed ? PLATE_PRESSED : PLATE}
              aria-current={pressed ? 'true' : undefined}
              aria-label={option.label}
              data-layout-choice={option.choice}
              {...explain(option.words, LAYOUT_KEPT)}
            >
              [ {option.short} ]
            </a>
          );
        })}
      </div>
    </section>
  );
}
