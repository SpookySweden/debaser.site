'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { projectPath } from '../../lib/project-space/rules';
import type { ProjectRepository } from '../../lib/project-space/types';
import { PLATE_MAIN } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import PopoutWindow from '../PopoutWindow';
import ProjectForm, { EMPTY_PROJECT } from './ProjectForm';
import { faultWords } from './use-project-space';

/** Making a project. It opens on the new project's own page. */
export default function NewProjectWindow({ repository, onClose }: { repository: ProjectRepository; onClose: () => void }) {
  const router = useRouter();
  const [dirty, setDirty] = useState(false);
  /** The project was made and its cover was not: said here, so the form is never sent twice. */
  const [half, setHalf] = useState<{ slug: string; why: string } | null>(null);

  return (
    <PopoutWindow title="NEW PROJECT" onClose={onClose} maxWidth="max-w-2xl" dismissOnBackdrop={!dirty}>
      {half === null ? (
        <ProjectForm
          initial={EMPTY_PROJECT}
          submit="CREATE"
          submitWhat="Makes the project and opens its page."
          onDirty={() => setDirty(true)}
          onCancel={onClose}
          onSubmit={async (input, cover) => {
            const project = await repository.create(input);
            if (cover) {
              try {
                const filed = await repository.filePicture(project.id, 'cover', cover, cover);
                await repository.setCover(project.id, filed.file);
              } catch (caught: unknown) {
                setHalf({ slug: project.slug, why: faultWords(caught, 'THE PICTURE WAS NOT FILED.') });
                return;
              }
            }
            router.push(projectPath(project.slug));
          }}
        />
      ) : (
        <div className="space-y-3" role="alert">
          <p className="text-label font-bold text-ink">THE PROJECT IS MADE, BUT ITS COVER DID NOT GO UP: {half.why} YOU CAN ADD IT IN SETTINGS.</p>
          <button type="button" className={PLATE_MAIN} onClick={() => router.push(projectPath(half.slug))} {...explain('Opens the new project\'s own page.')}>
            [ OPEN IT ]
          </button>
        </div>
      )}
    </PopoutWindow>
  );
}
