'use client';

import { PLATE, PLATE_PRESSED, TITLE_BAR_INACTIVE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { THEMES, type ThemeId } from '../lib/ui/themes';
import { themeState } from '../lib/ui/theme-slot';
import { CONSTITUTIONS, constitutionState, type ConstitutionId } from '../lib/ui/constitution-slot';
import { BACKDROPS, savedBackdropState, type BackdropId } from '../lib/ui/backdrop-slot';
import { savedBackdropValues } from '../lib/backdrops/store';
import { parseLook, storedLook, type StoredProfileLook } from '../lib/profile/look';

/*
 * The customiser's LOOK tab (SPEC-profile-pages.md, part 2): the theme, material and background a profile wears for
 * visitors whose choice is THEIR LOOK, with the owner's own knobs for that background. Every key here fills a DRAFT
 * only: nothing changes on screen and nothing is saved until SAVE LOOK. (The PREFERENCES pickers write the viewer's own
 * setting the moment they are pressed, so they are not reused here.)
 */

type Props = {
  /** The profile's stored look, as read from the row. */
  stored: unknown;
  /** `null` while untouched. */
  draft: StoredProfileLook | null;
  onDraft: (next: StoredProfileLook | null) => void;
  /** Saves the look shown: the draft, or (untouched) what the tab started from. */
  onSave: (look: StoredProfileLook) => void;
  onClear: () => void;
  busy: boolean;
};

/** What the owner wears now: their own saved settings, never a look they are wearing from a profile. */
export function wearingNow(): StoredProfileLook {
  const backdrop = savedBackdropState().id;
  return storedLook(themeState().id, constitutionState().id, backdrop, savedBackdropValues(backdrop));
}

/** Where choosing a look starts: the one that is saved, or what the owner wears now. */
export function lookToStart(stored: unknown): StoredProfileLook {
  const saved = parseLook(stored);
  return saved === null
    ? wearingNow()
    : storedLook(saved.theme ?? themeState().id, saved.constitution ?? constitutionState().id, saved.backdrop ?? savedBackdropState().id, saved.values);
}

/** A look with one part of it changed. */
export function lookWith(shown: StoredProfileLook, part: Partial<Pick<StoredProfileLook, 'theme' | 'constitution' | 'backdrop'>>): StoredProfileLook {
  const backdrop = part.backdrop ?? shown.backdrop;
  // A new background brings the owner's own knobs for it; the same one keeps the knobs already in the draft.
  const values = part.backdrop !== undefined && part.backdrop !== shown.backdrop ? savedBackdropValues(backdrop) : (shown.values ?? savedBackdropValues(backdrop));
  return storedLook(part.theme ?? shown.theme, part.constitution ?? shown.constitution, backdrop, values);
}

export default function ProfileLookTab({ stored, draft, onDraft, onSave, onClear, busy }: Props) {
  const saved = parseLook(stored);
  const shown = draft ?? lookToStart(stored);
  const change = (part: Parameters<typeof lookWith>[1]) => onDraft(lookWith(shown, part));

  const row = <T extends string>(title: string, list: readonly { id: T; label: string; note: string }[], current: T, pick: (id: T) => void, mark: string) => (
    <section>
      <div className={TITLE_BAR_INACTIVE}>
        <span>{title}</span>
      </div>
      <p className="flex flex-wrap gap-1 p-2" role="group" aria-label={title}>
        {list.map((entry) => (
          <button
            key={entry.id}
            type="button"
            aria-pressed={entry.id === current}
            onClick={() => pick(entry.id)}
            className={entry.id === current ? PLATE_PRESSED : PLATE}
            {...{ [mark]: entry.id }}
            {...explain(`Gives your profile the ${entry.label} ${title.toLowerCase()} for visitors who see THEIR LOOK.`, entry.note)}
          >
            [ {entry.label} ]
          </button>
        ))}
      </p>
    </section>
  );

  return (
    <div className="flex flex-col gap-2" data-profile-look-tab>
      <p className="px-2 text-label text-ink">
        {saved === null
          ? 'YOUR PROFILE HAS NO LOOK OF ITS OWN YET: EVERY VISITOR SEES THEIR OWN. PICK ONE AND SAVE IT.'
          : 'VISITORS WHO CHOOSE THEIR LOOK SEE YOUR PROFILE IN THIS. YOUR OWN SETTINGS ARE NOT CHANGED.'}
      </p>
      {row<ThemeId>('THEME', THEMES, shown.theme, (theme) => change({ theme }), 'data-look-theme')}
      {row<ConstitutionId>('MATERIAL', CONSTITUTIONS, shown.constitution, (constitution) => change({ constitution }), 'data-look-material')}
      {row<BackdropId>('BACKGROUND', BACKDROPS, shown.backdrop, (backdrop) => change({ backdrop }), 'data-look-backdrop')}
      <p className="px-2 text-label text-ink">THE BACKGROUND KEEPS YOUR OWN SETTINGS FOR IT (ITS COG IN PREFERENCES).</p>
      <p className="flex flex-wrap gap-1 p-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => onSave(shown)}
          className={PLATE}
          data-look-save
          {...explain('Saves this as your profile\'s look.', 'Visitors who choose THEIR LOOK see your page in it.')}
        >
          [ SAVE LOOK ]
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onDraft(wearingNow())}
          className={PLATE}
          data-look-wearing
          {...explain('Fills the picks with the theme, material and background you wear now.', 'Nothing is saved until SAVE LOOK.')}
        >
          [ USE WHAT I&apos;M WEARING ]
        </button>
        {saved !== null ? (
          <button
            type="button"
            disabled={busy}
            onClick={onClear}
            className={PLATE}
            data-look-clear
            {...explain('Takes your profile\'s own look away.', 'Every visitor then sees their own look on your page.')}
          >
            [ NO LOOK OF MY OWN ]
          </button>
        ) : null}
      </p>
    </div>
  );
}
