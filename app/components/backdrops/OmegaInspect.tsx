'use client';

import { useSyncExternalStore } from 'react';
import { backdropCard, subscribeToBackdropCard } from '../../lib/backdrops/card';
import type { Card } from '../../lib/backdrops/cyclical/edit-model';
import { EDIT_CLOSE, EDIT_FOLLOW, EDIT_RESET, editAction } from '../../lib/backdrops/cyclical/edit-words';
import { fireBackdropAction } from '../../lib/backdrops/runtime';
import InspectCard from './InspectCard';

/** What CYCLICAL OMEGA's `Engine.card` sends (`edit-live.ts`'s `EditCard`). */
type Sent = { card: Card; follow: boolean };

const isSent = (value: unknown): value is Sent => typeof value === 'object' && value !== null && 'card' in value && 'follow' in value;

/**
 * CYCLICAL OMEGA's EDIT card on the screen (SPEC-starfield-3 push 5, Luke's D6): the body pressed inside a galaxy, every row
 * set live. It sits at the right edge, over the sky and under the menus (`z-sky-label`, as the corner label), absolutely
 * placed so it moves nothing; its height stops short of SANDBOX's strip (globals.css), its rows scrolling in it. Every key goes back to the sky as a one-press action word (`edit-words.ts`); the numbers it
 * shows are the sky's own, sent after the steps that changed them.
 */
export default function OmegaInspect() {
  const sent = useSyncExternalStore(subscribeToBackdropCard, backdropCard, () => null);
  if (!isSent(sent)) return null;
  const { card, follow } = sent;
  return (
    <div className="omega-inspect fixed right-2 top-12 z-sky-label overflow-y-auto max-sm:hidden" data-sandbox-keep="" data-omega-inspect="">
      <InspectCard
        card={card}
        onEdit={(key, value) => fireBackdropAction('cyclical', editAction(card.id, key, value))}
        onReset={() => fireBackdropAction('cyclical', EDIT_RESET)}
        onFollow={follow ? () => fireBackdropAction('cyclical', EDIT_FOLLOW) : undefined}
        onClose={() => fireBackdropAction('cyclical', EDIT_CLOSE)}
      />
    </div>
  );
}
