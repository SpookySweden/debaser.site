'use client';

import { useState } from 'react';
import type { ProjectRepository } from '../../lib/project-space/types';
import { PLATE_MAIN } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import PopoutWindow from '../PopoutWindow';
import PictureForm from './PictureForm';
import PictureKeys from './PictureKeys';
import { useShelfItems } from './use-project-space';

type ShelfProps = { repository: ProjectRepository; projectId: string; canEdit: boolean; onChanged: () => void };

/** A project's GALLERY: a grid of small copies, newest first; pressing one opens the picture large. */
export default function GalleryShelf({ repository, projectId, canEdit, onChanged }: ShelfProps) {
  const { items, error, changed } = useShelfItems(repository, projectId, 'gallery', onChanged);
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const opened = (items ?? []).find((item) => item.id === openId) ?? null;

  return (
    <div className="space-y-4">
      {canEdit ? (
        adding ? (
          <PictureForm
            repository={repository}
            projectId={projectId}
            folder="gallery"
            submit="ADD PICTURE"
            onCancel={() => setAdding(false)}
            onSubmit={async (title, picture) => {
              await repository.addItem(projectId, 'gallery', { title, body: '', url: '', picture });
              setAdding(false);
              changed();
            }}
          />
        ) : (
          <button type="button" className={PLATE_MAIN} onClick={() => setAdding(true)} {...explain('Opens a box to add a picture.', 'It goes first in the gallery.')}>
            [ + ADD A PICTURE ]
          </button>
        )
      ) : null}

      {error === null ? null : <p className="w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar" role="alert">{error}</p>}
      {items !== null && items.length === 0 ? <p className="p-3 text-label font-bold text-ink">NOTHING YET.</p> : null}

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-gallery="">
        {[...(items ?? [])].reverse().map((item) => (
          <li key={item.id}>
            <button type="button" className="block w-full cursor-pointer hover:outline-2 hover:outline-ink focus-visible:outline-2 focus-visible:outline-focus-ring" onClick={() => setOpenId(item.id)} {...explain('Opens this picture large.', item.title === '' ? undefined : item.title)}>
              {item.thumb === null ? null : (
                // eslint-disable-next-line @next/next/no-img-element -- the small copy made when it was added
                <img src={repository.pictureUrl(item.thumb)} alt={item.title || 'A picture'} loading="lazy" className="aspect-square w-full object-cover" />
              )}
            </button>
          </li>
        ))}
      </ul>

      {opened === null || opened.file === null ? null : (
        <PopoutWindow title={opened.title || 'PICTURE'} rememberAs="PROJECT PICTURE" onClose={() => setOpenId(null)} maxWidth="max-w-3xl">
          <div className="space-y-2" data-picture-open="">
            {/* eslint-disable-next-line @next/next/no-img-element -- a member's own upload, shown as it is */}
            <img src={repository.pictureUrl(opened.file)} alt={opened.title || 'A picture'} className="mx-auto h-auto max-w-full" />
            <p className="text-label font-bold text-ink">BY {opened.addedByName}</p>
            {canEdit ? <PictureKeys key={opened.id} repository={repository} item={opened} onChanged={changed} /> : null}
          </div>
        </PopoutWindow>
      )}
    </div>
  );
}
