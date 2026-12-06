'use client';

import { useState } from 'react';
import { SHOWCASE_LABELS, SHOWCASE_MOST, type ShowcaseAnswer, type ShowcasePick } from '../lib/profile/showcase';
import { lookUpPicks, useShowcase } from '../lib/profile/use-showcase';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import ShowcasePickerWindow from './ShowcasePickerWindow';

/** What a slot says about its pick in the editor: its title, or GONE. */
function slotWords(answer: ShowcaseAnswer | undefined): string {
  if (answer === undefined) return 'READING...';
  if (answer.gone) return 'GONE: NO LONGER PUBLIC';
  if (answer.kind === 'book') return answer.id;
  return answer.title;
}

/**
 * The layout editor's SHOWCASE panel (SPEC-profile-pages.md, push 5b): four slots. An empty one says [ PICK ] and opens
 * the SHOWCASE PICKER; a filled one names its pick (GONE when it is no longer public) with [ REMOVE ]. A pick is looked
 * up the way a visitor's page looks it up before it goes into the slot: what a guest can't see can't be picked.
 * Nothing is saved until SAVE LAYOUT; nothing is sent to the picked thing's maker.
 */
export default function ShowcaseEditorPanel({ picks, onChange, onDone }: { picks: ShowcasePick[]; onChange: (picks: ShowcasePick[]) => void; onDone: () => void }) {
  const answers = useShowcase(picks);
  const [picking, setPicking] = useState(false);
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const pick = async (chosen: ShowcasePick) => {
    if (checking) return;
    setChecking(true);
    setProblem(null);
    try {
      const [answer] = await lookUpPicks([chosen]);
      if (answer === undefined || answer.gone) {
        setProblem('THAT ISN\'T PUBLIC, SO IT CAN\'T GO IN THE SHOWCASE.');
        return;
      }
      onChange([...picks, chosen]);
      setPicking(false);
    } catch (failure) {
      setProblem(failure instanceof Error ? failure.message : 'IT COULD NOT BE CHECKED: TRY AGAIN.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="frame absolute inset-x-0 top-full space-y-1 bg-sun-pale px-3 py-2 text-label text-ink" data-surface="window" data-showcase-editor>
      <p className="font-bold">SHOWCASE: UP TO {SHOWCASE_MOST} PUBLIC THINGS, ANYBODY&apos;S.</p>
      <ol className="space-y-1">
        {Array.from({ length: SHOWCASE_MOST }, (_, index) => {
          const held = picks[index];
          if (held === undefined) {
            return (
              <li key={`empty-${index}`} className="flex items-center gap-2" data-showcase-empty-slot>
                <span className="w-4 shrink-0">{index + 1}.</span>
                {index === picks.length ? (
                  <button type="button" className={PLATE} disabled={checking} onClick={() => setPicking(true)} data-showcase-pick-key {...explain('Opens the SHOWCASE PICKER: files, books, songs and posts anyone may see.', 'Nothing is saved until SAVE LAYOUT.')}>
                    {checking ? '[ CHECKING… ]' : '[ PICK ]'}
                  </button>
                ) : (
                  <span className="text-ink-quiet">EMPTY</span>
                )}
              </li>
            );
          }
          const answer = answers?.find((each) => each.kind === held.kind && each.id === held.id);
          return (
            <li key={`${held.kind}:${held.id}`} className="flex items-center gap-2" data-showcase-held={`${held.kind}:${held.id}`} data-showcase-held-gone={answer?.gone ? 'true' : undefined}>
              <span className="w-4 shrink-0">{index + 1}.</span>
              <span className="min-w-0 flex-1 truncate">
                <span className="font-bold">{SHOWCASE_LABELS[held.kind]}:</span> {slotWords(answer)}
              </span>
              <button
                type="button"
                className={PLATE}
                onClick={() => onChange(picks.filter((each) => !(each.kind === held.kind && each.id === held.id)))}
                data-showcase-remove
                {...explain('Takes this out of your SHOWCASE.', 'The thing itself stays where it lives. Nothing is saved until SAVE LAYOUT.')}
              >
                [ REMOVE ]
              </button>
            </li>
          );
        })}
      </ol>
      <p className="flex flex-wrap items-center justify-between gap-1">
        <span className="text-ink-quiet">A PICK POINTS AT THE THING: ITS MAKER GETS NO NOTICE. ONE THAT STOPS BEING PUBLIC IS HIDDEN FROM VISITORS.</span>
        <button type="button" className={PLATE} onClick={onDone} {...explain('Closes the slots; the SHOWCASE keeps its picks.', 'Nothing is saved until SAVE LAYOUT.')}>
          [ DONE ]
        </button>
      </p>
      {problem === null ? null : (
        <p role="alert" className="font-bold text-ink" data-showcase-problem>
          {problem}
        </p>
      )}
      {picking ? <ShowcasePickerWindow picked={picks} onPick={(chosen) => void pick(chosen)} onClose={() => setPicking(false)} /> : null}
    </div>
  );
}
