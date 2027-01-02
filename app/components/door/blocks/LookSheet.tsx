'use client';

import type { CSSProperties } from 'react';
import { setLookChoice, useLookChoice } from '../../../lib/profile/borrowed-look';
import { parseLook, sameLook } from '../../../lib/profile/look';
import type { ProfileLook } from '../../../lib/profile/types';
import { BACKDROPS } from '../../../lib/ui/backdrop-slot';
import { CONSTITUTIONS } from '../../../lib/ui/constitution-slot';
import { isPhonePath } from '../../../lib/phone/paths';
import { THEMES } from '../../../lib/ui/themes';
import { lookToStart, lookWith } from '../../ProfileLookTab';
import DoorSheet from '../DoorSheet';

/**
 * The look of one's own page: its colours, its material and what moves behind it, the same as the older page keeps. A touch wears it
 * at once, here and for everybody who has not chosen to see every page in their own.
 */
export default function LookSheet({ look, onLook, onClose }: { look: ProfileLook | null; onLook: (look: ProfileLook | null, words: string) => void; onClose: () => void }) {
  const choice = useLookChoice();
  const has = parseLook(look) !== null;
  const shown = lookToStart(look);
  const phone = isPhonePath(window.location.pathname);
  const change = (part: Parameters<typeof lookWith>[1]) => {
    const next = lookWith(shown, part);
    if (!has || !sameLook(next, look)) onLook({ ...next }, 'YOUR LOOK.');
  };
  return (
    <DoorSheet title="YOUR LOOK" onClose={onClose}>
      {has && choice === 'mine' ? (
        <p className="door-read">
          You have chosen to see every page in your own look, so you do not see this one.
          <button type="button" className="door-word" onClick={() => setLookChoice('theirs')} data-look-show data-explain="Shows every page in the look its owner gave it, yours too.">
            SHOW IT
          </button>
        </p>
      ) : null}
      <button type="button" className="door-blocks-key" aria-pressed={!has} onClick={() => (has ? onLook(null, 'NO LOOK OF ITS OWN.') : undefined)} data-look-none data-explain="Takes the look off your page: everybody sees it in their own.">
        NONE: EVERYBODY SEES THEIR OWN
      </button>
      <section className="door-blocks-looks">
        <h3>COLOURS</h3>
        <div role="group" aria-label="Colours">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              className="door-blocks-dye"
              // (Each in its own colours, from the site's own list of them.)
              style={{ '--its-paper': theme.tokens.paper, '--its-ink': theme.tokens.ink, '--its-desk': theme.tokens.desktop } as CSSProperties}
              aria-pressed={has && shown.theme === theme.id}
              onClick={() => change({ theme: theme.id })}
              data-look-theme={theme.id}
              data-explain="Gives your page these colours."
            >
              {theme.label}
            </button>
          ))}
        </div>
      </section>
      <section className="door-blocks-looks">
        <h3>BEHIND IT</h3>
        {phone ? <p>On a phone the page is still. This moves behind it on a computer.</p> : null}
        <div role="group" aria-label="What is behind your page">
          {BACKDROPS.map((each) => (
            <button key={each.id} type="button" className="door-blocks-key" aria-pressed={has && shown.backdrop === each.id} onClick={() => change({ backdrop: each.id })} data-look-backdrop={each.id} data-explain="Puts this behind your page.">
              {each.label}
            </button>
          ))}
        </div>
      </section>
      <section className="door-blocks-looks">
        <h3>MADE OF</h3>
        <div role="group" aria-label="What your page is made of">
          {CONSTITUTIONS.map((each) => (
            <button key={each.id} type="button" className="door-blocks-key" aria-pressed={has && shown.constitution === each.id} onClick={() => change({ constitution: each.id })} data-look-material={each.id} data-explain="Makes your page's blocks of this.">
              {each.label}
            </button>
          ))}
        </div>
      </section>
    </DoorSheet>
  );
}
