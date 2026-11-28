'use client';

import { explain, NOTE } from '../../lib/ui/explain';
import { PLATE, PLATE_MAIN } from '../../lib/ui/controls';
import type { WayWhy } from '../../lib/seeing/way';

type Props = {
  address: string;
  site: string;
  /** Why the page is a tab (way.ts): picked by hand, no extension to show it here, the house shut to this account, a sign-in page. */
  why: WayWhy;
  /** The reason a sign-in or known page belongs in a tab (known-tab.ts), said as it is. */
  line: string | null;
  /** Whether the DEBASER extension in this browser opens the tab (it is the one that knows the page); otherwise a plain link does. */
  extension: boolean;
  onTab: () => void;
  onGet: () => void;
  /** FROM THE HOUSE for this page, where the house can show it; null where it can't (shut to this account, a sign-in page). */
  onHouse: (() => void) | null;
};

const NO_EXTENSION = (site: string) => `YOUR OWN BROWSER CAN SHOW ${site} HERE ONCE THE DEBASER EXTENSION IS IN IT. UNTIL THEN IT OPENS IN AN ORDINARY TAB, SIGNED IN AS YOU.`;
const WHY: Partial<Record<WayWhy, (site: string) => string>> = {
  picked: (site) => `YOU PICKED PLAIN TAB FOR ${site}: IT OPENS IN AN ORDINARY TAB OF YOUR OWN BROWSER, SIGNED IN AS YOU. PICK ANOTHER WAY UNDER LENS ▾.`,
  'no-extension': NO_EXTENSION,
  'house-shut': (site) => `THE HOUSE'S EYE IS SHUT TO YOUR ACCOUNT, SO ${site} OPENS IN AN ORDINARY TAB OF YOUR OWN BROWSER, SIGNED IN AS YOU.`,
};

/**
 * PLAIN TAB (way.ts, SPEC-seeing-machine decision 79): one big key to an ordinary tab of the reader's own browser, and why, never a broken
 * page. Where the extension is in, a page that belongs in a tab says so inside OWN EYE (SeeingOwnFrame); this is the rest.
 */
export default function SeeingTabPanel({ address, site, why, line, extension, onTab, onGet, onHouse }: Props) {
  const said = line ?? (WHY[why] ?? NO_EXTENSION)(site);
  const words = `OPEN ${site} IN A TAB ↗`;
  const opens = `Opens ${site} in an ordinary tab of your own browser, beside this one.`;
  const stays = 'Signed in as you, exactly as in your browser. BROWSER stays here with your tabs as you left them.';
  return (
    <div className="seeing-acquiring flex min-w-0 flex-1 items-center justify-center p-4" data-seeing-way-tab={why}>
      <div className="frame max-w-prose min-w-0 bg-paper p-3 text-label text-ink">
        <p className="mt-1" data-seeing-way-tab-line>{said}</p>
        <p className="mt-2 flex flex-wrap gap-1">
          {extension ? (
            <button type="button" onClick={onTab} title="In an ordinary tab of your browser, where every site works as usual" className={PLATE_MAIN} data-seeing-way-tab-open {...explain(opens, stays, NOTE.leaves)}>
              {words}
            </button>
          ) : (
            <a href={address} target="_blank" rel="noopener noreferrer" title="In an ordinary tab of your browser, where every site works as usual" className={`${PLATE_MAIN} inline-flex items-center`} data-seeing-way-tab-open {...explain(opens, stays, NOTE.leaves)}>
              {words}
            </a>
          )}
          {extension ? null : (
            <button type="button" onClick={onGet} className={PLATE} data-seeing-way-tab-get {...explain('Opens the EXTENSION window, to get the DEBASER extension.', 'With it, your own browser shows pages here, signed in as you.')}>
              [ GET THE EXTENSION ]
            </button>
          )}
          {onHouse === null ? null : (
            <button type="button" onClick={onHouse} title="Looked at from the house: never signed in, rebuilt through the lenses" className={PLATE} data-seeing-way-tab-house {...explain('Shows this page here as the server sees it: from the house, never signed in, rebuilt through the lenses.', 'A site that stops the house too says so.', 'THE SITE NAME AND THE TIME ARE WRITTEN DOWN.')}>
              [ FROM THE HOUSE ]
            </button>
          )}
        </p>
      </div>
    </div>
  );
}
