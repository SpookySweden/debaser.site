'use client';

import { useEffect, useState } from 'react';
import { PICTURE_ACCEPT, smallCopy, type PictureFolder } from '../../lib/project-space/files';
import { LIMITS } from '../../lib/project-space/rules';
import type { FiledPicture, ProjectRepository } from '../../lib/project-space/types';
import { FIELD, PLATE, PLATE_MAIN } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import ChooseFileKey from '../ChooseFileKey';
import { faultWords } from './use-project-space';

const LABEL = 'block text-label font-bold text-ink';
const FAULT = 'w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar';

type PictureFormProps = {
  repository: ProjectRepository;
  projectId: string;
  folder: Exclude<PictureFolder, 'cover'>;
  /** The word on the key: ADD SHEET or ADD PICTURE. */
  submit: string;
  onSubmit: (title: string, picture: FiledPicture) => Promise<void>;
  onCancel: () => void;
};

/** Choosing a picture and a caption for a picture shelf. The original is kept; a small copy is made here. */
export default function PictureForm({ repository, projectId, folder, submit, onSubmit, onCancel }: PictureFormProps) {
  const [chosen, setChosen] = useState<{ picture: File; small: Blob; preview: string } | null>(null);
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => {
    if (chosen !== null) URL.revokeObjectURL(chosen.preview);
  }, [chosen]);

  async function choose(picture: File): Promise<void> {
    setError(null);
    setChosen(null);
    try {
      const small = await smallCopy(picture);
      setChosen({ picture, small, preview: URL.createObjectURL(small) });
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THAT PICTURE WOULD NOT DO.'));
    }
  }

  async function send(): Promise<void> {
    if (busy || chosen === null) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(title, await repository.filePicture(projectId, folder, chosen.picture, chosen.small));
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THE PICTURE WAS NOT ADDED.'));
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-2 p-3"
      data-picture-form=""
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span {...explain('Picks a picture from this computer.', 'PNG, JPG, WEBP or GIF, up to 10 MB.')}>
          <ChooseFileKey id={`project-${folder}-file`} accept={PICTURE_ACCEPT} label="Choose a picture" onChoose={(file) => void choose(file)} />
        </span>
        <span className="text-label font-bold text-ink">{chosen === null ? 'NO PICTURE CHOSEN.' : chosen.picture.name}</span>
      </div>
      {chosen === null ? null : (
        // eslint-disable-next-line @next/next/no-img-element -- a preview of the file in hand
        <img src={chosen.preview} alt="The picture you chose" className="max-h-40 w-auto max-w-full" data-picture-preview="" />
      )}
      <label className={LABEL}>
        CAPTION (OPTIONAL)
        <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={LIMITS.title} className={FIELD} autoComplete="off" />
      </label>
      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || chosen === null} className={PLATE_MAIN} {...explain('Puts this picture on the shelf.', 'Everyone who can see the project can see it.')}>
          {busy ? '[ ONE MOMENT... ]' : `[ ${submit} ]`}
        </button>
        <button type="button" onClick={onCancel} className={PLATE} {...explain('Puts this box away without adding anything.', 'What you chose is dropped.')}>
          [ CANCEL ]
        </button>
      </div>
    </form>
  );
}
