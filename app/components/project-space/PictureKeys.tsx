'use client';

import { useState } from 'react';
import { LIMITS } from '../../lib/project-space/rules';
import type { ProjectItem, ProjectRepository } from '../../lib/project-space/types';
import { FIELD, PLATE, PLATE_MAIN } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import ConfirmKey from '../ConfirmKey';
import { faultWords } from './use-project-space';

/** EDIT and REMOVE under a picture, for somebody who may write on its shelf. Editing changes the caption only. */
export default function PictureKeys({ repository, item, onChanged }: { repository: ProjectRepository; item: ProjectItem; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(item.title);
  const [error, setError] = useState<string | null>(null);

  async function run(what: () => Promise<unknown>, otherwise: string): Promise<void> {
    setError(null);
    try {
      await what();
      setEditing(false);
      onChanged();
    } catch (caught: unknown) {
      setError(faultWords(caught, otherwise));
    }
  }

  return (
    <>
      {editing ? (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void run(() => repository.updateItem(item.id, { title, body: '', url: '' }), 'THE CAPTION WAS NOT KEPT.');
          }}
        >
          <label className="block grow text-label font-bold text-ink">
            CAPTION
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={LIMITS.title} className={FIELD} autoComplete="off" autoFocus />
          </label>
          <button type="submit" className={PLATE_MAIN} {...explain('Keeps the new caption.')}>
            [ SAVE ]
          </button>
          <button type="button" className={PLATE} onClick={() => setEditing(false)} {...explain('Leaves the caption as it was.')}>
            [ CANCEL ]
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={PLATE}
            onClick={() => {
              setTitle(item.title);
              setEditing(true);
            }}
            {...explain('Opens the caption so it can be changed.')}
          >
            [ EDIT ]
          </button>
          <ConfirmKey label="[ REMOVE ]" question="[ REMOVE IT? ]" onConfirm={() => void run(() => repository.removeItem(item.id), 'THE PICTURE WAS NOT REMOVED.')} className={PLATE} what="Takes this picture off the shelf, after asking once more." askingWhat="Removes the picture and its file for good." />
        </div>
      )}
      {error === null ? null : <p className="w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar" role="alert">{error}</p>}
    </>
  );
}
