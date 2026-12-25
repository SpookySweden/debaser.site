'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { pluralise } from '../../lib/forum/format';
import { canRemove, shelfInfo } from '../../lib/project-space/rules';
import type { OpenProject, ProjectRepository, ProjectViewer, ShelfId } from '../../lib/project-space/types';
import { PLATE } from '../../lib/ui/controls';
import ConfirmKey from '../ConfirmKey';
import PopoutWindow from '../PopoutWindow';
import ProjectForm from './ProjectForm';
import { faultWords } from './use-project-space';

/** What goes with the project, in words: `3 NOTES, 1 LINK`. */
export function removedWords(counts: OpenProject['counts']): string {
  const parts = (Object.entries(counts) as [ShelfId, number][])
    // The people are not deleted: only their place on the project.
    .filter(([shelf, count]) => count > 0 && shelf !== 'people')
    .map(([shelf, count]) => `${count} ${pluralise(count, shelfInfo(shelf).unit)}`);
  // The chat is not counted on a tile, and goes with the project all the same.
  if ('chat' in counts) parts.push('ITS CHAT');
  const words = parts.length === 0 ? 'THE PROJECT' : `THE PROJECT AND ${parts.join(', ')}`;
  // Documents are never deleted with it: each goes back to whoever started it.
  if ('lore' in counts || 'docs' in counts) return `${words} (ITS DOCUMENTS GO BACK TO THEIR WRITERS)`;
  return parts.length === 0 ? 'THE PROJECT' : `THE PROJECT AND ${parts.join(', ')}`;
}

type ProjectSettingsWindowProps = {
  open: OpenProject;
  viewer: ProjectViewer;
  repository: ProjectRepository;
  onSaved: () => void;
  onClose: () => void;
};

/** A project's settings, for its owner and managers; the owner deletes it from here. */
export default function ProjectSettingsWindow({ open, viewer, repository, onSaved, onClose }: ProjectSettingsWindowProps) {
  const router = useRouter();
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { project } = open;

  async function remove(): Promise<void> {
    try {
      await repository.remove(project.id);
      router.push('/projects');
    } catch (caught: unknown) {
      setError(faultWords(caught, 'IT WAS NOT DELETED.'));
    }
  }

  return (
    <PopoutWindow title="PROJECT SETTINGS" rememberAs="PROJECT SETTINGS" onClose={onClose} maxWidth="max-w-2xl" dismissOnBackdrop={!dirty}>
      <ProjectForm
        initial={{ name: project.name, line: project.line, colour: project.colour, visibility: project.visibility, shelves: project.shelves }}
        cover={project.cover === null ? '' : repository.pictureUrl(project.cover)}
        submit="SAVE"
        submitWhat="Keeps these settings for the project."
        onDirty={() => setDirty(true)}
        onCancel={onClose}
        onSubmit={async (input, cover) => {
          await repository.update(project.id, input);
          if (cover !== undefined) {
            const filed = cover === null ? null : (await repository.filePicture(project.id, 'cover', cover, cover)).file;
            await repository.setCover(project.id, filed);
          }
          onSaved();
          onClose();
        }}
      >
        {canRemove(project, open.role, viewer) ? (
          <ConfirmKey
            label="[ DELETE PROJECT ]"
            question={`[ DELETE ${removedWords(open.counts)}? ]`}
            onConfirm={() => void remove()}
            className={`${PLATE} ml-auto`}
            what="Deletes this project, after asking once more."
            askingWhat="Deletes it for good. There is no way back."
          />
        ) : null}
      </ProjectForm>
      {error === null ? null : <p className="w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar" role="alert">{error}</p>}
    </PopoutWindow>
  );
}
