'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { PICTURE_ACCEPT, smallCopy } from '../../lib/project-space/files';
import { NAME_COLOURS, nameColourPairLabel, nameColourWearsEdge } from '../../lib/profile/name-colours';
import { LIMITS, SHELVES, VISIBILITIES, VISIBILITY_WORDS, WORKING_SHELVES } from '../../lib/project-space/rules';
import type { ProjectInput, ShelfId } from '../../lib/project-space/types';
import { FIELD, KEY_FOCUS, PLATE, PLATE_MAIN, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import ChooseFileKey from '../ChooseFileKey';
import { nameInkStyle } from '../NameColourWindow';
import ProjectName, { CoverSlot } from './ProjectName';
import { faultWords } from './use-project-space';

export const EMPTY_PROJECT: ProjectInput = { name: '', line: '', colour: '', visibility: 'private', shelves: WORKING_SHELVES };

const LABEL = 'block text-label font-bold text-ink';
const FAULT = 'w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar';
const SWATCH = `${KEY_FOCUS} flex cursor-pointer items-center gap-1 px-1 py-1 text-label text-ink max-sm:min-h-tap`;

/** The same look as the name colours' rows: a block of the colour and its name. '' is the page's own ink. */
function Swatch({ hex, label, chosen, onChoose }: { hex: string; label: string; chosen: boolean; onChoose: (hex: string) => void }) {
  return (
    <button
      type="button"
      aria-pressed={chosen}
      onClick={() => onChoose(hex)}
      className={`${SWATCH} ${chosen ? 'outline-2 -outline-offset-2 outline-ink' : 'hover:outline-2 hover:-outline-offset-2 hover:outline-dotted hover:outline-ink'}`}
      {...explain(`Writes the project's name in ${label}.`, 'It changes at once in the name above; nothing is kept until you press the button at the foot.')}
    >
      <span aria-hidden="true" className={`${hex === '' ? 'text-ink' : 'name-ink'} ${hex !== '' && nameColourWearsEdge(hex) ? 'name-edge' : ''} h-4 w-4 shrink-0 border-line border-ink bg-current`} style={hex === '' ? undefined : nameInkStyle(hex)} />
      {label}
    </button>
  );
}

/** What to do with the cover when the form is kept: a new small picture, null to take it away, undefined to leave it. */
export type CoverChange = Blob | null | undefined;

type ProjectFormProps = {
  initial: ProjectInput;
  /** The cover it has now, as an address. */
  cover?: string;
  /** The word on the key that keeps it: CREATE or SAVE. */
  submit: string;
  submitWhat: string;
  onSubmit: (input: ProjectInput, cover: CoverChange) => Promise<void>;
  onCancel: () => void;
  /** Told the first time something changes, so the window stops closing on a stray click. */
  onDirty?: () => void;
  children?: ReactNode;
};

/** Name, one line, cover, ink colour, who sees it and which shelves: what making a project and its settings both ask. */
export default function ProjectForm({ initial, cover = '', submit, submitWhat, onSubmit, onCancel, onDirty, children }: ProjectFormProps) {
  const [input, setInput] = useState(initial);
  const [picked, setPicked] = useState<CoverChange>(undefined);
  const [preview, setPreview] = useState('');
  useEffect(() => () => {
    if (preview !== '') URL.revokeObjectURL(preview);
  }, [preview]);
  const shownCover = picked === null ? '' : preview || cover;

  /** The small copy is made as it is chosen, so a file that will not do is said at once, not after the project is made. */
  async function choose(file: File): Promise<void> {
    setError(null);
    try {
      const small = await smallCopy(file);
      setPicked(small);
      setPreview(URL.createObjectURL(small));
      onDirty?.();
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THAT PICTURE WOULD NOT DO.'));
    }
  }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const change = (part: Partial<ProjectInput>) => {
    setInput((was) => ({ ...was, ...part }));
    onDirty?.();
  };
  const turn = (shelf: ShelfId) => change({ shelves: input.shelves.includes(shelf) ? input.shelves.filter((id) => id !== shelf) : [...input.shelves, shelf] });

  async function send(): Promise<void> {
    if (busy || input.name.trim().length === 0) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(input, picked);
    } catch (caught: unknown) {
      setError(faultWords(caught, 'IT WAS NOT KEPT.'));
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <div>
        <label className={LABEL} htmlFor="project-name">NAME</label>
        <input id="project-name" value={input.name} onChange={(event) => change({ name: event.target.value })} maxLength={LIMITS.name} className={FIELD} autoComplete="off" autoFocus />
      </div>
      <div>
        <label className={LABEL} htmlFor="project-line">ONE LINE ABOUT IT</label>
        <input id="project-line" value={input.line} onChange={(event) => change({ line: event.target.value })} maxLength={LIMITS.line} className={FIELD} autoComplete="off" />
      </div>

      <div className="flex flex-wrap items-center gap-2" data-cover-field="">
        <CoverSlot name={input.name || 'This project'} src={shownCover} />
        <span className="text-label font-bold text-ink">COVER PICTURE</span>
        <span {...explain('Picks the picture that stands for this project.', 'PNG, JPG, WEBP or GIF, up to 10 MB. It goes up when you press the key at the foot.')}>
          <ChooseFileKey id="project-cover" accept={PICTURE_ACCEPT} label="Choose a cover picture" onChoose={(file) => void choose(file)} />
        </span>
        {shownCover === '' ? null : (
          <button
            type="button"
            className={PLATE}
            onClick={() => {
              setPicked(null);
              setPreview('');
              onDirty?.();
            }}
            {...explain('Takes the cover picture away.', 'The empty slot comes back once you keep the change.')}
          >
            [ REMOVE PICTURE ]
          </button>
        )}
      </div>

      <fieldset>
        <legend className={LABEL}>INK COLOUR</legend>
        <p className="text-title font-bold" data-project-preview="">
          <ProjectName name={input.name.trim() || 'YOUR PROJECT'} colour={input.colour} />
        </p>
        <div className="flex flex-wrap gap-1">
          <Swatch hex="" label="SITE INK" chosen={input.colour === ''} onChoose={(colour) => change({ colour })} />
          {NAME_COLOURS.map((colour) => (
            <Swatch key={colour.id} hex={colour.hex} label={nameColourPairLabel(colour)} chosen={input.colour === colour.hex} onChoose={(hex) => change({ colour: hex })} />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className={LABEL}>WHO CAN SEE IT</legend>
        <div className="flex flex-wrap gap-1">
          {VISIBILITIES.map((visibility) => (
            <button
              key={visibility}
              type="button"
              aria-pressed={input.visibility === visibility}
              onClick={() => change({ visibility })}
              className={input.visibility === visibility ? PLATE_PRESSED : PLATE}
              {...explain(`Lets ${VISIBILITY_WORDS[visibility].label} see the project.`, VISIBILITY_WORDS[visibility].says, 'Seeing it never means changing it.')}
            >
              [ {VISIBILITY_WORDS[visibility].label} ]
            </button>
          ))}
        </div>
        <p className="text-label font-bold text-ink">{VISIBILITY_WORDS[input.visibility].says}</p>
      </fieldset>

      <fieldset>
        <legend className={LABEL}>SHELVES</legend>
        <div className="flex flex-wrap gap-1">
          {SHELVES.filter((shelf) => WORKING_SHELVES.includes(shelf.id)).map((shelf) => (
            <button
              key={shelf.id}
              type="button"
              aria-pressed={input.shelves.includes(shelf.id)}
              onClick={() => turn(shelf.id)}
              className={input.shelves.includes(shelf.id) ? PLATE_PRESSED : PLATE}
              {...explain(`Turns the project's ${shelf.label} shelf on or off.`, shelf.summary, 'Turning it off hides it and deletes nothing.')}
            >
              [ {input.shelves.includes(shelf.id) ? '✓ ' : ''}{shelf.label} ]
            </button>
          ))}
        </div>
      </fieldset>

      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || input.name.trim().length === 0} className={PLATE_MAIN} {...explain(submitWhat, 'Everything above can be changed afterwards, except the address made from the name.')}>
          {busy ? '[ ONE MOMENT... ]' : `[ ${submit} ]`}
        </button>
        <button type="button" onClick={onCancel} className={PLATE} {...explain('Closes this window without keeping anything.', 'What you changed is dropped.')}>
          [ CANCEL ]
        </button>
        {children}
      </div>
    </form>
  );
}
