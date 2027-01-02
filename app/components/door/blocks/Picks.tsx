'use client';

import { useState } from 'react';
import { SHOWCASE_LABELS, SHOWCASE_MOST, type ShowcasePick } from '../../../lib/profile/showcase';
import { lookUpPicks, useShowcase } from '../../../lib/profile/use-showcase';
import ShowcasePickerWindow from '../../ShowcasePickerWindow';

/** What one's SHOWCASE holds, changed where it stands. What a stranger could not see cannot be chosen: each is looked up as one first. */
export default function Picks({ picks, onChange }: { picks: ShowcasePick[]; onChange: (picks: ShowcasePick[]) => void }) {
  const answers = useShowcase(picks);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fault, setFault] = useState<string | null>(null);
  const take = async (pick: ShowcasePick) => {
    if (busy) return;
    setBusy(true);
    setFault(null);
    const answer = await lookUpPicks([pick]).then((all) => all[0], () => undefined);
    setBusy(false);
    setOpen(false);
    if (answer === undefined || answer.gone) setFault('Not everybody can see that, so it cannot stand here.');
    else onChange([...picks, pick]);
  };
  return (
    <div className="door-blocks-picks">
      <ol>
        {picks.map((pick) => {
          const answer = answers?.find((each) => each.kind === pick.kind && each.id === pick.id);
          const title = answer === undefined ? 'One moment.' : answer.gone ? 'Gone: nobody sees this one any more.' : 'title' in answer ? answer.title : pick.id;
          return (
            <li key={`${pick.kind}:${pick.id}`}>
              <span>
                <small>{SHOWCASE_LABELS[pick.kind]}</small>
                {title}
              </span>
              <button type="button" className="door-word" onClick={() => onChange(picks.filter((each) => each !== pick))} data-picks-off data-explain="Takes this out of the block. The thing itself stays where it is.">
                TAKE OUT
              </button>
            </li>
          );
        })}
      </ol>
      {fault === null ? null : <p role="alert">{fault}</p>}
      {picks.length >= SHOWCASE_MOST ? null : (
        <button type="button" className="door-blocks-key" aria-disabled={busy} onClick={() => setOpen(true)} data-picks-add data-explain="Opens a list of songs, books, files and posts that everybody may see.">
          {busy ? 'ONE MOMENT' : 'CHOOSE ONE'}
        </button>
      )}
      {open ? <ShowcasePickerWindow picked={picks} onPick={(pick) => void take(pick)} onClose={() => setOpen(false)} /> : null}
    </div>
  );
}
