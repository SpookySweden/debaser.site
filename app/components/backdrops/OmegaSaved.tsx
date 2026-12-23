'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { keepingLocks, parseValues } from '../../lib/backdrops/knobs';
import { addSaved, cleanName, dyeVar, matchesSaved, SAVED_DYES, SAVED_MAX, SAVED_NAME_MAX, type SavedSetting } from '../../lib/backdrops/cyclical/saved-settings';
import { BAR_HELP } from '../../lib/backdrops/cyclical/settings-sheet';
import { setBackdropSaved, setBackdropValues } from '../../lib/backdrops/store';
import { resetValues } from '../../lib/backdrops/theme-switch';
import { THEME_KEY } from '../../lib/backdrops/theme';
import { PLATE_ON_BLACK, FIELD_TIGHT } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import ConfirmKey from '../ConfirmKey';
import { KEY, KEY_ON } from './omega-keys';
import type { OmegaPanel } from './OmegaSettings';

/**
 * DEFAULT, SAVE and the saved list in CYCLICAL OMEGA's top bar (Luke, 2026-12-11: "a default button and a save settings button next
 * to it with an arrow which lists saved settings, for each saved setting you can name it and choose a colour for its text with a
 * dropout window by clicking a small pencil icon in the top right corner of the text which initially says "setting (x)" x for the
 * number it is in the list. with a random colour at first").
 *
 * DEFAULT is what RESET was: the settings back to how OMEGA comes. SAVE keeps every setting as it is now as a new entry,
 * "SETTING (n)", its words in a dye of the site's own chosen at random. `[ v ]` drops the list down: pressing an entry puts its
 * settings on (the entry is filled while the settings still match it, like the looks; locked settings stay as they are), and the
 * pencil at its right opens its name and its colour, and DELETE. The list is drawn on the Black hardware panel in every theme:
 * the dyes are chosen readable on Black, and the words of a theme's own paper would not be. The rules: `cyclical/saved-settings.ts`.
 *
 * The pencil is the character ✎ as words, not a drawn icon (the asset rules: code draws no icons); the site uses it so already
 * (DocView's RENAME, the profile's edit). Luke may draw his own later: the key is one place to swap.
 */

type Watch = (watched: { label: string; help: string; knobs: readonly never[] }) => void;

const LIST = 'absolute left-0 top-full z-20 mt-1 flex w-72 flex-col gap-1 frame bg-hardware p-1.5 text-label leading-4 text-ink-bar';
/** A saved setting's key: its dye for the words, Black words on its dye while filled. */
const entryKey = (on: boolean) => (on ? 'key key-fill key-on min-w-0 px-0.5 py-0 text-label leading-4 text-ink-plate' : `${PLATE_ON_BLACK} min-w-0 py-0.5! leading-4`);
const ink = (dye: string): CSSProperties => ({ '--key-ink': dyeVar(dye), '--key-fill': dyeVar(dye) }) as CSSProperties;

export default function OmegaSaved({ panel, watch }: { panel: OmegaPanel; watch: Watch }) {
  const { def, saved, locks, values } = panel;
  const id = def.id;
  const themeOn = values[THEME_KEY] === true;
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const root = useRef<HTMLSpanElement>(null);
  const full = saved.length >= SAVED_MAX;
  const bar = (label: string, help: string) => watch({ label, help, knobs: [] });

  // The list shuts on a press anywhere else, and on ESC (which then does nothing more: SANDBOX's ESC brings the windows back).
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (root.current !== null && !root.current.contains(event.target as Node)) {
        setOpen(false);
        setEditing(null);
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || document.documentElement.hasAttribute('data-omega-show')) return; // (SHOW VIEW is up: all this is out of sight, and ESC is SHOW's.)
      event.stopPropagation();
      setOpen(false);
      setEditing(null);
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', escape, true);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', escape, true);
    };
  }, [open]);

  const change = (place: number, entry: Partial<SavedSetting>) => setBackdropSaved(id, saved.map((each, i) => (i === place ? { ...each, ...entry } : each)));

  return (
    <>
      <span onMouseEnter={() => bar('DEFAULT', BAR_HELP.reset)} onFocus={() => bar('DEFAULT', BAR_HELP.reset)}>
        <button
          type="button"
          title={themeOn ? "BACK TO CYCLICAL OMEGA AS IT COMES, IN THE THEME'S LOOK" : "BACK TO CYCLICAL OMEGA'S OWN SETTINGS, AS IT COMES WITHOUT A THEME"}
          onClick={() => setBackdropValues(id, resetValues(def, values, locks))}
          className={KEY}
          data-backdrop-look="reset"
          {...explain(themeOn ? "Puts every unlocked setting back to CYCLICAL OMEGA as it comes, in the theme's look." : "Puts every unlocked setting back to CYCLICAL OMEGA's own settings, as it comes.", 'For starting again after trying things. THEME and locked settings stay as they are.')}
        >
          [ DEFAULT ]
        </button>
      </span>
      <span ref={root} className="relative flex items-center gap-1.5" data-omega-saved-keys="">
        <span onMouseEnter={() => bar('SAVE', BAR_HELP.save)} onFocus={() => bar('SAVE', BAR_HELP.save)}>
          <button
            type="button"
            disabled={full}
            title={full ? `THE LIST IS FULL (${SAVED_MAX}): DELETE ONE TO SAVE ANOTHER` : 'KEEP EVERY SETTING AS IT IS NOW, TO COME BACK TO'}
            onClick={() => {
              const next = addSaved(saved, values, Math.random);
              if (next === null) return;
              setBackdropSaved(id, next);
              setOpen(true);
            }}
            className={KEY}
            data-backdrop-save=""
            {...explain(full ? `The list holds ${SAVED_MAX}: delete one to save another.` : 'Keeps every setting as it is now as a new entry in your list, named SETTING and its number, in a colour picked for it.', 'Pencil it afterwards to name it and choose its colour. THEME is kept as it is, too.')}
          >
            [ SAVE ]
          </button>
        </span>
        <span onMouseEnter={() => bar('SAVED SETTINGS', BAR_HELP.saved)} onFocus={() => bar('SAVED SETTINGS', BAR_HELP.saved)}>
          <button
            type="button"
            aria-expanded={open}
            aria-label="THE LIST OF SAVED SETTINGS"
            title={saved.length === 0 ? 'NOTHING SAVED YET: SAVE KEEPS THE SETTINGS AS THEY ARE' : 'YOUR SAVED SETTINGS: PRESS ONE TO PUT IT ON'}
            onClick={() => {
              setOpen(!open);
              setEditing(null);
            }}
            className={KEY}
            data-backdrop-saved-list=""
            {...explain(open ? 'Shuts the list of saved settings.' : 'Drops down the list of your saved settings: press one to put it on, or its pencil to name it, recolour it or delete it.', `Up to ${SAVED_MAX}, kept with your other settings (on your account when you are signed in).`)}
          >
            [ {open ? '^' : 'v'} ]
          </button>
        </span>
        {open ? (
          <div className={LIST} data-omega-saved-list="" role="group" aria-label="SAVED SETTINGS">
            {saved.length === 0 ? <span className="px-0.5">NOTHING SAVED YET. [ SAVE ] KEEPS THE SETTINGS AS THEY ARE.</span> : null}
            {saved.map((entry, place) => {
              const on = matchesSaved(def, entry, values, locks);
              const here = editing === place;
              return (
                <div key={place} className="flex flex-col gap-1" data-omega-saved={place}>
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      aria-pressed={on}
                      style={ink(entry.colour)}
                      title={`PUT ${entry.name} ON`}
                      onClick={() => setBackdropValues(id, keepingLocks(def, parseValues(def, entry.values), values, locks))}
                      className={entryKey(on)}
                      data-backdrop-saved={place}
                      {...explain(`Puts every unlocked setting as it was when you saved ${entry.name}.`, 'Filled while the settings still match it. Locked settings stay as they are.')}
                    >
                      <span className="block max-w-56 truncate">[ {entry.name} ]</span>
                    </button>
                    <button
                      type="button"
                      aria-expanded={here}
                      aria-label={`NAME AND COLOUR OF ${entry.name}`}
                      title="NAME IT, CHOOSE ITS COLOUR, OR DELETE IT"
                      onClick={() => setEditing(here ? null : place)}
                      className={KEY}
                      style={{ '--key-ink': 'var(--color-ink-bar)' } as CSSProperties}
                      data-backdrop-saved-edit={place}
                      {...explain(here ? `Shuts the name and colour of ${entry.name}.` : `Opens the name and colour of ${entry.name}, and the key that deletes it.`, 'The pencil: its name, the colour of its words, and DELETE.')}
                    >
                      <span aria-hidden="true">✎</span>
                    </button>
                  </div>
                  {here ? (
                    <div className="flex flex-col gap-1 border-t border-ink-bar pb-1 pt-1" data-omega-saved-editor={place}>
                      <input
                        type="text"
                        value={entry.name}
                        maxLength={SAVED_NAME_MAX}
                        aria-label={`NAME OF SAVED SETTING ${place + 1}`}
                        spellCheck={false}
                        onChange={(event) => change(place, { name: event.target.value.toUpperCase() })}
                        onBlur={(event) => change(place, { name: cleanName(event.target.value, place + 1) })}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') event.currentTarget.blur();
                        }}
                        className={`${FIELD_TIGHT} font-mono`}
                        {...explain('Type the name this saved setting goes by in the list.', 'Left empty it goes back to SETTING and its number.')}
                      />
                      <div className="flex flex-wrap gap-1" role="group" aria-label="COLOUR OF ITS WORDS">
                        {SAVED_DYES.map((dye) => (
                          <button
                            key={dye.id}
                            type="button"
                            aria-pressed={entry.colour === dye.id}
                            aria-label={dye.label}
                            title={dye.label}
                            style={ink(dye.id)}
                            onClick={() => change(place, { colour: dye.id })}
                            className={entryKey(entry.colour === dye.id)}
                            data-backdrop-saved-dye={dye.id}
                            {...explain(`Makes the words of ${entry.name} ${dye.label}.`, 'One of the site’s own dyes: the one filled is the colour now.')}
                          >
                            Aa
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => setEditing(null)} className={KEY} style={{ '--key-ink': 'var(--color-ink-bar)' } as CSSProperties} {...explain('Shuts the name and colour.', 'What you typed and chose is already kept.')}>
                          [ DONE ]
                        </button>
                        <ConfirmKey
                          label="[ DELETE ]"
                          question="[ DELETE? ]"
                          what={`Asks before deleting ${entry.name} from the list.`}
                          askingWhat={`Deletes ${entry.name} from your list for good.`}
                          why="Only the saved entry goes; the settings now on screen stay as they are."
                          onConfirm={() => {
                            setBackdropSaved(id, saved.filter((_, i) => i !== place));
                            setEditing(null);
                          }}
                          className={KEY}
                          style={{ '--key-ink': 'var(--color-ink-bar)' } as CSSProperties}
                          data-backdrop-saved-delete={place}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}
      </span>
    </>
  );
}
