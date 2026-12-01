'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  CONSTITUTIONS,
  constitutionFallback,
  constitutionState,
  subscribeToConstitution,
  subscribeToConstitutionFallback,
  wornConstitution,
  type ConstitutionId,
} from '../lib/ui/constitution-slot';
import { KEY_FOCUS } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';

/**
 * The style sheet's CONSTITUTIONS section (`/specimen`, SPEC-constitution.md step 4): the eight materials, one row each.
 *
 * A material's rules sit on `<html>` (`app/theme/constitution.css`), so the whole page wears one at a time: pressing a
 * row puts it on for this visit only, and both theme columns above (and everything else on the page) are then drawn in
 * it. Nothing is saved; leaving the page puts back the reader's own choice from PREFERENCES.
 */
export default function SpecimenConstitutions() {
  const saved = useSyncExternalStore(subscribeToConstitution, constitutionState, constitutionState).id;
  const [tried, setTried] = useState<ConstitutionId | null>(null);
  const worn = tried ?? saved;

  // The saved choice was written again (the account's settings arriving, PREFERENCES, undo): the shell has put it on
  // <html>, so the try-on ends and the filled row follows what the page wears (code review, step 4).
  useEffect(() => subscribeToConstitution(() => setTried(null)), []);

  // A contrast theme switched on or off: the shell puts the saved choice back, so the try-on is put on again (code review,
  // step 5).
  const fallback = useSyncExternalStore(subscribeToConstitutionFallback, constitutionFallback, () => null);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.constitution = wornConstitution(worn);
    return () => {
      root.dataset.constitution = wornConstitution(constitutionState().id);
    };
  }, [worn, fallback]);

  return (
    <div className="space-y-2">
      <p className="text-label text-ink-quiet">
        PRESS ONE TO WEAR IT ON THIS PAGE (NOT SAVED). THE THEME COLUMNS ABOVE ARE THEN DRAWN IN IT. YOURS IN PREFERENCES:{' '}
        {CONSTITUTIONS.find((constitution) => constitution.id === saved)?.label}
      </p>
      <ul className="grid gap-1 sm:grid-cols-2" aria-label="Try a constitution on this page">
        {CONSTITUTIONS.map((constitution) => (
          <li key={constitution.id}>
            <button
              type="button"
              onClick={() => setTried(constitution.id)}
              aria-pressed={constitution.id === worn}
              data-specimen-constitution={constitution.id}
              {...explain(
                `Wears ${constitution.label} on this page only, so the theme columns above are drawn in it.`,
                'To see a material against every theme before choosing it in PREFERENCES.',
                'Nothing is saved: leaving the page puts your own choice back.',
              )}
              className={`flex w-full min-w-0 cursor-pointer flex-col items-start gap-1 px-2 py-1 text-left text-label ${KEY_FOCUS} ${
                constitution.id === worn ? 'key key-fill [--key-fill:var(--color-ink)] text-paper' : 'key'
              }`}
            >
              <span>
                [ {constitution.label} ] :: {constitution.id}
              </span>
              <span className="whitespace-normal">{constitution.note}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
