'use client';

import { useState } from 'react';
import type { ProjectRepository } from '../../lib/project-space/types';
import { PLATE_MAIN } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import PictureForm from './PictureForm';
import PictureKeys from './PictureKeys';
import { useShelfItems } from './use-project-space';

type ShelfProps = { repository: ProjectRepository; projectId: string; canEdit: boolean; onChanged: () => void };

/** A project's CONCEPTS: one large sheet after another, each with its caption, in the order they were added. */
export default function ConceptsShelf({ repository, projectId, canEdit, onChanged }: ShelfProps) {
  const { items, error, changed } = useShelfItems(repository, projectId, 'concepts', onChanged);
  const [adding, setAdding] = useState(false);

  return (
    <div className="space-y-4">
      {canEdit ? (
        adding ? (
          <PictureForm
            repository={repository}
            projectId={projectId}
            folder="concepts"
            submit="ADD SHEET"
            onCancel={() => setAdding(false)}
            onSubmit={async (title, picture) => {
              await repository.addItem(projectId, 'concepts', { title, body: '', url: '', picture });
              setAdding(false);
              changed();
            }}
          />
        ) : (
          <button type="button" className={PLATE_MAIN} onClick={() => setAdding(true)} {...explain('Opens a box to add a concept sheet.', 'It goes at the foot of this shelf.')}>
            [ + ADD A SHEET ]
          </button>
        )
      ) : null}

      {error === null ? null : <p className="w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar" role="alert">{error}</p>}
      {items !== null && items.length === 0 ? <p className="p-3 text-label font-bold text-ink">NOTHING YET.</p> : null}

      {(items ?? []).map((sheet) => (
        <figure key={sheet.id} className="space-y-1" data-sheet="">
          {sheet.file === null ? null : (
            <a href={repository.pictureUrl(sheet.file)} target="_blank" rel="noopener noreferrer" className="block" {...explain('Opens the sheet on its own, at full size.', 'It opens in a new tab.')}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a member's own upload, shown as it is */}
              <img src={repository.pictureUrl(sheet.file)} alt={sheet.title || 'A concept sheet'} loading="lazy" className="h-auto max-w-full" />
            </a>
          )}
          <figcaption className="space-y-1">
            {sheet.title === '' ? null : <p className="text-prose text-ink">{sheet.title}</p>}
            <p className="text-label font-bold text-ink">BY {sheet.addedByName}</p>
            {canEdit ? <PictureKeys repository={repository} item={sheet} onChanged={changed} /> : null}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
